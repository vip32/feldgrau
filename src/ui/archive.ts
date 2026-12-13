/** @file Shared station archive, from the silhouette index to the open file and back to its caller. */

import type { Scene } from '@babylonjs/core/scene'
import { beatAt, shot } from '../presentation/archiveFilm'
import type { archiveScene } from '../presentation/archiveScene'
import { archiveSound } from '../presentation/archiveSound'
import type { Selection } from '../presentation/archiveSubject'
import {
  archiveFiles, archiveNotes, archiveRoles, archiveText as text, crewExamples, fileFor,
  type ArchiveFile, type ArchiveId,
} from '../content/archive'
import { films, filmText } from '../content/archiveFilms'
import { bunkerText } from '../content/bunker'
import { de } from '../content/de'
import { dossierText } from '../content/dossier'
import { refinement } from '../content/refinement'
import type { Session } from '../simulation/session'
import { exercise } from './archiveSketch'
import { archiveStamp } from './archiveStamp'
import type { Collection } from './collection'
import { icon } from './icons'
import { siteName } from './orders'
import './archive.css'

export type OpenArchive = (caller: HTMLElement, id?: ArchiveFile) => void

type Surface = {
  canvas: HTMLCanvasElement
  createScene(): Scene
  requestDraw(): void
  restore(): void
  preferences(): { audible: boolean, music: boolean, subtitles: boolean, reducedMotion: boolean }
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

function configurationName({ upgrade, mastered }: Selection) {
  return upgrade ? de[upgrade] + (mastered ? ' · ' + de.mastery[upgrade] : '') : text.base
}

function option(choice: Selection) {
  return `<option value="${variant(choice)}">${configurationName(choice)}</option>`
}

type Inspection = ReturnType<typeof archiveScene>

// Keep the same docket and orbit. Only the space above the plinth changes hands.
function fieldManual(dialog: HTMLElement, requestDraw: () => void) {
  const page = dialog.querySelector<HTMLElement>('.manual')!
  let playback: ReturnType<typeof exercise> | undefined

  function clear() {
    playback = undefined
    page.replaceChildren()
  }

  function dismiss() {
    clear()
    page.hidden = true
    if (dialog.dataset.view === 'manual') dialog.dataset.view = 'desk'
  }

  async function print(host: HTMLElement, view: Inspection) {
    host.innerHTML = `<span role="status">${text.printing}</span>`
    try {
      const images = await view.plates()
      try {
        // Every selection owns a new host. Retire a superseded set without painting it.
        if (!host.isConnected) return
        const drawings = Object.entries(text.plates).map(([plane, label], i) => {
          const image = images[i]
          const figure = document.createElement('figure')
          figure.innerHTML = `<figcaption>${label}</figcaption>`
          const canvas = document.createElement('canvas')
          canvas.width = image.width
          canvas.height = image.height
          canvas.getContext('2d')!.drawImage(image, 0, 0)
          canvas.dataset.plate = plane
          canvas.setAttribute('aria-label', label)
          figure.append(canvas)
          return figure
        })
        host.replaceChildren(...drawings)
      } finally {
        for (const image of images) image.close()
      }
    } catch {
      if (!host.isConnected) return
      host.innerHTML = `<div role="alert">${text.printError}<button data-reprint>${de.retry}</button></div>`
      host.querySelector('button')!.onclick = () => {
        page.querySelector<HTMLButtonElement>('[data-demo]')!.focus()
        void print(host, view)
      }
    }
  }

  function open(id: ArchiveId, view: Inspection) {
    dialog.dataset.view = 'manual'
    page.hidden = false
    page.innerHTML = `
      <div class="drawings"></div>
      <button data-demo>${text.demo}${icon('right')}</button>
      <div class="exercise" hidden></div>`
    const drawings = page.querySelector<HTMLElement>('.drawings')!
    const start = page.querySelector('button')!
    const panel = page.querySelector<HTMLElement>('.exercise')!
    const label = start.innerHTML
    start.onclick = () => {
      drawings.hidden = start.hidden = true
      panel.hidden = false
      const finish = (failed: boolean) => {
        playback = undefined
        panel.hidden = true
        panel.replaceChildren()
        drawings.hidden = start.hidden = false
        start.innerHTML = failed ? text.demoError + ' ' + de.retry : label
        start.focus()
      }
      try {
        playback = exercise(panel, id, finish)
        requestDraw()
      } catch {
        finish(true)
      }
    }
    void print(drawings, view)
  }

  return {
    open, clear, dismiss,
    get active() { return !page.hidden },
    skip() {
      if (!playback) return false
      playback.stop()
      return true
    },
    draw(ms: number, still: boolean) { return playback?.draw(ms, still) ?? false },
  }
}

function gameValues({ difficulty, site, rows }: ReturnType<typeof import('./archiveFacts').facts>) {
  const details = [text.gameValues, refinement[difficulty], site && siteName(site)].filter(Boolean)
  return `<strong>${details.join(' · ')}</strong>
    ${site ? `<div>${text.sample}</div>` : ''}
    <dl>${rows.map(({ label, value }) => `<dt>${label}</dt><dd>${value}</dd>`).join('')}</dl>`
}

// One sound device per visit. Each replay gets a new identity, even within the same file.
function projector(dialog: HTMLElement, yard: Surface, markViewed: (id: ArchiveId) => void) {
  const legend = dialog.querySelector<HTMLElement>('.legend')!
  const caption = legend.querySelector('p')!
  const counter = legend.querySelector('small')!
  const skip = legend.querySelector<HTMLButtonElement>('[data-skip]')!
  const next = legend.querySelector<HTMLButtonElement>('[data-next]')!
  const error = legend.querySelector<HTMLElement>('[data-film-error]')!
  let sound: ReturnType<typeof archiveSound> | undefined
  let film: { id: ArchiveId, still: boolean, start: number | null, ms: number } | undefined

  function soundtrack(current: NonNullable<typeof film>, ms = 0) {
    if (current.still || beatAt(ms) === null) return
    error.hidden = true
    void sound?.play(current.id, ms / 1000).catch(() => {
      if (film !== current) return
      error.hidden = false
      dialog.querySelector<HTMLDetailsElement>('[data-transcript]')!.open = true
    })
  }

  function settings() {
    const { audible, music, subtitles, reducedMotion } = yard.preferences()
    const unmuted = sound?.settings(!document.hidden && audible, music)
    if (unmuted && film && film.start !== null) soundtrack(film, performance.now() - film.start)
    caption.style.visibility = subtitles || film?.still ? '' : 'hidden'
    const replay = dialog.querySelector<HTMLButtonElement>('[data-film]')
    if (replay) replay.textContent = reducedMotion ? filmText.stills : filmText.play
  }

  function start(id: ArchiveId) {
    stop()
    const still = yard.preferences().reducedMotion
    film = { id, still, start: null, ms: 0 }
    dialog.dataset.view = 'film'
    error.hidden = true
    next.hidden = !still
    next.textContent = text.next
    settings()
    const target = still ? next : skip
    target.focus({ preventScroll: true })
    yard.requestDraw()
  }

  function stop(viewed = false) {
    if (!film) return false
    if (viewed) markViewed(film.id)
    film = undefined
    sound?.stop()
    caption.textContent = counter.textContent = ''
    error.hidden = true
    dialog.dataset.view = 'desk'
    return true
  }

  function draw(view: Inspection, elapsed: number) {
    const current = film!
    const { id, still, start } = current
    // Sample wall time from the first rendered frame. The yard's capped steps
    // would otherwise let a slow renderer fall behind the speech.
    if (!still && start !== null) current.ms = performance.now() - start
    const beat = beatAt(current.ms)
    if (beat === null) return false
    view.project(shot(id, current.ms, still))
    view.draw(still || start === null ? 0 : elapsed)
    if (!view.ready) return true
    if (start === null) {
      current.start = performance.now()
      soundtrack(current)
    }
    const line = films[id].beats[beat]
    if (caption.textContent !== line) {
      caption.textContent = line
      counter.innerHTML = `<span>${archiveRoles[fileFor(id)].name} · </span>${beat + 1}/3`
      if (still && beat === 2) next.textContent = text.desk
    }
    return true
  }

  next.onclick = () => {
    if (!film) return
    film.ms += 3000
    yard.requestDraw()
  }
  error.querySelector('button')!.onclick = () => { if (film) start(film.id) }

  return {
    start, stop, draw, settings,
    get active() { return !!film },
    get still() { return film?.still },
    enter() {
      sound = archiveSound()
      settings()
    },
    leave() {
      sound?.dispose()
      sound = undefined
    },
  }
}

// Borrow the inert canvas only after the inspection module arrives. The index needs neither.
function turntable(stage: HTMLElement, sheet: HTMLElement, yard: Surface, back: HTMLElement,
  session: Session, book: ReturnType<typeof fieldManual>, film: ReturnType<typeof projector>) {
  const { canvas, requestDraw } = yard
  let view: Inspection | undefined
  let restore: (() => void) | undefined
  let generation = 0
  let choice: Selection
  let changed = false
  let loading = false

  // Keep the select and pressed member button in place while the model changes.
  function personnel(host: HTMLElement, { configurations, members }: typeof import('../presentation/archiveScene')) {
    const choices = configurations(choice.id)
    function change(next: Selection) {
      const member = choice.member !== null && choice.member < members(next) ? choice.member : null
      void show({ ...next, member })
    }
    if (!host.firstChild) {
      host.innerHTML = (choices.length > 1 ?
        `<label>${de.upgrade}<select data-configuration></select></label>
        <label>${text.example}<select data-example>${crewExamples.map(id =>
          `<option value="${id}">${text.sites[id]}</option>`).join('')}</select></label>` : '') +
        `<div role="group" aria-label="${text.figures}"></div>`
      const example = host.querySelector<HTMLSelectElement>('[data-example]')
      if (example) {
        example.value = choice.id
        example.onchange = () => {
          const id = crewExamples[example.selectedIndex]
          const options = configurations(id)
          sheet.querySelector('[data-behavior]')!.textContent = archiveNotes[id][2]
          sheet.querySelector('[data-transcript] p')!.innerHTML = films[id].beats.join('<br>')
          change(options.find(next => variant(next) === variant(choice)) ?? options[0])
        }
      }
    }
    const menu = host.querySelector<HTMLSelectElement>('[data-configuration]')
    if (menu && menu.dataset.site !== choice.id) {
      menu.dataset.site = choice.id
      menu.innerHTML = choices.map(option).join('')
      menu.value = variant(choice)
      menu.onchange = () => change(choices[menu.selectedIndex])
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
    film.stop()
    book.dismiss()
    sheet.querySelector('[data-manual]')?.setAttribute('disabled', '')
    sheet.querySelector('[data-film]')?.setAttribute('disabled', '')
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
    sheet.querySelector<HTMLDetailsElement>('[data-transcript]')!.open = true
    stage.dataset.subject = choice.id
    stage.dataset.state = 'error'
    stage.innerHTML = `<div role="alert">${text.loadError}<button data-retry>${de.retry}</button></div>`
    stage.querySelector('button')!.onclick = () => {
      back.focus({ preventScroll: true })
      void show(choice)
    }
    stage.querySelector('button')!.focus({ preventScroll: true })
  }

  async function show(selection: Selection) {
    const token = ++generation
    book.clear()
    const manual = sheet.querySelector<HTMLButtonElement>('[data-manual]')!
    const replay = sheet.querySelector<HTMLButtonElement>('[data-film]')!
    loading = manual.disabled = replay.disabled = true
    choice = selection
    stage.dataset.subject = selection.id
    stage.dataset.state = 'loading'
    try {
      if (!view) stage.innerHTML = `<span role="status">${text.loading}</span>`
      const [inspection, { facts }] = await Promise.all([import('../presentation/archiveScene'), import('./archiveFacts')])
      if (token !== generation) return
      const controls = sheet.querySelector<HTMLElement>('.personnel')
      if (controls) personnel(controls, inspection)
      sheet.querySelector('[data-facts]')!.innerHTML = gameValues(facts(session.run, choice))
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
      loading = manual.disabled = replay.disabled = false
      if (book.active) book.open(choice.id, view)
      changed = true
      requestDraw()
    } catch {
      if (token === generation) fail()
    }
  }

  function finish(viewed: boolean) {
    if (!film.stop(viewed)) return false
    try {
      if (!loading) view?.project(null)
      changed = true
      const replay = sheet.querySelector<HTMLButtonElement>('[data-film]')!
      const target = replay.disabled ? back : replay
      target.focus({ preventScroll: true })
    } catch { fail() }
    return true
  }

  function draw(ms: number, still: boolean) {
    if (!view || loading) return false
    const playing = book.draw(ms, still)
    try {
      if (film.active) {
        if (!film.draw(view, ms)) {
          finish(true)
          return true
        }
        if (view.ready) stage.dataset.state = 'ready'
        return !view.ready || !film.still
      }
      view.draw(still || book.active ? 0 : ms)
      if (!view.ready) return true
      if (changed) {
        const { yaw, elevation, zoom } = view.orbit
        Object.assign(stage.dataset, {
          state: 'ready', yaw, elevation, zoom, variant: variant(choice), portrait: choice.member ?? 'group',
        })
        changed = false
      }
      return playing || !book.active && !still && archiveRoles[fileFor(choice.id)].category !== 'vehicles'
    } catch {
      fail()
      return false
    }
  }

  function keydown(event: KeyboardEvent) {
    if (!view || book.active || film.active || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented || event.target instanceof HTMLSelectElement) return
    if (!Object.hasOwn(commands, event.key)) return
    event.preventDefault()
    turn(commands[event.key])
  }

  function manual() {
    if (view) book.open(choice.id, view)
  }

  return { show, manual, draw, resize, dispose, keydown, finish, get subject() { return choice.id } }
}

function number(id: ArchiveFile) {
  return String(archiveFiles.indexOf(id) + 1).padStart(2, '0')
}

function indexStrip() {
  return Object.entries(text.sides).map(([side, name]) => {
    const files = archiveFiles.filter(id => archiveRoles[id].side === side)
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
      <section class="manual" aria-label="${text.manual}" hidden></section>
      <article class="sheet" aria-live="polite"></article>
      <div class="legend">
        <small></small>
        <p aria-live="polite"></p>
        <div>
          <button data-next hidden>${text.next}</button>
          <button data-skip>${text.skip}</button>
        </div>
        <div data-film-error role="alert" hidden>
          ${filmText.unavailable}
          <button data-film-retry>${de.retry}</button>
        </div>
      </div>
    </div>
    <p role="status" hidden>${text.temporary}</p>
    <nav class="roster" aria-label="${text.title}">${indexStrip()}</nav>`
  document.body.append(dialog)

  const get = (selector: string) => dialog.querySelector<HTMLElement>(selector)!
  const stage = get('.stage')
  const sheet = get('.sheet')
  const roster = get('.roster')
  const back = get('[data-index]')
  const book = fieldManual(dialog, yard.requestDraw)
  const warning = get('[role="status"]')
  const film = projector(dialog, yard, id => {
    collection.markViewed(fileFor(id))
    warning.hidden = collection.persistent
  })
  const table = turntable(stage, sheet, yard, back, session, book, film)
  const chips = [...dialog.querySelectorAll<HTMLButtonElement>('[data-file]')]
  let selected: ArchiveFile
  let restore: (() => void) | null = null

  function updateTabs() {
    warning.hidden = collection.persistent
    const { discovered, read } = collection
    for (const chip of chips) {
      const id = chip.dataset.file as ArchiveFile
      const { side, category, name } = archiveRoles[id]
      const locked = !discovered.includes(id)
      const unread = !locked && !read.includes(id)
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

  function show(id: ArchiveFile, inspect: boolean) {
    film.stop()
    selected = id
    const desk = inspect && collection.open(id)
    const locked = !collection.discovered.includes(id)
    const { name, side, category } = archiveRoles[id]
    const subject = collection.subject(id)
    const [role, cue, behavior] = archiveNotes[subject]
    const file = text.file + ' ' + number(id)
    const { reducedMotion } = yard.preferences()
    dialog.dataset.view = desk ? 'desk' : 'index'
    back.hidden = !desk
    if (desk) updateTabs()
    for (const chip of chips) chip.setAttribute('aria-pressed', String(chip.dataset.file === id))
    sheet.innerHTML = `
      <small>${file} · ${text.categories[category]}</small>
      <h2>${locked ? text.locked : name}</h2>
      <strong>${text.sides[side]}${desk ? ' · ' + role : ''}</strong>
      ${desk ? `<div class="file-actions">
        <button data-manual disabled>${text.manual}${icon('right')}</button>
        <button data-film disabled>${reducedMotion ? filmText.stills : filmText.play}</button>
        <button data-desk>${icon('left')}${text.desk}</button>
        <button data-values>${text.gameValues} ↓</button>
      </div>` : ''}
      ${desk && category === 'personnel' ? '<div class="personnel"></div>' : ''}
      ${locked ? `<p>${text.empty}</p>` : desk ? `<p>${cue}</p><p><strong>${text.behavior}</strong> · <span data-behavior>${behavior}</span></p>
        <div data-facts tabindex="-1"></div>
        <details data-transcript ${reducedMotion ? 'open' : ''}>
          <summary>${filmText.transcript}</summary>
          <p>${films[subject].beats.join('<br>')}</p>
        </details>` :
        `<p class="stamp">${collection.read.includes(id) ? text.seen : text.unread}</p>
          <button data-open-file>${text.open}${icon('right')}</button>`}`
    book.dismiss()
    if (desk) {
      void table.show({ id: subject, member: null, upgrade: null, mastered: false })
    } else {
      table.dispose()
      stage.innerHTML = `<div class="profile" aria-hidden="true">${archiveStamp(id)}</div>`
    }
    sheet.scrollTop = 0
  }

  function revealSelection() {
    const chip = get('[data-file][aria-pressed="true"]')
    chip.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    return chip
  }

  function index(id: ArchiveFile) {
    show(id, false)
    revealSelection().focus({ preventScroll: true })
  }

  function inspect(id: ArchiveFile) {
    if (!collection.discovered.includes(id)) return index(id)
    show(id, true)
    revealSelection()
    if (!collection.viewed.includes(id) && !yard.preferences().reducedMotion && !document.hidden) film.start(table.subject)
    else back.focus({ preventScroll: true })
  }

  // The dossier rebuilds its buttons each time. Keep both callers' shortcuts
  // focusable and explain the radio lock in their persistent footers.
  for (const caller of document.querySelectorAll<HTMLDialogElement>('#dossier, #briefing')) {
    caller.addEventListener('beforetoggle', event => {
      if (event.newState !== 'open') return
      const links = caller.querySelectorAll<HTMLButtonElement>('[data-archive]')
      if (!links.length) return
      const pending = session.run.radio === 'pending'
      caller.querySelector('.archive-wait')?.remove()
      if (pending) {
        const notice = document.createElement('small')
        notice.className = 'archive-wait'
        notice.id = caller.id + '-archive-wait'
        notice.textContent = bunkerText.waiting
        caller.querySelector('footer')!.prepend(notice)
      }
      for (const link of links) {
        link.ariaDisabled = pending ? 'true' : null
        if (pending) link.setAttribute('aria-describedby', caller.id + '-archive-wait')
        else link.removeAttribute('aria-describedby')
      }
    })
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
    film.enter()
    if (id) inspect(id)
    else index(collection.highlight() ?? archiveFiles[0])
  }

  function close() {
    if (!restore) return
    table.dispose()
    sheet.replaceChildren()
    film.leave()
    dialog.close()
    restore()
    restore = null
    suspend(false)
  }

  function finish(viewed: boolean) {
    if (!table.finish(viewed)) return false
    yard.requestDraw()
    return true
  }

  function settings() {
    if (!dialog.open) return
    if (document.hidden || film.active && film.still !== yard.preferences().reducedMotion) finish(false)
    film.settings()
  }

  dialog.oncancel = event => {
    event.preventDefault()
    if (!finish(true) && !book.skip()) close()
  }
  dialog.onclose = () => { if (!dialog.open) close() }
  window.addEventListener('pagehide', close)
  get('[data-close]').onclick = close
  get('[data-skip]').onclick = () => finish(true)
  back.onclick = () => index(selected)
  sheet.onclick = event => {
    const button = (event.target as Element).closest('button')
    if (button?.matches('[data-open-file]')) inspect(selected)
    if (button?.matches('[data-values]')) {
      get('[data-facts]').focus()
      get('[data-facts]').scrollIntoView({ block: 'end' })
    }
    if (button?.matches('[data-film]')) film.start(table.subject)
    if (button?.matches('[data-manual]')) {
      table.manual()
      get('[data-demo]').focus()
    }
    if (button?.matches('[data-desk]')) {
      book.dismiss()
      get('[data-manual]').focus()
      yard.requestDraw()
    }
  }
  // Only selection and keyboard focus should move the strip under a stationary pointer.
  window.addEventListener('resize', () => { if (dialog.open) revealSelection() })
  roster.onwheel = event => {
    if (event.ctrlKey || event.deltaX || roster.scrollWidth <= roster.clientWidth) return
    event.preventDefault()
    roster.scrollLeft += event.deltaY * (event.deltaMode ? 30 : 1)
  }
  for (const [i, chip] of chips.entries()) {
    const id = chip.dataset.file as ArchiveFile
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
  return { open, active: () => dialog.open, close, draw: table.draw, resize: table.resize, settings }
}
