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
