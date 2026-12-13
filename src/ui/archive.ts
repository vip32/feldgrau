/** @file Shared station archive, from the silhouette index to the open file and back to its caller. */

import type { Scene } from '@babylonjs/core/scene'
import type { archiveScene } from '../presentation/archiveScene'
import type { Selection } from '../presentation/archiveSubject'
import { archiveIds, archiveNotes, archiveRoles, archiveText as text, type ArchiveId } from '../content/archive'
import { de } from '../content/de'
import { dossierText } from '../content/dossier'
import type { Session } from '../simulation/session'
import { archiveStamp } from './archiveStamp'
import type { Collection } from './collection'
import { icon } from './icons'
import './archive.css'

export type OpenArchive = (caller: HTMLElement, id?: ArchiveId) => void

type Surface = {
  canvas: HTMLCanvasElement
  createScene(): Scene
  requestDraw(): void
  restore(): void
}
type Turn = keyof typeof text.orbit
const commands: Record<string, Turn> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down',
  '+': 'in', '=': 'in', '-': 'out', Home: 'home',
}
const symbols = { left: 'turn', right: 'turn', up: 'right', down: 'right', out: 'minus', home: 'home', in: 'plus' } as const

function variant({ upgrade, mastered }: Selection) {
  return (upgrade ?? 'base') + (mastered ? '-mastered' : '')
}

function option(choice: Selection) {
  const { upgrade, mastered } = choice
  const name = upgrade ? de[upgrade] + (mastered ? ' · ' + de.mastery[upgrade] : '') : text.base
  return `<option value="${variant(choice)}">${name}</option>`
}

