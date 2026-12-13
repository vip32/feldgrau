/** @file Local six-second station exercises in manual page coordinates, independent of mission time. */

import { examples, type ArchiveId } from '../content/archive'
import type { XYZ } from './geometry'
import type { Selection } from './archiveSubject'

export interface DemoFrame {
  selection: Selection
  label: string
  actors: { id: ArchiveId, position: XYZ, yaw: number }[]
}

/** Sample a 100 × 48 diagram in page units, with clockwise yaw in radians. Use 0, 3 and 6 for stills. */
export function demo(id: ArchiveId, seconds: number): DemoFrame {
  const t = Math.max(0, Math.min(1, seconds / 6))
  const selection: Selection = { id, member: null, upgrade: null, mastered: false }
  const actors: DemoFrame['actors'] = []
  function add(role: ArchiveId, x: number, z = 24, yaw = 0) {
    actors.push({ id: role, position: [x, 0, z], yaw })
  }
  switch (id) {
    case 'roof':
      if (t >= .34) add(id, 50, Math.max(20, 52 - 48*t))
      break
    case 'outpost': case 'tower':
      if (t >= 2 / 3) selection.upgrade = id === 'tower' ? 'aa' : 'capacity'
      // Make space on the deck before the second operator walks in from the right.
      add(id, 50 - Math.max(0, Math.min(8, (t - .25) * 22)))
      if (selection.upgrade) add(id, Math.max(58, 110 - (t - 2 / 3) * 210))
      break
    case 'reserve':
      add(id, 13 + Math.min(t*83,58))
      break
    case 'stuka':
      add(id, 14+72*t, 26-9*t,-.12)
      break
    case 'line':
      add(id, 18+64*t)
      break
    case 'runner':
      add(id, 13+74*t, 14)
      add('line',33+38*t,34)
      break
    case 'guard': {
      const turn = Math.max(0,Math.min(1, (t-.42)/.16))
      add(id, 15+63*t, 33-Math.max(0,t-.5)*38, -.88*turn)
      break
    }
    case 'truck': {
      const walk = Math.max(0,t-.48)
      add(id, Math.min(40,14+65*t))
      if (walk > 0) add('line',36+88*walk, 12)
      if (walk > .1) add('line',36+72*(walk-.1), 35)
      break
    }
    case 'car':
      add(id,41+43*t,19)
      add('line',14+43*t,32)
      break
    case 'tank':
      add(id,16+58*t,14)
      add('line',16+68*t,34)
      break
    case 'flight': {
      const turn = Math.max(0,t-.52)*Math.PI
      add(id,13+Math.min(t,.52)*79+26*Math.sin(turn),30-18*(1-Math.cos(turn)),-turn)
      break
    }
  }
  return { selection, actors, label: examples[id][Math.min(2, Math.floor(3*t))] }
}
