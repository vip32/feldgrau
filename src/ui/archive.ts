/** @file Shared station archive, from the silhouette index to the open file and back to its caller. */

import { archiveIds, archiveNotes, archiveRoles, archiveText as text, type ArchiveId } from '../content/archive'
import { de } from '../content/de'
import { dossierText } from '../content/dossier'
import type { Session } from '../simulation/session'
import { archiveStamp } from './archiveStamp'
import type { Collection } from './collection'
import { icon } from './icons'
import './archive.css'

export type OpenArchive = (caller: HTMLElement, id?: ArchiveId) => void

function number(id: ArchiveId) {
  return String(archiveIds.indexOf(id) + 1).padStart(2, '0')
}

function indexStrip() {
  return Object.entries(text.sides).map(([side, name]) => {
    const files = archiveIds.filter(id => archiveRoles[id].side === side)
    return `<section style="--count:${files.length}" aria-label="${name}">
      <h3><span>${name}</span></h3>
      ${Object.entries(text.categories).map(([category, label]) => {
        const group = files.filter(id => archiveRoles[id].category === category)
        return `<div role="group" aria-label="${label}" style="--count:${group.length}">
          <small><span>${label}</span></small>
          ${group.map(id => `<button data-file="${id}">${archiveStamp(id)}<span></span></button>`).join('')}
        </div>`
      }).join('')}
    </section>`
  }).join('')
}

/**
 * Mount one native dialog for all callers. Suspend the yard for the whole visit.
 * Direct shortcuts inspect discovered files only. A pending radio call takes priority.
 */
export function archive(collection: Collection, session: Session, suspend: (active: boolean) => void) {
  const dialog = document.createElement('dialog')
  dialog.id = 'archive'
  dialog.setAttribute('aria-labelledby', 'archive-title')
  dialog.innerHTML = `
    <header>
      <h2 id="archive-title">${icon('folder')}${text.title}</h2>
      <small>${de.city} · ${dossierText.date}</small>
      <button data-index hidden>${icon('left')}${text.index}</button>
      <button data-close aria-label="${text.close}">${icon('close')}</button>
    </header>
    <div class="spread">
      <div class="stage"></div>
      <article class="sheet" aria-live="polite"></article>
    </div>
    <p role="status" hidden>${text.temporary}</p>
    <nav class="roster" aria-label="${text.title}">${indexStrip()}</nav>`
  document.body.append(dialog)

  const get = (selector: string) => dialog.querySelector<HTMLElement>(selector)!
  const stage = get('.stage')
  const sheet = get('.sheet')
  const roster = get('.roster')
  const back = get('[data-index]')
  const warning = get('[role="status"]')
  const chips = [...dialog.querySelectorAll<HTMLButtonElement>('[data-file]')]
  let selected: ArchiveId
  let restore: (() => void) | null = null

  function updateTabs() {
    warning.hidden = collection.persistent
    for (const chip of chips) {
      const id = chip.dataset.file as ArchiveId
      const { side, category, name } = archiveRoles[id]
      const locked = !collection.discovered.includes(id)
      const unread = !locked && !collection.read.includes(id)
      const file = text.file + ' ' + number(id)
      const label = [text.sides[side], text.categories[category], file]
      if (!locked) label.push(name)
      if (unread) label.push(text.unread)
      chip.toggleAttribute('data-locked', locked)
      chip.toggleAttribute('data-unread', unread)
      chip.setAttribute('aria-label', label.join(' · '))
      chip.querySelector('span')!.textContent = locked ? file : name
      if (unread && !chip.querySelector('i')) chip.insertAdjacentHTML('beforeend', `<i>${text.fresh}</i>`)
      if (!unread) chip.querySelector('i')?.remove()
    }
  }

  function show(id: ArchiveId, inspect: boolean) {
    selected = id
    const desk = inspect && collection.open(id)
    const locked = !collection.discovered.includes(id)
    const { name, side, category } = archiveRoles[id]
    const [role, cue, behavior] = archiveNotes[id]
    const file = text.file + ' ' + number(id)
    dialog.dataset.view = desk ? 'desk' : 'index'
    back.hidden = !desk
    if (desk) updateTabs()
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.file === id))
    stage.innerHTML = `<div class="profile" aria-hidden="true">${archiveStamp(id)}</div>`
    sheet.innerHTML = `
      <small>${file} · ${text.categories[category]}</small>
      <h2>${locked ? text.locked : name}</h2>
      <strong>${text.sides[side]}${desk ? ' · ' + role : ''}</strong>
      ${locked ? `<p>${text.empty}</p>` : desk ? `<p>${cue}</p><strong>${text.behavior}</strong><p>${behavior}</p>` :
        `<p class="stamp">${collection.read.includes(id) ? text.seen : text.unread}</p>
          <button data-open-file>${text.open}${icon('right')}</button>`}`
    sheet.scrollTop = 0
  }

  function revealSelection() {
    const chip = get('[data-file][aria-pressed="true"]')
    chip.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    return chip
  }

  function index(id: ArchiveId) {
    show(id, false)
    revealSelection().focus({ preventScroll: true })
  }

  function inspect(id: ArchiveId) {
    if (!collection.discovered.includes(id)) return index(id)
    show(id, true)
    revealSelection()
    back.focus({ preventScroll: true })
  }

  const open: OpenArchive = (caller, id) => {
    if (dialog.open || session.run.radio === 'pending') return
    const parent = caller.closest('dialog')
    const scroll = parent?.scrollTop ?? 0
    restore = () => {
      caller.focus({ preventScroll: true })
      if (parent) parent.scrollTop = scroll
    }
    suspend(true)
    updateTabs()
    dialog.showModal()
    if (id) inspect(id)
    else index(collection.highlight() ?? archiveIds[0])
  }

  function close() {
    if (!restore) return
    dialog.close()
    restore()
    restore = null
    suspend(false)
  }

  dialog.oncancel = event => {
    event.preventDefault()
    close()
  }
  dialog.onclose = () => { if (!dialog.open) close() }
  get('[data-close]').onclick = close
  back.onclick = () => index(selected)
  sheet.onclick = event => {
    if ((event.target as Element).closest('[data-open-file]')) inspect(selected)
  }
  // Only selection and keyboard focus should move the strip under a stationary pointer.
  window.addEventListener('resize', () => { if (dialog.open) revealSelection() })
  roster.onwheel = event => {
    if (event.ctrlKey || event.deltaX || roster.scrollWidth <= roster.clientWidth) return
    event.preventDefault()
    roster.scrollLeft += event.deltaY * (event.deltaMode ? 30 : 1)
  }
  for (const [i, chip] of chips.entries()) {
    const id = chip.dataset.file as ArchiveId
    function highlight() {
      if (dialog.dataset.view === 'index' && selected !== id) show(id, false)
    }
    chip.onfocus = highlight
    chip.onpointermove = highlight
    chip.onclick = () => inspect(id)
    chip.onkeydown = event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      chips[(i + (event.key === 'ArrowLeft' ? -1 : 1) + chips.length) % chips.length].focus()
    }
  }
  dialog.onkeydown = event => {
    if (event.key !== 'Tab') return
    const first = back.hidden ? get('[data-close]') : back
    const last = chips.at(-1)!
    if (event.target !== (event.shiftKey ? first : last)) return
    event.preventDefault()
    if (event.shiftKey) last.focus()
    else first.focus()
  }
  return { open, active: () => dialog.open, close }
}
