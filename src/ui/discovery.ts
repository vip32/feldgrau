/** @file Publishes committed station encounters and briefly shows new files in the full yard HUD. */

import { archiveRoles, archiveText, type ArchiveId } from '../content/archive'
import type { Session } from '../simulation/session'
import { archiveStamp } from './archiveStamp'
import type { Collection } from './collection'
import './discovery.css'

/** Connect one page's collection to yard entry, validated retries and live encounter batches. */
export function discovery(overlay: HTMLElement, session: Session, collection: Collection) {
  const card = document.createElement('div')
  card.dataset.discovery = ''
  card.setAttribute('role', 'status')
  const waiting: ArchiveId[][] = []
  let timer = 0

  function clear() {
    window.clearTimeout(timer)
    timer = 0
    waiting.length = 0
    card.remove()
  }

  function showNext() {
    const ids = waiting.shift()
    if (!ids) return clear()
    const [id] = ids
    if (ids.length === 1) {
      card.innerHTML = archiveStamp(id) +
        `<span><small>${archiveText.discovery}</small>${archiveRoles[id].name}</span>`
    } else card.textContent = ids.length + ' ' + archiveText.discoveries
    overlay.append(card)
    timer = window.setTimeout(showNext, 3200)
  }

  function restored() {
    clear()
    collection.merge(session.takeRestored().map(event => event.role))
  }

  function enter() {
    const pair = collection.merge(['stuka'])
    restored()
    if (pair.length && !session.saved && !overlay.hidden && !overlay.hasAttribute('data-minimal')) {
      waiting.push(pair)
      showNext()
    }
  }

  function flush(quiet: boolean) {
    if (quiet && timer) clear()
    const events = session.drainEncounters()
    if (!events.length) return
    const added = collection.merge(events.map(event => event.role))
    if (quiet || !added.length) return

    // A single fast frame may contain several separate first sightings.
    const groups = new Map<number, ArchiveId[]>()
    for (const { role, tick } of events) {
      if (!added.includes(role)) continue
      if (!groups.has(tick)) groups.set(tick, [])
      groups.get(tick)!.push(role)
    }
    waiting.push(...groups.values())
    if (!timer) showNext()
  }

  return { enter, restored, flush }
}
