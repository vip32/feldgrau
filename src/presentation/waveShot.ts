/** @file Finds a live wave's final defeat and briefly reframes the elevated yard without changing player input. */

import { groupPosition } from '../content/field'
import type { Run } from '../simulation/run'
import { clamp, limit, maxZoom, pitch, type Point, type View } from './view'

/**
 * Return a fresh wave-ending defeat since the start of this frame.
 * Ignore checkpoint history, long clock jumps, dismounts and waves ending in a breach.
 */
export function finalDefeat(run: Run, previousCleared: number): Point | undefined {
  if (run.cleared !== previousCleared + 1 || run.groups.length || run.status !== 'holding') return
  const foot = run.fallen.at(-1), vehicle = run.wrecks.at(-1)
  const last = vehicle && (!foot || vehicle.fellAt >= foot.fellAt) ? vehicle : foot
  if (!last || run.tick - last.fellAt > 6) return
  if (run.events.some(event => event.kind === 'breach' && event.tick >= last.fellAt)) return
  return groupPosition(last)
}

const ease = (t: number) => t * t * (3 - 2 * t)

/**
 * Move in, hold, then ease back over 1.2 visible seconds. Return the original
 * object outside the shot so the caller can stop updating projected markers.
 */
export function waveShot(view: View, point: Point, ms: number, obscured = false): View {
  if (ms <= 0 || ms >= 1200) return view
  const weight = ease(Math.min(1, ms / (obscured ? 420 : 300), (1200 - ms) / 650))
  const zoom = Math.min(maxZoom, view.zoom * 1.52)
  // Follow the focus as the lens tightens. Leave a little of the player's framing.
  const follow = weight * .83
  return {
    ...view,
    // Look down over a roof only when it masks the last group from this bearing.
    elevation: pitch + (obscured ? weight * 36 * Math.PI / 180 : 0),
    x: view.x + (clamp(point.x, -limit, limit) - view.x) * follow,
    z: view.z + (clamp(point.z, -limit, limit) - view.z) * follow,
    zoom: view.zoom + (zoom - view.zoom) * weight,
  }
}
