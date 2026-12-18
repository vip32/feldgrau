/** @file Converts recent game events into a bounded batch of temporary lights, trails and impact particles. */

import { blastRadius } from '../simulation/rules'
import { rules, ticksPerSecond, type BattleEvent, type Run } from '../simulation/run'
import { groupPosition, positions } from '../content/field'
import { deckHeight } from '../content/post'
import { hostilePose, sweep } from './airRaid'
import { impactPocket } from './aftermath'
import { hostileDropSeconds, supportDropSeconds, supportFlight, supportStaggerSeconds } from './flight'
import { march, walker } from './squadMotion'
import { withdrawal } from './roadMotion'
import { clamp } from './view'

// Each quad stores its centre or tail, radius, optional direction vector, colour and painter settings.
// Kind codes match the masks in battle.frag and the ground/line projections in battle.vert.
const glow = 0, flash = 1, smoke = 2, flame = 3, trail = 4, falling = 5, pool = 6, ash = 7, ring = 8
const shaft = 9, crater = 10
const gold = 0xffae38, red = 0xff4b2c, fire = 0xff7623
export const quadLimit = 768
export const stride = 14

/**
 * Allocate one reusable vertex buffer. Rebuild only from the current run so that pause,
 * speed changes and checkpoint replay cannot create or advance particles independently.
 * The returned draw function reports the number of complete quads written to the buffer.
 */
