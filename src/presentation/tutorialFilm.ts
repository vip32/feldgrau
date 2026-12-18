/** @file Sample the bunker projector independently of the mission clock. */

import { filmMs } from '../content/tutorialFilms'

const beatMs = filmMs / 3

/** Return the beat and its progress from elapsed milliseconds, holding the final pose for
 * reduced motion. The opening leader shares the first beat. At the cut, return null. */
export function filmFrame(ms: number, reduced: boolean): { beat: 0 | 1 | 2, progress: number } | null {
  if (ms >= filmMs) return null
  const beat = ms < beatMs ? 0 : ms < 2 * beatMs ? 1 : 2
  return { beat, progress: reduced ? 1 : Math.max(0, ms - beat * beatMs) / beatMs }
}
