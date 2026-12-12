/** @file Shared outpost sites, six snowbound approaches and distance-based squad movement. */

import { sites } from './yard'

export const grid = [[-27, -12.7], [-15.5, -12.7], [0, -20.8], [26, -12.7]].map(([x, z], i) => ({
  id: 'grid' + (i + 1), x, z, height: 0,
}))
export const positions = [...sites, ...grid]

type Point = { x: number; z: number }
type Traveller = { lane: number; progress: number }
export const station = { x: 0, z: -8 }
const path = (...points: [number, number][]) => [...points.map(([x, z]) => ({ x, z })), station]

// Two service roads, two factory gates and two passages between the sheds.
// Each branch joins the same station boundary clear of the rolling stock.
export const routes = [
  path([-34, -9], [-24, -8.7], [-15, -9.1], [-7, -8.7]),
  path([34, -8], [26, -8.7], [16, -8.4], [8, -8.8]),
  path([-32, -23], [-26, -21.8], [-21, -19], [-20, -14], [-18, -11.8], [-11, -9.6]),
  path([32, -23], [25, -20.6], [20.5, -17.8], [20, -12.5], [16, -9.5], [9, -9.3]),
  path([-10, -27], [-4, -24.4], [-3.4, -20.3], [-1.4, -14.3]),
  path([16, -24.5], [10, -22.4], [4, -20], [2.4, -17], [1.4, -12.2]),
]

const lanes = routes.map(points => {
  let length = 0
  const segments = points.slice(1).map((b, i) => {
    const a = points[i]
    const distance = Math.hypot(b.x - a.x, b.z - a.z)
    length += distance
    return { a, b, distance, end: length, yaw: Math.atan2(a.z - b.z, b.x - a.x) }
  })
  return { segments, length }
})

function locate({ lane, progress }: Traveller) {
  const { segments, length } = lanes[lane]
  const along = Math.max(0, Math.min(1, progress)) * length
  const segment = segments.find(s => s.end >= along) ?? segments[segments.length - 1]
  return { segment, t: 1 - (segment.end - along) / segment.distance }
}

/** Return the current point along a route, moving equal distances per fraction of the journey. */
export function groupPosition(group: Traveller): Point {
  if (group.progress >= 1) return { ...station }
  const { segment: { a, b }, t } = locate(group)
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }
}

/** Return the walking direction as a Babylon Y rotation in radians, with local forward along X. */
export function groupHeading(group: Traveller) {
  return locate(group).segment.yaw
}
