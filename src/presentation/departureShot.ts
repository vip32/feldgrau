/** @file Moves the successful mission's train clear of the yard along its existing track. */

import type { Run } from '../simulation/run'
import { clamp, maxZoom, pitch, type View } from './view'

export const departureDuration = 10
// Allow the last wagon to clear the yard's 69-metre fog boundary.
const distance = 100

/**
 * Sample presentation seconds since departure. A constant acceleration starts
 * at rest. Offset is signed X in metres and speed is in metres per second.
 * Skip to departureDuration to present the empty track without animation.
 */
export function departureShot(seconds: number) {
  const t = clamp(seconds / departureDuration, 0, 1)
  if (!t) return { offset: 0, speed: 0 }
  return { offset: -distance * t * t, speed: 2 * distance * t / departureDuration }
}

/**
 * Follow the last lit compartment or linger over the people left on the
 * platform. The raised camera eases back to its original framing by the
 * end of the ten-second shot. The caller bypasses this for reduced motion.
 */
export function departureView(view: View, exitSeconds: number, carriage: Run['carriage']): View {
  if (exitSeconds <= 0 || exitSeconds >= departureDuration) return view
  const t = Math.min(1, exitSeconds / 2.8, (departureDuration - exitSeconds) / 3.9)
  const weight = t * t * (3 - 2 * t)
  const load = carriage === 'passengers'
  const follow = load ? clamp(9 + departureShot(exitSeconds).offset * .63, -13, 9) : -4.5
  const elevation = view.elevation ?? pitch
  return {
    ...view,
    x: view.x + (follow - view.x) * weight,
    z: view.z + ((load ? .1 : 3.2) - view.z) * weight,
    zoom: view.zoom + (Math.min(maxZoom, view.zoom * 1.33) - view.zoom) * weight,
    elevation: elevation + .067 * weight,
  }
}