export function battleFrames() {
  const vertices = new Float32Array(quadLimit * 4 * stride)
  let count = 0
  function emit(kind: number, x: number, y: number, z: number, size: number, rgb: number, alpha: number,
    age = 0, seed = 0, dx = 0, dy = 0, dz = 0) {
    if (count >= quadLimit || alpha <= .001) return
    let j = count++ * 4 * stride
    for (let i = 0; i < 4; i++) {
      vertices[j++] = x
      vertices[j++] = y
      vertices[j++] = z
      vertices[j++] = size
      vertices[j++] = dx
      vertices[j++] = dy
      vertices[j++] = dz
      vertices[j++] = (rgb >> 16) / 255
      vertices[j++] = ((rgb >> 8) & 255) / 255
      vertices[j++] = (rgb & 255) / 255
      vertices[j++] = alpha
      vertices[j++] = kind
      vertices[j++] = age
      vertices[j++] = seed
    }
  }

  // The centre starts just below the airframe. Use the curve's tangent to turn
  // the silhouette and its wake together, including during a camera rotation.
  function drop(from: BattleEvent['from'], to: BattleEvent['to'], t: number) {
    const dx = to.x - from.x, dz = to.z - from.z
    const height = from.y - 1.15 - to.y
    const x = from.x + dx * t, z = from.z + dz * t
    const y = to.y + height * (1 - t) * (1 + .8 * t)
    if (to.y === 0) emit(pool, x, .07, z, 1.65 - .68 * t, 0x140d09, .23 + .66 * t)
    emit(falling, x, y, z, .7, 0x292c30, 1, t, 0, dx, -height * (.2 + 1.6 * t), dz)
  }

  function airDrops(run: Run, reduced: boolean) {
    const { raid, air, tick } = run
    if (raid) {
      const left = (raid.impactTick - tick) / ticksPerSecond
      emit(ring, raid.x, .09, raid.z, blastRadius(run) * 1.035, red, .92, reduced ? 0 : 1 - left / rules.raidDelay)
      if (!reduced && left > 0) {
        const road = { x: raid.x, y: 0, z: raid.z }
        for (let i = 0; i < 2; i++) {
          const duration = supportDropSeconds - i * supportStaggerSeconds
          if (left <= duration) drop(supportFlight(raid, -duration)[i], road, 1 - left / duration)
        }
      }
    }
    if (!air || reduced || tick >= air.impactTick) return
    const release = air.impactTick - hostileDropSeconds * ticksPerSecond
    if (tick < release) return
    for (const [i, id] of air.targets.entries()) {
      const plane = hostilePose(run, i, false, release)
      if (!plane || plane.covered) continue
      const site = positions.find(s => s.id === id)!
      const pocket = impactPocket({ x: site.x, z: site.z, site: id, tick: air.impactTick })
      drop(plane, pocket, (tick - release) / (air.impactTick - release))
    }
  }

  function explosion(x: number, z: number, age: number, id: number, large: boolean, reduced: boolean) {
    const k = large ? 1 : .45
    const time = age * ticksPerSecond / rules.eventTicks * (large ? 1 : 2)
    if (time >= 1) return
    emit(ash, x, .035, z, 4.4 * k, 0x251d19, .8 * (1 - time * time), time, id)
    if (reduced) {
      emit(pool, x, .09, z, 5 * k, fire, .54 * (1 - time))
      return
    }
    const hot = Math.max(0, 1 - time * 3.1)
    const spread = 1 - hot * hot * hot
    emit(pool, x, .1, z, (5 + 6 * spread) * k, fire, .92 * hot)
    // Heavy smoke billows upward, then curls away with the yard's prevailing wind.
    const lobes = large ? 10 : 4
    for (let i = 0; i < lobes; i++) {
      const theta = id + i * 2.4
      const lift = .47 + ((i * 13 + id) % 17) / 17
      const radius = (i % 3 + 1) * k * (.26 + .78 * spread)
      const dx = x + Math.cos(theta) * radius + age * 1.84
      const dz = z + Math.sin(theta) * radius - age * .79
      const y = k * (.6 + lift * (spread + 5.2 * time))
      emit(smoke, dx, y, dz, k * (.57 + 1.48 * spread + 1.75 * time), i % 3 ? 0x302a2a : 0x9a8d7e,
        .92 * (1 - time * time), time, theta)
      if (hot > 0) emit(flame, dx, y - .12, dz, k * (1.1 + 1.65 * spread) * Math.sqrt(hot),
        fire, hot, time * 3.1, theta)
    }
    emit(glow, x, k * 1.6, z, k * 7.3, fire, hot * .86)
    emit(flash, x, k * 1.3, z, k * 4.2, gold, hot * hot)
    // The white snow spray falls first, leaving longer-lived flecks of orange.
    for (let i = 0; i < (large ? 42 : 13); i++) {
      const theta = id * .6 + i * 2.4
      const speed = 5 + (i * 7 + id) % 11
      const snow = i % 3 === 0
      const travel = 1 - Math.exp(-age * 2.5)
      const distance = k * speed * (.03 + .49 * travel)
      const vx = Math.cos(theta), vz = Math.sin(theta)
      const height = k * (.33 + (snow ? 4 : speed) * age - 12 * age * age)
      if (height <= 0) continue
      const length = k * (1.1 - travel)
      emit(trail, x + vx * distance, height, z + vz * distance, snow ? .16 : .105,
        snow ? 0xe7eeff : gold, 1 - time, 0, 0, vx * length, (speed * .09 - 2 * age) * length, vz * length)
    }
  }

  function shot(event: BattleEvent, age: number, reduced: boolean) {
    const { kind, id, from, to } = event
    const enemy = kind === 'return', shell = kind === 'shell'
    const color = enemy ? red : gold
    const impact = age - (shell ? .1 : .05)
    if (shell && impact >= 0) explosion(to.x, to.z, impact, id, false, reduced)
    if (age > .55) return
    // Start at the edge of the rotating game model, clear of the crew.
    const vx = to.x - from.x, vz = to.z - from.z
    const radius = enemy ? 1 : shell ? 1.95 : 1.75
    const offset = Math.min(.5, radius / Math.max(1, Math.hypot(vx, vz)))
    const x = from.x + vx * offset, z = from.z + vz * offset
    const dx = to.x - x, dy = to.y - from.y, dz = to.z - z
    if (reduced) {
      emit(trail, x, from.y, z, .13, color, .6 - age * 1.8, 0, 0, dx, dy, dz)
      return
    }
    const burst = kind === 'burst'
    const size = shell ? 1.45 : enemy ? .72 : 1
    // A soft flash and powder smoke mark the source while the bright dash travels.
    const fade = 1 - age / (burst ? .26 : .17)
    emit(glow, x, from.y, z, 1.91 * size, color, fade * .89)
    emit(flash, x, from.y, z, size, color, fade)
    emit(smoke, x + age, from.y + age, z - age * .43,
      size * (.19 + age), 0xb6aba1, .41 - age * .8, age, id)
    for (let i = 0; i < (burst ? 3 : 1); i++) {
      const time = age - i * .06
      if (time < 0 || time >= .2) continue
      const start = clamp(time * 5.8 - .1, 0, 1)
      const length = Math.min(1 - start, .55)
      emit(trail, x + dx * start, from.y + dy * start + i * .08, z + dz * start,
        .17 * size, color, .98 - time, 0, 0, dx * length, dy * length, dz * length)
    }
    if (impact < 0 || shell) return
    emit(glow, to.x, to.y, to.z, 1.1, color, .75 - impact * 3.8)
    emit(smoke, to.x + impact, to.y + impact * 1.7, to.z, .34 + impact * 1.31,
      enemy ? 0x746966 : 0xe0eaff, .79 - impact * 1.71, impact, id)
    for (let i = 0; i < 5; i++) {
      const theta = id * 1.71 + i * 2.4
      const sx = Math.sin(theta), sz = Math.cos(theta)
      emit(trail, to.x + sx * impact * 3, to.y + impact * (2 + i * .65 - impact * 8), to.z + sz * impact * 3,
        .078, i % 2 ? color : 0xffedb5, 1 - impact * 3, 0, 0, sx * .38, .32 - impact, sz * .38)
    }
  }

  function airDefense(run: Run, reduced: boolean, low: boolean) {
    const raid = run.air
    let response = 0
    for (const post of run.posts) {
      if (post.upgrade !== 'aa' || post.lost || post.disabledUntil > run.tick) continue
      const site = positions.find(s => s.id === post.id)!
      const yaw = sweep(site, run.tick, reduced)
      const y = deckHeight(site) + 1.82
      const c = Math.cos(yaw), s = Math.sin(yaw)
      for (let i = 0; i < (post.mastered ? 2 : 1); i++) {
        const side = i ? -1 : 1
        const x = site.x + .82 * c + side * .9 * s
        const z = site.z - .82 * s + side * .9 * c
        const aim = yaw - side * .17
        const reach = site.id === 'tower' ? 23 : 12
        if (!raid?.blackout) {
          emit(glow, x, y, z, 1.51, 0xffc15e, .82)
          if (site.id === 'tower' || raid) {
            emit(shaft, x, y, z, reach * .108, 0xffdb92, raid ? .54 : .31, 0, 0,
              Math.cos(aim) * reach, site.id === 'tower' ? 3.4 : 7.5, -Math.sin(aim) * reach)
          }
        }
        const target = raid?.covered[response++]
        if (!raid || !target || reduced) continue
        const plane = hostilePose(run, raid.targets.indexOf(target), false)
        if (!plane || plane.age < -1.32 || plane.age > .42) continue
        const phase = ((run.tick + 3 * i) % 7) / 7
        const dx = plane.x - x, dy = plane.y - y, dz = plane.z - z
        const span = Math.min(1 - phase, .32)
        emit(trail, x + dx * phase, y + dy * phase, z + dz * phase, .19, gold, .98, 0, 0,
          dx * span, dy * span, dz * span)
        if (phase < .16) emit(flash, x, y, z, 1.61, gold, .92)
        if (plane.age < -.7) continue
        const size = .73 + phase * .94
        emit(smoke, plane.x, plane.y + .6, plane.z + 1, size, 0x262527, .86, phase, i)
        emit(glow, plane.x, plane.y + .21, plane.z + 1, 2.71, fire, 1 - phase)
        if (!low) emit(flash, plane.x, plane.y + .2, plane.z + 1, size, gold, 1 - phase)
      }
    }
  }

  function burn(x: number, y: number, z: number, age: number, id: number, reduced: boolean, low: boolean,
    wreck = false) {
    const lifetime = wreck ? 90 : 15
    if (age < 0 || age >= lifetime) return
    const heat = clamp(1.38 - age / (wreck ? 17 : 7), 0, 1)
    const haze = (1 - age / lifetime) * (.44 + .56 * heat)
    if (reduced) {
      emit(glow, x, y + .62, z, 2.23, fire, heat)
      emit(smoke, x + .68, y + 1.91, z, 1.54, 0x362d2b, .8 * haze, .2, id)
      return
    }
    const layers = low ? 3 : heat > 0 ? 7 : 4
    for (let i = layers - 1; i >= 0; i--) {
      const t = (i + ((age * 2.4 + id) % 1)) / layers
      const wind = t * t * 3.6
      emit(smoke, x + wind + Math.sin(id + i) * .32, y + .57 + t * 4.8, z - wind * .49,
        .84 + t * 1.57, i % 2 ? 0x232429 : 0x4c4340, (1 - t * t) * haze, t, id + i)
    }
    if (heat <= 0) return
    const flicker = .86 + .14 * Math.sin(age * 11 + id)
    emit(glow, x, y + .7, z, 3 * flicker, fire, .92 * heat)
    emit(flame, x, y + .66, z, 1.25 * flicker, fire, heat, .26 * (1 - flicker), id)
    if (!low) {
      emit(flame, x + .29, y + 1.01, z, .92 * flicker, gold, heat * .84, .17, id + 2)
      const lift = (age + id * .53) % 1
      emit(trail, x + .92 * lift, y + .47 + 2.12 * lift, z - .24, .069, gold, heat * (1 - lift), 0, 0, .18, .38, 0)
    }
  }

  function damage(run: Run, reduced: boolean, low: boolean) {
    for (const post of run.posts) {
      if (!post.damaged && !post.lost) continue
      const site = positions.find(s => s.id === post.id)!
      const x = site.x + .72, y = deckHeight(site) + .98, z = site.z - 1.13
      const layers = reduced ? 1 : low ? 2 : 4
      for (let i = 0; i < layers; i++) {
        const t = reduced ? .34 : (i + (run.tick % 11) / 11) / layers
        const drift = t * t * 2.8
        emit(smoke, x + drift, y + t * 3.75, z - drift * .52, .64 + 1.1 * t,
          post.lost ? 0x171719 : 0x654e3a, .86 * (1 - t * t), t, site.x + i)
      }
    }
    for (const scar of run.scars) {
      const age = (run.tick - scar.tick) / ticksPerSecond
      if (age < 0) continue
      const { x, y, z } = impactPocket(scar)
      if (!y) emit(crater, x, .042, z, scar.site ? 3.4 : 3.14, 0x251d19, .88, 0, scar.tick)
      if (!scar.site) continue
      if (age < .68 && !reduced) {
        emit(flash, x, y + 1.63, z, 5, gold, 1 - age / .43)
        emit(glow, x, y + 1.21, z, 7, fire, .89 - age)
      }
      burn(x, y || .95, z, age, scar.tick, reduced, low)
    }
    for (const wreck of run.wrecks) {
      const { x, z } = groupPosition(wreck)
      const age = (run.tick - wreck.fellAt) / ticksPerSecond
      const height = 1.46 - 1.21 * clamp((age - 17) / 12, 0, 1)
      burn(x, height, z, age, wreck.id, reduced, low, true)
    }
  }

  // Place short exhalations ahead of the lead scarf. Keep these low-priority
  // details behind warnings in the allocation order, with fewer on laptops.
  function cold(run: Run, low: boolean) {
    const seconds = run.tick / ticksPerSecond
    for (const group of run.groups) {
      if (group.vehicle) continue
      // The factory passages open through banks of drifting powder. Feet
      // emerge below the head-height tag rather than popping onto bare snow.
      if ((group.lane === 2 || group.lane === 3) && group.progress < .1) {
        const { x, z } = groupPosition(group)
        const k = group.progress * 10
        const mist = Math.min(1, k * 4) * (1 - k)
        emit(smoke, x + .56 * k, .58, z - .24 * k, 1.89 + .91 * k,
          0xe9f0ff, .82 * mist, k, group.id)
        if (!low) emit(smoke, x - .69 + 1.2 * k, .32, z - .86, 1.63,
          0xeff4ff, .63 * mist, k, group.id + 4)
      }
      if (low && group.id % 3) continue
      const t = (seconds * (group.variant === 'runner' ? .92 : .66) + group.id * .381) % 1
      if (t >= .47) continue
      const head = walker(march(group, run.tick, false), 0)
      emit(smoke, head.x + .52 * Math.cos(head.angle) + t * 1.33, 1.7 + t,
        head.z - .52 * Math.sin(head.angle) - t * .6, .183 + t, 0xd8e2eb, (.47 - t) * .98, t, group.id)
    }
    for (const truck of run.departedTrucks) {
      const { pose, speed } = withdrawal(truck, run.tick)
      // Reverse through loose snow as the wheels come up to speed.
      for (const side of [-1, 1]) {
        const t = (seconds * 2.7 + .25 * side + 1) % 1
        emit(smoke, pose.x + (truck.lane ? -1 : 1) * (2 + 1.42 * t), .24 + t * .6,
          pose.z + side * (.93 + t * .55), .51 + .8 * t, 0xdce9fc, .76 * speed * (1 - t), t, side)
      }
    }
  }

  function draw(run: Run, reduced: boolean, low = false) {
    count = 0
    airDefense(run, reduced, low)
    damage(run, reduced, low)
    for (const group of run.groups) {
      if (!group.captureUntil || group.captureUntil <= run.tick) continue
      const { x, z } = groupPosition(group)
      const left = (group.captureUntil - run.tick) / (rules.captureSeconds * ticksPerSecond)
      emit(ring, x, .09, z, 4.5, red, .98, reduced ? 0 : 1 - left)
    }
    airDrops(run, reduced)
    for (const event of run.events) {
      const age = (run.tick - event.tick) / ticksPerSecond
      // Enemy raid impacts already have a persistent pocket on the targeted roof or deck.
      // A breach transfers control at the gate. The station marker shows the loss.
      if (age < 0 || event.cause === 'raid' || event.kind === 'breach') continue
      if (event.kind === 'bomb') {
        explosion(event.to.x, event.to.z, age, event.id, event.cause !== 'wreck', reduced)
      } else shot(event, age, reduced)
    }
    if (!reduced) cold(run, low)
    return count
  }

  return { vertices, draw }
}
