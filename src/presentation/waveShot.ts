/** @file Finds a live wave's final defeat and briefly reframes the elevated yard without changing player input. */

import { groupPosition } from '../content/field'
import type { Run } from '../simulation/run'
import { clamp, limit, maxZoom, pitch, type Point, type View } from './view'

export type Defeat = Point & { kind: 'infantry' | 'vehicle' }

/**
 * Return a fresh wave-ending defeat since the start of this frame.
 * Ignore checkpoint history, long clock jumps, dismounts and waves ending in a breach.
 */
export function finalDefeat(run: Run, previousCleared: number): Defeat | undefined {
  if (run.cleared !== previousCleared + 1 || run.groups.length || run.status !== 'holding') return
  const foot = run.fallen.at(-1), vehicle = run.wrecks.at(-1)
  const last = vehicle && (!foot || vehicle.fellAt >= foot.fellAt) ? vehicle : foot
  if (!last || run.tick - last.fellAt > 6) return
  if (run.events.some(event => event.kind === 'breach' && event.tick >= last.fellAt)) return
  return { ...groupPosition(last), kind: last.vehicle ? 'vehicle' : 'infantry' }
}

const push = 1350, release = 2450, end = 3850
const ease = (t: number) => t * t * (3 - 2 * t)

/** Scale real frame time to run at 0.22× until the pullback, then ease back to the selected speed. */
export function waveRate(ms: number, speed: number) {
  const recover = ease(clamp((ms - release) / (end - release), 0, 1))
  return 1 - (1 - .22 / speed) * (1 - recover)
}

/**
 * Move in, hold, then ease back over 3.85 visible seconds. Return the original
 * object outside the shot so the caller can stop updating projected markers.
 */
export function waveShot(view: View, point: Point, ms: number, obscured = false): View {
  if (ms <= 0 || ms >= end) return view
  const weight = ease(Math.min(1, ms / push, (end - ms) / (end - release)))
  const zoom = Math.min(maxZoom, view.zoom * 2.1)
  // Follow the focus as the lens tightens. Leave a little of the player's framing.
  const follow = weight * .94
  return {
    ...view,
    // Look down over a roof only when it masks the last group from this bearing.
    elevation: pitch + (obscured ? weight * 36 * Math.PI / 180 : 0),
    x: view.x + (clamp(point.x, -limit, limit) - view.x) * follow,
    z: view.z + (clamp(point.z, -limit, limit) - view.z) * follow,
    zoom: view.zoom + (zoom - view.zoom) * weight,
  }
}
