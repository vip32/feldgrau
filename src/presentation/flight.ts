/** @file Places a pair of miniature aircraft along a single pass in yard coordinates. */

import { bearing, clamp, pitch, quarter, type View } from './view'

export const crossing = 4.25
export const duration = 9.5
export const supportLeadSeconds = 2
export const supportStaggerSeconds = .35
// The lead Stuka reaches the bottom of its dive this many seconds before impact.
export const supportPullUpSeconds = 1
// Both the silhouette and its whistle start this many mission seconds before impact.
export const supportDropSeconds = 1.3
export const hostileDropSeconds = 1.2

export type Pass = { origin: View; start: number }
export type Plane = { x: number; y: number; z: number; yaw: number; bank: number; spin: number }

/**
 * Sample the formation using elapsed weather seconds. The view at launch fixes
 * the route so subsequent camera moves never pull the aircraft along with them.
 * Returns no aircraft outside the pass, including before the opening cue.
 */
export function formation(pass: Pass, seconds: number): Plane[] {
  const age = seconds - pass.start
  if (age < 0 || age >= duration) return []
  const { x, z, zoom, turn } = pass.origin
  const heading = bearing + turn * quarter
  const c = Math.cos(heading), s = Math.sin(heading)
  const altitude = 18.5
  // Leave the bottom half of the frame for the locomotive and selected site.
  const centre = (6.6 / zoom - (altitude - 1) * Math.cos(pitch)) / Math.sin(pitch)
  const travel = (crossing - age) * 19
  return [-1, 1].map(side => {
    const across = travel + side * 9.6
    const depth = centre + travel * .47 + side * 1.65
    return {
      x: x + across * c + depth * s,
      z: z - across * s + depth * c,
      y: altitude + side * .45 + .22 * Math.sin(age * 1.8 + side),
      yaw: heading - Math.atan(.47),
      bank: .13 * Math.sin(age * 1.3 + side * .6),
      spin: age * (42 + side * 1.1),
    }
  })
}

/**
 * Project a flight into the current camera's stereo field. The virtual listener
 * follows the raised view's ground focus. Distance uses yard units and positive
 * approach means the source is drawing nearer.
 */
export function engineSources(planes: Plane[], view: View) {
  const angle = bearing + view.turn * quarter
  return planes.map(({ x, y, z, yaw }) => {
    const dx = x - view.x, dz = z - view.z
    const distance = Math.hypot(dx, y, dz)
    const pan = clamp((Math.cos(angle) * dx - Math.sin(angle) * dz) / distance, -1, 1)
    const approach = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / distance
    return { pan, distance, approach }
  })
}

/**
 * Sample a short game-time support pass centred on a player's chosen road.
 * Offset is in seconds relative to the impact. A second aircraft follows above.
 */
export function supportFlight(point: { x: number; z: number }, offset: number): Plane[] {
  if (offset < -supportLeadSeconds || offset > 1.25) return []
  return [0, 1].map(i => {
    const t = offset + supportPullUpSeconds - i * supportStaggerSeconds
    return {
      x: point.x - t * 38,
      y: 13 + 3 * t * t + i * 1.8,
      z: point.z + i * 5,
      yaw: 0, bank: .2 * Math.sin(t * 2 + i), spin: 42 * t,
    }
  })
}
