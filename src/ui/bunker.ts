/** @file Connect the four illustrated bunker objects to the suspended station session. */

import { bunkerText as text } from '../content/bunker'
import { archiveRoles, archiveText } from '../content/archive'
import { de } from '../content/de'
import { dossierText as file } from '../content/dossier'
import { openingText } from '../content/opening'
import type { play } from './play'
import type { panel } from './panel'
import type { OpenArchive } from './archive'
import type { Collection } from './collection'
import { archiveStamp } from './archiveStamp'
import { showFieldFiles } from './dossier'
import { icon } from './icons'
import { tutorial, type TutorialPrefs } from './tutorial'
import './bunker.css'

type RoomActions = {
  mapAction: () => 'start' | 'continue' | 'report'
  enterStation: () => Promise<void>
  title: () => void
  quickReturn: () => void
  replay: () => Promise<void>
}

const mapLabels = { start: text.start, continue: openingText.continue, report: text.report }

// Shortcuts stay with their objects, independently of tab order.
const objects = [
  ['table', '1', 'map', text.table, text.start],
  ['projector', '8', 'film', text.projector, text.school],
  ['archive', '9', 'folder', text.stand, archiveText.title],
  ['cabinet', '4', 'folder', text.cabinet, file.title],
] as const

/** Mount the bunker once. Refresh the table action and unread miniature on each visit. */
export function bunker(overlay: HTMLElement, ui: ReturnType<typeof panel>, game: ReturnType<typeof play>,
  actions: RoomActions, openArchive: OpenArchive, collection: Collection, prefs: TutorialPrefs) {
  const { session } = game
  const root = document.createElement('section')
  root.id = 'bunker'
  root.hidden = true
  root.setAttribute('aria-label', de.bunker)
  root.innerHTML = `
    <section class="room">
      <div class="print">
        <div class="sunbeam" aria-hidden="true">${Array.from({ length: 24 }, (_, i) =>
          `<i style="left:${i * 43 % 99}%;top:${i * 71 % 97}%;animation-delay:-${i * 1.73}s"></i>`).join('')}</div>
        <div class="glow" aria-hidden="true"></div>
        ${objects.map(([id, key, image, name, label]) => `
          <button data-object="${id}" aria-keyshortcuts="${key}" aria-label="${name} · ${label}">
            ${id === 'archive' ? '<i class="stand" aria-hidden="true"></i>' : ''}
            ${icon(image)}<strong>${label}</strong><kbd>${key}</kbd>
          </button>`).join('')}
      </div>
      <header><small>${de.city} · ${file.date}</small><h2>${de.bunker}</h2></header>
      <button data-room="settings" aria-keyshortcuts="6" aria-haspopup="dialog">
        ${icon('settings')}${de.settings}<kbd>6</kbd></button>
      <button data-room="title" aria-keyshortcuts="Escape">${icon('left')}${openingText.titleScreen}</button>
      <p class="archive-wait" hidden>${text.waiting}</p>
    </section>
    <dialog aria-labelledby="record-heading">
      <header><h2 id="record-heading"></h2>
        <form method="dialog"><button aria-label="${de.close}">${icon('close')}</button></form></header>
      <div class="record"></div>
    </dialog>`
  overlay.after(root)
  const get = <T extends HTMLElement = HTMLElement>(key: string) => root.querySelector<T>(key)!
  const record = get<HTMLDialogElement>('dialog')
  const course = tutorial(record, prefs, actions.enterStation)
  const table = get('[data-object="table"]')
  const stand = get('[data-object="archive"]')
  const cabinet = get('[data-object="cabinet"]')
  const projector = get('[data-object="projector"]')

  function refresh() {
    const label = mapLabels[actions.mapAction()]
    table.querySelector('strong')!.textContent = label
    table.ariaLabel = text.table + ' · ' + label
    const newest = collection.highlight()
    const unread = newest && !collection.read.includes(newest) ? newest : null
    get('.stand').innerHTML = unread ? archiveStamp(unread) : ''
    const pending = session.run.radio === 'pending'
    stand.ariaDisabled = pending ? 'true' : null
    get('.archive-wait').hidden = !pending
    stand.ariaDescription = pending ? text.waiting : unread ? archiveText.unread + ' · ' + archiveRoles[unread].name : null
    projector.ariaDescription = pending ? text.waiting : null
  }

  async function replay() {
    root.hidden = true
    try {
      await actions.replay()
    } finally {
      root.hidden = false
      cabinet.focus({ preventScroll: true })
    }
  }

  table.onclick = () => void actions.enterStation()
  stand.onclick = () => {
    if (session.run.radio !== 'pending') openArchive(stand)
  }
  cabinet.onclick = () => showFieldFiles(session, replay)
  projector.onclick = () => course.open({
    pending: session.run.radio === 'pending', finished: session.run.status !== 'holding',
  })
  get('[data-room="settings"]').onclick = () => ui.settings.showModal()
  get('[data-room="title"]').onclick = actions.title

  function keydown(event: KeyboardEvent) {
    if (root.hidden || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')) return
    const { key } = event
    if (key === 'F2') {
      event.preventDefault()
      if (!event.repeat) actions.quickReturn()
      return
    }
    const button = root.querySelector<HTMLButtonElement>(`.room [aria-keyshortcuts="${CSS.escape(key)}"]`)
    if (!button) return
    event.preventDefault()
    if (event.repeat) return
    button.focus({ preventScroll: true })
    button.click()
  }

  function show() {
    root.hidden = false
    refresh()
    table.focus({ preventScroll: true })
  }

  function hide() {
    if (record.open) record.close()
    course.close()
    root.hidden = true
  }
  return { show, refresh, settings: course.settings, hide, keydown }
}
