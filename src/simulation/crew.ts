/** @file Crew promotions, mobile reserve orders and warning-to-impact rules for hostile flights. */

import { flights } from '../content/escalation'
import { mission } from '../content/mission'
import { positions } from '../content/field'
import { postOrigin } from '../content/post'
import { rules, ticksPerSecond } from './rules'
import type { Post, Run } from './run'

const parking = new Map([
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
  if (!prior) run.rm -= mission.costs.reserve
  run.reserve = {
    from: prior?.to ?? { x: 0, z: -8 }, to, site, startTick: run.tick,
    arriveTick: run.tick + rules.reserveSeconds * ticksPerSecond, lastAction: -100, facing: 0,
  }
  return true
}

/** Credit a crew once per defeat or interception. Only the first AA promotion restores a point. */
export function credit(run: Run, post: Post) {
  const air = post.upgrade === 'aa'
  post.experience++
  if (post.veteran || post.experience < (air ? rules.veteranFlights : rules.veteranExperience)) return
  post.veteran = true
  if (air) run.commandPoints = Math.min(mission.budget.commandPoints, run.commandPoints + 1)
}

/** Retain recent visual damage in mission order, independent of graphics quality. */
export function scar(run: Run, at: { x: number; z: number }, site?: string) {
  run.scars.push({ x: at.x, z: at.z, tick: run.tick, site })
  if (run.scars.length > 18) run.scars.shift()
}

function responders(run: Run) {
  return run.posts.filter(post => post.upgrade === 'aa').flatMap(post => post.mastered ? [post, post] : [post])
}

/** Re-evaluate the preview when a crew changes role. New purchases can cover a marked crew. */
export function cover(run: Run) {
  const air = run.air
  if (!air || run.tick >= air.impactTick) return
  // The sites were marked at the siren. A late specialization must not erase a flight.
  air.covered = air.targets.slice(0, responders(run).length)
}

/** Mark different crews before a raid, settle each once, then retain the flyout for three seconds. */
export function airStep(run: Run) {
  const flight = flights.find(f => run.tick === (f.seconds - rules.airWarningSeconds) * ticksPerSecond)
  if (flight) {
    const crews = run.posts.filter(post => post.upgrade !== 'aa')
    const targets = crews.slice(0, flight.count).map(post => post.id)
    run.air = { impactTick: flight.seconds * ticksPerSecond, targets, covered: [], blackout: false }
    cover(run)
  }
  const air = run.air
  if (!air) return
  if (run.tick >= air.impactTick + 3 * ticksPerSecond) run.air = null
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
    post.disabledUntil = run.tick + duration * ticksPerSecond
    run.disrupted++
    scar(run, to, id)
    run.events.push({ id: ++run.eventId, tick: run.tick, kind: 'bomb', cause: 'raid', from: { ...to, y: 18 }, to })
  })
}
