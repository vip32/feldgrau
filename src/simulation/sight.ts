/** @file Tests visibility through the station's fixed scenery without consulting the camera or renderer. */

import { ruins, sites } from '../content/yard'

type Point = { x: number; z: number }
type Origin = Point & { y: number }
export const groupHeight = 1.15
export const obstacles = [...sites, ...ruins].map(box => ({
  site: 'id' in box ? box.id : null,
  left: box.x - box.width / 2, right: box.x + box.width / 2,
  back: box.z - box.depth / 2, front: box.z + box.depth / 2, height: box.height,
}))

/** Return the first fraction of the view segment low enough to touch an obstacle, in [0, 1]. */
export function shadowStart(origin: Origin, height: number) {
  return origin.y <= height ? 0 : (origin.y - height) / (origin.y - groupHeight)
}

/**
 * Test a station position against the shared group height. Ignore only the
 * supporting roof. A segment touching the edge of a solid footprint is blocked.
 */
export function clearView(origin: Origin, target: Point, roof?: string): boolean {
  const dx = target.x - origin.x, dz = target.z - origin.z
  for (const box of obstacles) {
    if (box.site === roof) continue
    if (Math.max(origin.x, target.x) < box.left || Math.min(origin.x, target.x) > box.right
      || Math.max(origin.z, target.z) < box.back || Math.min(origin.z, target.z) > box.front) continue
    // The bounds check already handled axes parallel to a wall.
    let entry = shadowStart(origin, box.height), exit = 1
    if (dx) {
      entry = Math.max(entry, ((dx > 0 ? box.left : box.right) - origin.x) / dx)
      exit = Math.min(exit, ((dx > 0 ? box.right : box.left) - origin.x) / dx)
    }
    if (dz) {
      entry = Math.max(entry, ((dz > 0 ? box.back : box.front) - origin.z) / dz)
      exit = Math.min(exit, ((dz > 0 ? box.front : box.back) - origin.z) / dz)
    }
    if (entry <= exit) return false
  }
  return true
}
