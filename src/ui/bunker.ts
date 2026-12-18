/** @file Connects the illustrated command room and chapter map to the active station session. */

import { bunkerText as text } from '../content/bunker'
import { archiveRoles, archiveText } from '../content/archive'
import { de } from '../content/de'
import { dossierText as file } from '../content/dossier'
import { openingText } from '../content/opening'
import { story } from '../content/story'
import { mission } from '../content/mission'
import { ticksPerSecond } from '../simulation/run'
import type { play } from './play'
import type { panel } from './panel'
import type { OpenArchive } from './archive'
import type { Collection } from './collection'
import { archiveStamp } from './archiveStamp'
import { showDossier } from './dossier'
import { icon } from './icons'
import { clock, money, points } from './mission'
import { letter } from './story'
import './bunker.css'
import { tutorial, type TutorialPrefs } from './tutorial'

// Percentages in the uncropped bunker print. Keep DOM and digit order identical.
const objects = [
  ['table', 'map', text.table, de.city, 51, 63],
  ['wall', 'wave', text.wall, file.date, 68, 23],
  ['radio', 'radio', de.briefing, text.radio, 14, 39],
  ['cabinet', 'folder', openingText.dossier, text.cabinet, 28, 31],
  ['phone', 'phone', text.requests, text.phone, 35, 83],
  ['lamp', 'settings', de.settings, text.lamp, 61, 43],
  ['tray', 'mail', story.letter, text.tray, 46, 89],
  ['projector', 'film', text.school, text.projector, 50, 20],
  ['archive', 'folder', archiveText.title, text.stand, 73, 54],
] as const

