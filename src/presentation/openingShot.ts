/** @file Samples the elevated opening camera, arriving locomotive and two-aircraft pass. */

import { crossing, formation } from './flight'
import { clamp, home, maxZoom } from './view'

export const openingDuration = 8
const brakingSeconds = 7.5
const approachMetres = 20

function arrival(seconds: number) {
  // Constant braking brings the train to rest at the normal gameplay position.
  const remaining = Math.max(0, 1 - seconds / brakingSeconds)
  const offset = approachMetres * remaining * remaining
  const t = seconds / openingDuration
  const close = 1 - t * t * (3 - 2 * t)
  const view = {
    x: offset - 2.4 * close,
    z: 2.7 * close,
    turn: .18 * close,
    zoom: home.zoom + (maxZoom - home.zoom) * close,
  }
  return { view, offset, speed: 2 * approachMetres / brakingSeconds * remaining }
}

// Author the pass for the midpoint framing, keeping its path independent of camera motion.
const pass = { origin: arrival(crossing).view, start: 0 }

/** Sample film time in seconds, clamped to the shot. Offset and speed are metres and metres per second. */
export function openingShot(seconds: number) {
  const age = clamp(seconds, 0, openingDuration)
  return { ...arrival(age), planes: formation(pass, age) }
}
