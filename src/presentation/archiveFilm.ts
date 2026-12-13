/** @file Three elevated shots per miniature, sampled on the projector's local clock. */

import type { ArchiveId } from '../content/archive'
import type { Selection, Orbit } from './archiveSubject'

type Take = readonly [yaw: number, sweep: number, elevation: number, zoom: number, dolly: number]
const takes = {
  roof: [[46, 24, 24, 1.35, .4], [18, 33, 38, 1.3, -.25], [76, -36, 26, 1.16, -.16]],
  outpost: [[-23, 27, 17, 1.45, -.3], [65, -26, 31, 1.11, .1], [28, 26, 41, 1.28, -.26]],
  tower: [[-40, 46, 19, 1.04, .26], [17, 39, 26, 1.16, .22], [56, 28, 47, 1.18, -.17]],
  reserve: [[-21, 38, 33, 1.41, -.32], [27, -51, 20, 1.18, .21], [74, -32, 41, 1.3, -.28]],
  stuka: [[36, -34, 62, 1.22, -.21], [10, 56, 17, 1.13, .08], [144, -37, 35, 1.51, -.47]],
  line: [[49, 28, 22, 1.54, .48], [4, 32, 31, 1.18, -.15], [113, -52, 55, 1.02, .16]],
  runner: [[83, -29, 26, 1.91, -.38], [-34, 54, 32, 1.22, -.18], [53, 44, 21, 1.07, .2]],
  guard: [[116, -49, 19, 1.93, -.62], [76, -69, 44, 1, .16], [12, 31, 18, 1.28, -.18]],
  truck: [[-61, 43, 29, 1.65, -.52], [23, 28, 21, 1.09, .21], [194, 36, 45, 1.29, -.29]],
  car: [[-29, 52, 16, 1.81, -.44], [136, -38, 37, 1.19, -.15], [-10, 51, 24, 1.28, -.18]],
  tank: [[20, -38, 14, 1.6, -.38], [59, -52, 27, 1.23, -.19], [37, 52, 38, 1.11, .23]],
  flight: [[-15, 44, 68, 1.14, -.12], [43, 67, 24, 1.11, .23], [177, -46, 42, 1.22, -.22]],
} as const satisfies Record<ArchiveId, readonly [Take, Take, Take]>

/** Return a caption index from elapsed milliseconds, or null once the desk should resume. */
export function beatAt(ms: number): 0 | 1 | 2 | null {
  return ms < 3000 ? 0 : ms < 6000 ? 1 : ms < 9000 ? 2 : null
}

/** Sample one local shot or its representative still. Each cut uses a fresh canonical configuration. */
export function shot(id: ArchiveId, ms: number, still = false) {
  const beat = beatAt(ms) ?? 2
  const [start, sweep, height, zoom, dolly] = takes[id][beat]
  const u = still ? .5 : Math.min(1, Math.max(0, ms / 3000 - beat))
  const t = u * u * (3 - 2 * u)
  const orbit: Orbit = { yaw: start + sweep * t, elevation: height + 4 * t, zoom: zoom + dolly * t }
  const selection: Selection = { id, member: null, upgrade: null, mastered: false }
  if (beat === 0 && (id === 'line' || id === 'guard' || id === 'runner')) selection.member = 0
  if ((id === 'roof' && beat === 2) || (id === 'outpost' && beat > 0)) selection.upgrade = 'capacity'
  if (id === 'tower' && beat > 0) selection.upgrade = beat === 2 ? 'aa' : 'capacity'
  return { selection, orbit }
}
