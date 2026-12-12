/** @file Moves the successful mission's train clear of the yard along its existing track. */

import { clamp } from './view'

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
