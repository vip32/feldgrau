/** @file Converts recent game events into a bounded batch of temporary lights, trails and impact particles. */

import { rules, ticksPerSecond, type BattleEvent, type Run } from '../simulation/run'
import { clamp } from './view'

// Each quad stores its centre or tail, radius, optional direction vector, colour and painter settings.
// Kind codes match the masks in battle.frag and the ground/line projections in battle.vert.
const glow = 0, flash = 1, smoke = 2, flame = 3, trail = 4, falling = 5, pool = 6, ash = 7, ring = 8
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

  function warning(raid: NonNullable<Run['raid']>, seconds: number, reduced: boolean) {
    const { x, z } = raid
    emit(ring, x, .09, z, rules.bombRadius * 1.035, red, .92, reduced ? 0 : 1 - seconds / rules.raidDelay)
    if (reduced || seconds > 1 || seconds < 0) return
    const down = 1 - seconds
    const y = 13 * (1 - down * down)
    emit(pool, x, .07, z, .94, 0x140d09, .18 + .6 * down)
    emit(trail, x, y + 3.8, z, .24, 0xffeca4, .45, 0, 0, 0, -3.4, 0)
    emit(falling, x, y + .7, z, .29, 0x251d1a, 1, 0, 0, 0, -1.42, 0)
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

  function draw(run: Run, reduced: boolean) {
    count = 0
    if (run.raid) warning(run.raid, (run.raid.impactTick - run.tick) / ticksPerSecond, reduced)
    for (const event of run.events) {
      const age = (run.tick - event.tick) / ticksPerSecond
      if (age < 0) continue
      if (event.kind === 'bomb' || event.kind === 'breach') {
        explosion(event.to.x, event.to.z, age, event.id, event.kind === 'bomb', reduced)
      } else shot(event, age, reduced)
    }
    return count
  }

  return { vertices, draw }
}
