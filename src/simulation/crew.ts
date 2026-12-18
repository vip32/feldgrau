/** @file Crew promotions, mobile reserve orders and warning-to-impact rules for hostile flights. */

import { flights } from '../content/escalation'
import { mission } from '../content/mission'
import { groupPosition, positions } from '../content/field'
import { postOrigin } from '../content/post'
import { latePressure, rules, towerRelief, ticksPerSecond } from './rules'
import type { Group, Post, Run } from './run'

export const parking = new Map([
  ['grid1', { x: -31.8, z: -11.4 }], ['grid2', { x: -10.7, z: -12.25 }],
  ['grid3', { x: 0, z: -17.3 }], ['grid4', { x: 30.8, z: -12.7 }],
])

/** Apply the setup bonus consistently to new crews, role conversions and already occupied sites. */
export function experience(run: Run, id: string, air = false) {
  const veteran = run.training && !air && run.instructor === id
  const initial = air ? 1 : rules.trainingExperience
  return { veteran, experience: veteran ? rules.veteranExperience : run.training ? initial : 0 }
}

/** Recruit once after the third wave, or move an arrived reserve to a different outpost for free. */
export function dispatch(run: Run, site: string) {
  const prior = run.reserve
  const to = parking.get(site)
  if (!to || run.cleared < 3 || (prior ? prior.site === site || prior.arriveTick > run.tick
    : run.rm < mission.costs.reserve)) return false
  if (!prior) {
    run.rm -= mission.costs.reserve
    run.spent += mission.costs.reserve
  }
  run.reserve = {
    from: prior?.to ?? { x: 0, z: -8 }, to, site, startTick: run.tick,
    arriveTick: run.tick + rules.reserveSeconds * ticksPerSecond, lastAction: -100, facing: 0,
  }
  return true
}

/** Credit a crew once per defeat or interception. Only the first AA promotion restores a point. */
export function credit(run: Run, post: Post) {
  const air = post.upgrade === 'aa'
  post.credited++
  post.experience++
  if (post.veteran || post.experience < (air ? rules.veteranFlights : rules.veteranExperience)) return
  post.veteran = true
  if (air) run.commandPoints = Math.min(mission.budget.commandPoints, run.commandPoints + 1)
}

/**
 * Accumulate interruptions per wave. On Veteran a previously damaged crew
 * can be lost in a later wave. Relief and blackout prevent the count rising.
 */
export function interrupt(run: Run, post: Post) {
  if (run.difficulty === 'recruit' || post.lost) return
  post.interruptions++
  const lateVeteran = run.ruleVersion >= 10 && run.difficulty === 'veteran' && run.cleared >= 5
  if (post.interruptions !== (lateVeteran ? rules.lateVeteranThreshold : rules.damageThreshold)) return
  const id = post.id
  if (!post.damaged) {
    post.damaged = true
    run.moments.push({ tick: run.tick, kind: 'damage', id, amount: 0 })
  } else if (run.difficulty === 'veteran') {
    post.lost = true
    post.damaged = false
    post.veteran = false
    post.experience = 0
    post.pressure = 0
    post.disabledUntil = 0
    // A warning may resolve on the same step as a previously queued manual order.
    if (run.volley?.post === id) run.volley = null
    run.losses++
    run.moments.push({ tick: run.tick, kind: 'loss', id, amount: 0 })
  }
}

/**
 * Restore an affected post if the corresponding order is affordable.
 * The caller commits the RM cost. Replacements inherit the site, never the lost crew's experience.
 */
export function restoreCrew(run: Run, id: string, kind: 'repair' | 'replace'): boolean {
  const post = run.posts.find(p => p.id === id)
  const amount = mission.costs[kind]
  if (!post || run.rm < amount || (kind === 'repair' ? !post.damaged : !post.lost)) return false
  post.damaged = false
  post.lost = false
  post.pressure = 0
  post.disabledUntil = 0
  post.repairedAt = run.tick
  if (kind === 'repair') run.repairs++
  run.moments.push({ tick: run.tick, kind: kind === 'repair' ? 'repair' : 'replacement', id, amount })
  return true
}

// Reserve two separated drops per wave and room for all sixteen scheduled vehicles
// across the six detailed wrecks and their cold, flattened remains.
export const debrisLimits = { kits: mission.waves.length * 2, scrap: 10 }