/** Mount the nine keyboard targets once. Read live orders and results whenever a record opens. */
export function bunker(overlay: HTMLElement, ui: ReturnType<typeof panel>, game: ReturnType<typeof play>,
  enter: () => void, title: () => void, requests: () => void, openArchive: OpenArchive, collection: Collection, prefs: TutorialPrefs) {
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
        ${objects.map(([id, image, label, name, x, y], i) => `
          <button data-object="${id}" aria-keyshortcuts="${i + 1}" aria-label="${name} · ${label}"
            style="left:${x}%;top:${y}%" ${id === 'lamp' ? 'popovertarget="settings"' : ''}>
            ${id === 'archive' ? '<i class="stand" aria-hidden="true"></i>' : ''}
            <span>${icon(image)}<kbd>${i + 1}</kbd></span><strong>${label}${id === 'archive' ?
              `<small class="archive-wait" hidden>${text.waiting}</small>` : ''}</strong>
          </button>`).join('')}
      </div>
      <header><small>${de.city} · ${file.date}</small><h2>${de.bunker}</h2></header>
      <button class="back" data-room="title">${icon('left')}${openingText.titleScreen}</button>
      <div class="legend"><kbd>1–9</kbd> ${text.selectObject}</div>
      <button class="forward" data-room="yard">${icon('train')}
        <span><small></small>${file.enter}</span>${icon('right')}</button>
    </section>
    <section class="chart" aria-label="${text.table}" hidden>
      <div class="print">
        <button class="pin" data-room="chapter" aria-label="${text.select}" aria-haspopup="dialog"><span>${de.city}</span></button>
        <button class="ticket" data-room="chapter" aria-label="${text.select} · ${de.chapter}" aria-haspopup="dialog"></button>
      </div>
      <button class="back" data-room="back">${icon('left')}${de.bunker}</button>
      <button class="forward" data-room="yard"><span><small></small>${file.enter}</span>${icon('right')}</button>
    </section>
    <dialog aria-labelledby="record-heading">
      <header><h2 id="record-heading"></h2>
        <form method="dialog"><button aria-label="${de.close}">${icon('close')}</button></form></header>
      <div class="record"></div>
    </dialog>`
  overlay.after(root)
  const get = <T extends HTMLElement = HTMLElement>(key: string) => root.querySelector<T>(key)!
  const room = get('.room')
  const map = get('.chart')
  const record = get<HTMLDialogElement>('dialog')
  const course = tutorial(record, prefs)
  const table = get('[data-object="table"]')
  const stand = get('[data-object="archive"]')
  const display = get('.stand')

  function refresh() {
    const run = session.preview
    const status = run.status !== 'holding' ? de[run.status] : session.mode === 'ready' ? text.prepared :
      text.pause + ' · ' + clock(Math.floor(run.tick / ticksPerSecond))
    for (const label of root.querySelectorAll('.forward small')) label.textContent = status
    const newest = collection.highlight()
    const unread = newest && !collection.read.includes(newest) ? newest : null
    display.innerHTML = unread ? archiveStamp(unread) : ''
    const pending = run.radio === 'pending'
    stand.ariaDisabled = pending ? 'true' : null
    get('.archive-wait').hidden = !pending
    stand.setAttribute('aria-description', pending ? text.waiting :
      unread ? archiveText.unread + ' · ' + archiveRoles[unread].name : '')
  }

  function chart(visible: boolean) {
    room.hidden = visible
    map.hidden = !visible
    const next = visible ? get('.pin') : table
    next.focus({ preventScroll: true })
  }

  function sheet(name: string, content: string) {
    course.close()
    get('#record-heading').textContent = name
    get('.record').innerHTML = content
    record.showModal()
    record.scrollTop = 0
  }

  function report() {
    const run = session.preview
    const facts = [
      [de.elapsed, clock(Math.floor(run.tick / ticksPerSecond)) + ' / ' + clock(mission.departureSeconds)],
      [de.condition, run.station + ' / ' + mission.station.initial],
      [de.waves, run.cleared + ' / ' + mission.waves.length],
      [de.delivery, de.deliveryState[run.delivery]],
      [de.money, money(run.rm) + ' · ' + points(run.commandPoints)],
    ]
    sheet(text.wall, `<h3>${de.city} · ${file.date}</h3><p>${file.context}</p>
      <h3>${file.fiction} · ${de.chapter}</h3>
      <dl>${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
      <footer><button data-room="map">${text.table}${icon('right')}</button></footer>`)
  }

  function activate(key: string) {
    const run = session.run
    switch (key) {
      case 'chapter':
      case 'radio':
        game.refresh()
        ui.briefing.showModal()
        ui.briefing.scrollTop = 0
        break
      case 'cabinet': showDossier(undefined, run.arrivalSeconds, openArchive); break
      case 'archive': openArchive(stand); break
      case 'phone':
        if (run.radio === 'pending') {
          sheet(text.phone, `<p>${text.waiting}</p><footer><button data-room="yard">${file.enter}</button></footer>`)
        } else requests()
        break
      case 'tray':
        sheet(story.letter, letter(run) + (run.status === 'holding' ? '' :
          `<footer><button data-room="report">${de.result}${icon('right')}</button></footer>`))
        break
      case 'projector':
        get('[data-object="projector"]').focus()
        course.open({pending: run.radio === 'pending', finished: run.status !== 'holding', saved: !!session.saved})
        break
      case 'wall': report(); break
      case 'table':
      case 'map': chart(true); break
      case 'back': chart(false); break
      case 'title': title(); break
      case 'yard': enter(); break
      case 'report': game.openReport(); break
      case 'retry': game.command('retry'); enter(); break
      case 'restart': game.command('restart'); break
    }
  }

  root.addEventListener('click', event => {
    const button = (event.target as Element).closest('button')
    if (!button) return
    const key = button.dataset.object ?? button.dataset.room
    if (!key) return
    if (record.open) {
      course.close()
      record.close()
    }
    activate(key)
  })

  function keydown(event: KeyboardEvent) {
    if (root.hidden || event.defaultPrevented || document.querySelector('dialog[open], :popover-open')) return
    const { key } = event
    if (key === 'Escape' || key === 'F2') {
      event.preventDefault()
      if (event.repeat) return
      if (room.hidden && key === 'Escape') chart(false)
      else enter()
    } else if (!room.hidden && /^[1-9]$/.test(key)) {
      event.preventDefault()
      if (event.repeat) return
      const button = get(`[data-object="${objects[Number(key) - 1][0]}"]`)
      button.focus()
      button.click()
    }
  }

  function show() {
    root.hidden = false
    refresh()
    chart(false)
  }
  return { show, refresh, settings: course.settings, hide: () => { course.close(); root.hidden = true }, keydown }
}
