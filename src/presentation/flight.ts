/** @file Places a pair of miniature aircraft along a single pass in yard coordinates. */

import { bearing, clamp, pitch, quarter, type View } from './view'

export const crossing = 4.25
export const duration = 9.5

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