/** Retain a sparse visual record of a defeat without adding obstacles or changing the mission clock. */
export function leaveDebris(run: Run, group: Group) {
  if (group.vehicle) {
    run.wrecks.push({ ...group, fellAt: run.tick })
    if (run.wrecks.length > 6) {
      const point = groupPosition(run.wrecks.shift()!)
      if (run.scrap.length < debrisLimits.scrap &&
          !run.scrap.some(s => (s.x - point.x) ** 2 + (s.z - point.z) ** 2 < 4)) run.scrap.push(point)
    }
    return
  }
  run.fallen.push({ ...group, fellAt: run.tick })
  const { lane, progress } = group
  const wave = run.cleared + 1
  if (progress > .8 || run.kits.length >= debrisLimits.kits || run.kits.at(-2)?.wave === wave) return
  if (run.kits.some(k => k.lane === lane && (k.wave === wave || Math.abs(k.progress - progress) < .14))) return
  run.kits.push({ wave, tick: run.tick, lane, progress })
}

/** Retain recent visual damage in mission order, independent of graphics quality. */
export function scar(run: Run, at: { x: number; z: number }, site?: string) {
  run.scars.push({ x: at.x, z: at.z, tick: run.tick, site })
  if (run.scars.length > 18) run.scars.shift()
}

function responders(run: Run) {
  const crews = run.posts.filter(post => post.upgrade === 'aa')
  // Use the tower's relief first, independent of construction order.
  if (run.ruleVersion >= 9) crews.sort((a, b) => Number(b.id === 'tower') - Number(a.id === 'tower'))
  return crews.flatMap(post => post.mastered ? [post, post] : [post])
}

/** Re-evaluate the preview when a crew changes role. New purchases can cover a marked crew. */
export function cover(run: Run) {
  const air = run.air
  if (!air || run.tick >= air.impactTick) return
  // The sites were marked at the siren. A late specialization must not erase a flight.
  const ready = responders(run)
  air.covered = air.targets.slice(0, ready.length)
  if (run.ruleVersion >= 9) air.towerCover = air.covered.filter((_, i) => ready[i].id === 'tower')
}

/** Mark different crews before a raid, settle each once and keep any earned relief until it expires. */
export function airStep(run: Run) {
  const flight = flights.find(f => run.tick === (f.seconds - rules.airWarningSeconds) * ticksPerSecond)
  if (flight) {
    const crews = run.posts.filter(post => !post.lost && post.upgrade !== 'aa')
    if (latePressure(run) && flight.wave >= 9) {
      // Mark the leading crew first so a single interceptor always protects it.
      // Choose a second productive site from the runners-up at warning time.
      crews.sort((a, b) => b.credited - a.credited || (a.id < b.id ? -1 : Number(a.id > b.id)))
      if (crews[2]?.credited && (run.seed + flight.wave) % 3 === 0) {
        const second = crews[1]
        crews[1] = crews[2]
        crews[2] = second
      }
    }
    const targets = crews.slice(0, flight.count).map(post => post.id)
    run.air = { impactTick: flight.seconds * ticksPerSecond, targets, covered: [], blackout: false }
    cover(run)
  }
  const air = run.air
  if (!air) return
  const duration = air.towerCover?.length ? towerRelief(run) : rules.flyoutSeconds
  if (run.tick >= air.impactTick + duration * ticksPerSecond) run.air = null
  if (run.tick !== air.impactTick) return
  const ready = responders(run)
  air.targets.forEach((id, i) => {
    if (ready[i]) {
      run.intercepted++
      credit(run, ready[i])
      return
    }
    const post = run.posts.find(p => p.id === id)!
    const to = postOrigin(positions.find(p => p.id === id)!, post.upgrade)
    const duration = air.blackout ? rules.blackoutSeconds : rules.airDisableSeconds
    if (!post.lost) {
      post.disabledUntil = run.tick + duration * ticksPerSecond
      if (!air.blackout) interrupt(run, post)
    }
    run.disrupted++
    scar(run, to, id)
    run.events.push({ id: ++run.eventId, tick: run.tick, kind: 'bomb', cause: 'raid', from: { ...to, y: 18 }, to })
  })
}
