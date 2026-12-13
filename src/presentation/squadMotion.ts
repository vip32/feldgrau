/** @file Derives individual winter walking poses from route distance and the squad's recorded injuries. */

import { ticksPerSecond, type Group } from '../simulation/run'
import { roadLengths, roadPoint } from './roadMotion'
import { clamp } from './view'

// Spacing in metres relative to the squad marker, with enough slack for a
// trailing traveller to favour a leg. Mirror the whole pattern by squad.
export const patterns = {
  line:   [[1.07, 0], [.05, -1.04], [.25, 1.07], [-1.12, -.46], [-.86, .71]],
  guard:  [[.91, -.61], [-.15, -.88], [-.08, .93], [.81, .55], [-1.08, .06]],
  runner: [[1.32, -.18], [-.17, -.8], [-.41, .47], [.66, .72], [-1.29, -.36]],
}
const stride = { runner: .87, line: .72, guard: .69 }
export const squadSize = patterns.line.length

/** Sample a formation in yard metres, smoothing the heading across corners without changing the route. */
export function march(group: Group, tick: number, reduced: boolean) {
  const { lane, progress, variant } = group
  // Passenger counts can change before entry. Keep the same stride, coat
  // variation and formation side on both sides of the playable boundary.
  const id = (group.entered + 17 * lane) % 211
  const length = roadLengths[lane]
  const back = roadPoint({ lane, progress: progress - 1.15 / length })
  const front = roadPoint({ lane, progress: progress + 1.15 / length })
  const yaw = Math.atan2(back.z - front.z, front.x - back.x)
  const shotAge = (tick - group.lastShot) / ticksPerSecond
  const hitAge = (tick - group.lastHit) / ticksPerSecond
  const aim = group.facing - yaw
  const facing = yaw + Math.atan2(Math.sin(aim), Math.cos(aim)) * clamp((1 - shotAge) * 2, 0, 1)
  const injury = !group.health ? 0 : 1 - group.health / group.maxHealth
  return {
    ...roadPoint(group), cosine: Math.cos(yaw), sine: Math.sin(yaw), facing,
    spread: patterns[variant], side: id % 2 ? 1 : -1,
    phase: length * progress * Math.PI / stride[variant], id, progress, injury,
    recoil: reduced ? 0 : clamp(1 - hitAge * 2, 0, 1), reduced,
    shot: reduced ? 0 : clamp(1 - shotAge * 4, 0, 1),
    // One trailing member steps back, then catches up with the formation.
    flinch: reduced ? 0 : Math.sin(Math.PI * Math.sqrt(clamp(hitAge / .93, 0, 1))),
  }
}

/**
 * Place a member of the five-person formation. Leg phase follows distance
 * in radians, effort and limp are fractions and the heading stays in radians.
 */
export function walker(motion: ReturnType<typeof march>, member: number) {
  const { id, cosine, sine, progress, injury, reduced } = motion
  const [forward, across] = motion.spread[member]
  const variation = (id * 17 + member * 31) % 13 / 12
  const phase = motion.phase * (.962 + .076 * variation) + id * 2.3 + member * 2.5
  const behind = member === (id % 2) + 1
  const limp = behind ? injury : injury * .16
  const catchUp = motion.flinch * (behind ? .73 : .13)
  const effort = clamp(progress * (.3 + variation * .32) + limp + catchUp, 0, 1)
  const drift = reduced ? 0 : Math.sin(.22 * phase)
  const x = forward + .074 * drift - catchUp - limp * .23
  const z = across * motion.side + .106 * drift
  return {
    x: motion.x + x * cosine + z * sine,
    z: motion.z - x * sine + z * cosine,
    verge: across * motion.side * cosine < 0 ? -1 : 1,
    angle: motion.facing + z * .15 + drift * .071 + catchUp * motion.side * .65,
    phase, limp: reduced ? 0 : limp, effort: reduced ? 0 : effort, variation,
    reaction: motion.recoil * (behind ? 1 : .65),
  }
}
