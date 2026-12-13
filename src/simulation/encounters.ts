/** @file Collects the first appearance of each station role outside the mission state and command log. */

import type { Vehicle } from '../content/escalation'
import type { Order, Variant } from './run'

export type Encounter = {
  tick: number
  role: Variant | Vehicle | 'roof' | 'outpost' | 'tower' | 'reserve' | 'flight'
}
export type EncounterSink = (event: Encounter) => void

/** Buffer one attempt's first encounters in mission order. Draining keeps the set of roles already seen. */
export function encounterBuffer() {
  const seen = new Set<Encounter['role']>()
  const pending: Encounter[] = []
  const record: EncounterSink = event => {
    if (seen.has(event.role)) return
    seen.add(event.role)
    pending.push(event)
  }
  return {
    record,
    committed(order: Order, tick: number) {
      switch (order.kind) {
        case 'occupy': record({ tick, role: order.id === 'tower' ? 'tower' : 'roof' }); break
        case 'build': record({ tick, role: 'outpost' }); break
        case 'reserve': record({ tick, role: 'reserve' }); break
      }
    },
    drain: () => pending.splice(0),
  }
}
