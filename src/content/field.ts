/** @file Shared yard coordinates for the playtest's prepared sites and approach lanes. */

import { sites } from './yard'

// Four open cells on the eight-unit service grid. Other cells contain scenery or tracks.
export const grid = [-21, -13, -5, 27].map((x, i) => ({
  id: 'grid' + (i + 1), x, z: -12.5, height: 0,
}))
export const positions = [...sites, ...grid]

export const routes = [-1, 1].map(side => [
  { x: 32 * side, z: -10.5 }, { x: 24 * side, z: -8.5 },
  { x: 16 * side, z: -8 }, { x: 8 * side, z: -8.5 }, { x: 0, z: -7.5 },
])

/** Interpolate a group's normalized travel distance on its lane in yard coordinates. */
export function groupPosition(group: { lane: number; progress: number }) {
  const path = routes[group.lane]
  const distance = Math.min(1, Math.max(0, group.progress)) * (path.length - 1)
  const i = Math.min(Math.floor(distance), path.length - 2)
  const a = path[i], b = path[i + 1]
  return { x: a.x + (b.x - a.x) * (distance - i), z: a.z + (b.z - a.z) * (distance - i) }
}