// Borrow the inert canvas only after the inspection module arrives. The index needs neither.
function turntable(stage: HTMLElement, sheet: HTMLElement, yard: Surface, back: HTMLElement) {
  const { canvas, requestDraw } = yard
  let view: ReturnType<typeof archiveScene> | undefined
  let restore: (() => void) | undefined
  let generation = 0
  let choice: Selection
  let changed = false

  // Keep the select and pressed member button in place while the model changes.
  function personnel(host: HTMLElement, { configurations, members }: typeof import('../presentation/archiveScene')) {
    const choices = configurations(choice.id)
    if (!host.firstChild) {
      host.innerHTML = (choices.length > 1 ?
        `<label>${de.upgrade}<select data-configuration>${choices.map(option).join('')}</select></label>` : '') +
        `<div role="group" aria-label="${text.figures}"></div>`
      const menu = host.querySelector('select')
      if (menu) menu.onchange = () => {
        const next = choices[menu.selectedIndex]
        const member = choice.member !== null && choice.member < members(next) ? choice.member : null
        void show({ ...next, member })
      }
    }
    const group = host.querySelector('div')!
    const count = members(choice)
    if (group.querySelectorAll('button').length !== count + 1) {
      group.innerHTML = `<button data-member="group">${text.group}</button><span>${text.figure}</span>` +
        Array.from({ length: count }, (_, i) =>
          `<button data-member="${i}" aria-label="${text.figure} ${i+1}">${i+1}</button>`).join('')
    }
    for (const button of group.querySelectorAll('button')) {
      const member = button.dataset.member === 'group' ? null : Number(button.dataset.member)
      button.setAttribute('aria-pressed', String(member === choice.member))
      button.onclick = () => { if (member !== choice.member) void show({ ...choice, member }) }
    }
  }

  function turn(command: Turn) {
    if (!view) return
    const { orbit } = view
    switch (command) {
      case 'left': orbit.yaw -= 15; break
      case 'right': orbit.yaw += 15; break
      case 'up': orbit.elevation += 5; break
      case 'down': orbit.elevation -= 5; break
      case 'in': orbit.zoom += .25; break
      case 'out': orbit.zoom -= .25; break
      case 'home': view.reset(); break
    }
    changed = true
    requestDraw()
  }

  function resize() {
    if (!view) return
    view.resize()
    requestDraw()
  }

  function mount() {
    stage.innerHTML = `
      <div class="mount">
        <div data-surface tabindex="0" role="group" aria-label="${text.turntable}" aria-description="${text.turnHelp}" title="${text.turnHelp}"></div>
      </div>
      <div class="orbit" role="group" aria-label="${text.turntable}">
        ${Object.entries(text.orbit).map(([key, label]) => `<button data-orbit="${key}" aria-label="${label}" title="${label}">${icon(symbols[key as Turn])}</button>`).join('')}
      </div>
      <span role="status">${text.loading}</span>`
    const host = stage.querySelector<HTMLElement>('.mount')!
    const surface = stage.querySelector<HTMLElement>('[data-surface]')!
    const parent = canvas.parentNode!, next = canvas.nextSibling, inert = canvas.inert
    const observer = new ResizeObserver(resize)
    restore = () => {
      observer.disconnect()
      parent.insertBefore(canvas, next)
      canvas.inert = inert
      yard.restore()
    }
    canvas.inert = true
    host.prepend(canvas)
    observer.observe(host)
    for (const button of stage.querySelectorAll<HTMLButtonElement>('[data-orbit]')) {
      button.onclick = () => turn(button.dataset.orbit as Turn)
    }
    let drag: { id: number, x: number, y: number } | null = null
    surface.onpointerdown = event => {
      if (event.button !== 0 || drag) return
      surface.setPointerCapture(event.pointerId)
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
    }
    surface.onlostpointercapture = () => { drag = null }
    surface.onpointermove = event => {
      if (!view || drag?.id !== event.pointerId) return
      view.orbit.yaw += (event.clientX - drag.x) * .5
      view.orbit.elevation += (event.clientY - drag.y) * .35
      drag.x = event.clientX
      drag.y = event.clientY
      changed = true
      requestDraw()
    }
    surface.onwheel = event => {
      if (!view || event.ctrlKey) return
      event.preventDefault()
      view.orbit.zoom -= event.deltaY * (event.deltaMode ? .06 : .002)
      changed = true
      requestDraw()
    }
    return host
  }

  function dispose() {
    generation++
    try {
      view?.dispose()
    } finally {
      view = undefined
      restore?.()
      restore = undefined
      stage.replaceChildren()
      for (const key of ['subject', 'state', 'yaw', 'elevation', 'zoom', 'variant', 'portrait']) delete stage.dataset[key]
    }
  }

  function fail() {
    dispose()
    stage.dataset.subject = choice.id
    stage.dataset.state = 'error'
    stage.innerHTML = `<div role="alert">${text.loadError}<button data-retry>${de.retry}</button></div>`
    stage.querySelector('button')!.onclick = () => {
      back.focus({ preventScroll: true })
      void show(choice)
    }
  }

  async function show(selection: Selection) {
    const token = ++generation
    choice = selection
    stage.dataset.subject = selection.id
    stage.dataset.state = 'loading'
    try {
      if (!view) stage.innerHTML = `<span role="status">${text.loading}</span>`
      const inspection = await import('../presentation/archiveScene')
      if (token !== generation) return
      if (!view) {
        const host = mount()
        const scene = yard.createScene()
        try {
          view = inspection.archiveScene(scene, host)
        } catch (error) {
          scene.dispose()
          throw error
        }
      }
      await view.show(selection)
      if (token !== generation) return
      const controls = sheet.querySelector<HTMLElement>('.personnel')
      if (controls) personnel(controls, inspection)
      changed = true
      requestDraw()
    } catch {
      if (token === generation) fail()
    }
  }

  function draw(ms: number, still: boolean) {
    if (!view) return false
    try {
      view.draw(still ? 0 : ms)
      if (!view.ready) return true
      if (changed) {
        const { yaw, elevation, zoom } = view.orbit
        Object.assign(stage.dataset, {
          state: 'ready', yaw, elevation, zoom, variant: variant(choice), portrait: choice.member ?? 'group',
        })
        changed = false
      }
      return !still && archiveRoles[choice.id].category !== 'vehicles'
    } catch {
      fail()
      return false
    }
  }

  function keydown(event: KeyboardEvent) {
    if (!view || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || event.target instanceof HTMLSelectElement) return
    if (!Object.hasOwn(commands, event.key)) return
    event.preventDefault()
    turn(commands[event.key])
  }

  return { show, draw, resize, dispose, keydown }
}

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
export function archive(collection: Collection, session: Session, suspend: (active: boolean) => void, yard: Surface) {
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
  const table = turntable(stage, sheet, yard, back)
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
    if (desk) {
      void table.show({ id, member: null, upgrade: null, mastered: false })
    } else {
      table.dispose()
      stage.innerHTML = `<div class="profile" aria-hidden="true">${archiveStamp(id)}</div>`
    }
    sheet.innerHTML = `
      <small>${file} · ${text.categories[category]}</small>
      <h2>${locked ? text.locked : name}</h2>
      <strong>${text.sides[side]}${desk ? ' · ' + role : ''}</strong>
      ${desk && category === 'personnel' ? '<div class="personnel"></div>' : ''}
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
    table.dispose()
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
  window.addEventListener('pagehide', close)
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
    if (event.key !== 'Tab') return table.keydown(event)
    const first = back.hidden ? get('[data-close]') : back
    const last = chips.at(-1)!
    if (event.target !== (event.shiftKey ? first : last)) return
    event.preventDefault()
    if (event.shiftKey) last.focus()
    else first.focus()
  }
  return { open, active: () => dialog.open, close, draw: table.draw, resize: table.resize }
}
