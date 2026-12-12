/** @file Building footprints and track positions shared by the 3D yard, camera and minimap. */

// Coordinates are in metres. The rails run along X and Y is elevation.
export const sites = [
  { id: 'workshop', x: 10, z: -14, width: 12, depth: 6, height: 4.7 },
  { id: 'store', x: -12, z: -19, width: 12, depth: 5.5, height: 4.3 },
  { id: 'depot', x: -5, z: 7.8, width: 31, depth: 4.8, height: 5.1 },
  { id: 'tower', x: -17, z: 17, width: 6, depth: 6, height: 11 },
] as const

export type Site = typeof sites[number]
export type SiteId = Site['id']
export const tracks = [-3.6, 0]
export const extent = 160

// Each ruined factory spans four yard units per bay. Keep the same outline
// for the scene, the order map and the solid remains around the approaches.
// Broken piers on the near wall frame the four roads behind the factories.
// The east shed also has a vehicle aisle through both end walls.
export type BrokenWall = { side: number; first: number; last: number; aisle?: boolean }
export const factories = [
  [10, 23, 8, 223], [-28, 26, 6, 43], [41, 12, 4, 101],
  [40, -8, 4, 499, { side: -1, first: 0, last: 2, aisle: true }],
  [17, -33, 6, 318, { side: 1, first: 2, last: 4 }],
  [-22, -36, 5, 789, { side: 1, first: 4, last: 5 }],
  [-44, -15, 5, 94, { side: 1, first: 3, last: 5 }],
  [-44, 8, 5, 404], [4, 46, 9, 15],
] as const

export const ruins = factories.map(([x, z, bays]) => ({ x, z, width: bays * 4, depth: 10, height: 2.5 }))
