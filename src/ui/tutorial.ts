/** @file Navigate the projector sheet without borrowing a session or submitting game commands. */

import { films, lessonIds, type LessonId } from '../content/tutorialFilms'
import { choose } from '../content/tutorialPractice'
import { tutorialText as text } from '../content/tutorialText'
import { bunkerText } from '../content/bunker'
import { openingText } from '../content/opening'
import { de } from '../content/de'
import { icon } from './icons'
import { money, points } from './mission'
import { lessons } from './tutorialLessons'
import { reel, type TutorialPrefs } from './tutorialReel'
import './tutorial.css'
import './tutorialMap.css'

export type { TutorialPrefs }
type Access = { pending: boolean, finished: boolean, saved: boolean }

const symbols = ['routes','build','upgrade','wave','coins','command','settings','flight','home','request'] as const
const number = (id: LessonId) => String(lessonIds.indexOf(id) + 1).padStart(2, '0')

function chapters(ids: readonly LessonId[], pending: boolean) {
  return ids.map(id =>
    `<button data-lesson="${id}" ${pending ? 'disabled' : ''}>
      <b>${number(id)}</b>${icon(symbols[lessonIds.indexOf(id)])}<span>${films[id].title}</span>${icon('right')}
    </button>`).join('')
}

/** Attach one controller to the existing native record. Each visit owns its own film and practice state. */
export function tutorial(dialog: HTMLDialogElement, prefs: TutorialPrefs) {
  const title = dialog.querySelector<HTMLElement>('#record-heading')!
  const record = dialog.querySelector<HTMLElement>('.record')!
  const host = document.createElement('section')
  host.id = 'tutorial'
  const find = (selector: string) => host.querySelector<HTMLElement>(selector)!
  let access: Access
  let id: LessonId = lessonIds[0]
  let quick = false
  let at = 'start'
  let film: ReturnType<typeof reel> | undefined
  let scroll = 0

  function stop() {
    film?.stop()
    film = undefined
  }

  function close() {
    if (!host.isConnected) return
    stop()
    host.remove()
    host.replaceChildren()
    dialog.removeAttribute('data-course')
    scroll = 0
  }

  function view(name: string) {
    stop()
    host.dataset.view = name
    for (const key of ['current','step','points','rm','result']) delete host.dataset[key]
    title.textContent = text.manual
  }

  function index(back = false) {
    view('index')
    host.innerHTML = `<div class="course-catalog">
      <div class="course-pages">
        <section>
          <div class="course-label">01–04 · ${text.fundamentals}</div>
          <button data-quick ${access.pending ? 'disabled' : ''}>
            ${icon('resume')}<span>${text.quick}<small>${text.time}</small></span>${icon('right')}
          </button>
          ${chapters(lessonIds.slice(0,4),access.pending)}
        </section>
        <section><div class="course-label">05–10 · ${text.extra}</div>
          ${chapters(lessonIds.slice(4),access.pending)}
        </section>
      </div>
      <p class="course-note">${access.pending ? bunkerText.waiting : text.free}</p>
    </div>
    <div class="course-replay"><strong>${icon('film')}${bunkerText.replay}</strong>
      <button data-room="title">${openingText.titleScreen}</button>
      ${access.saved ? `<button data-room="retry">${de.load}</button>` : ''}
      <button data-room="restart">${de.restart}</button>
    </div>`
    find('.course-catalog').scrollTop = scroll
    const focus = access.pending ? '[data-room="title"]' : back && !quick ? `[data-lesson="${id}"]` : '[data-quick]'
    find(focus).focus({preventScroll:true})
    find(focus).scrollIntoView({block:'nearest'})
  }

  function watch(replay = false) {
    if (!replay) at = 'start'
    view('film')
    const {board,drill} = lessons[id]
    const sequence = quick ? `${text.quick} · ${number(id)} / 04` : `${text.single} · ${number(id)}`
    title.textContent = films[id].title
    host.dataset.current = id
    host.innerHTML = `<div class="course-nav">
        <button data-index>${icon('left')}${text.contents}</button>
        <span>${sequence}</span>
        ${quick ? `<button data-skip-lesson>${text.skip}${icon('right')}</button>` : ''}
      </div>
      <div class="course-stage">
        <div class="tutorial-map" role="group" aria-label="${text.initial} · ${drill.description}">
          ${board.svg}
          <div class="lesson-leader" aria-hidden="true">${number(id)}</div>
          <div class="map-pins"></div>
        </div>
      </div>
      <div class="lesson-strip"></div>`
    film = reel(host, id, prefs, () => practice(at))
  }

  function practice(step: string) {
    stop()
    const {board,drill} = lessons[id]
    const state = drill.steps[step]
    const map = find('.tutorial-map')
    at = step
    host.dataset.view = 'practice'
    host.dataset.step = map.dataset.step = at
    map.style.setProperty('--progress', '1')
    const controls: string[] = []
    const pins: string[] = []
    for (const action of Object.keys(state.next)) {
      const {label,key,icon: symbol,pin} = drill.actions[action]
      const position = board.pins[action]
      const shortcut = key ? `<kbd>${key}</kbd>` : ''
      const button = `data-practice="${action}" aria-label="${label}" title="${label}" ${key ? `aria-keyshortcuts="${key}"` : ''}`
      if (position) {
        // The badge and the pictured unit activate one native control.
        const target = board.targets[action]
        if (target) pins.push(`<label for="course-${action}" aria-hidden="true" style="left:${target[0]}%;top:${target[1]}%"></label>`)
        pins.push(`<button id="course-${action}" ${button} style="left:${position[0]}%;top:${position[1]}%">${pin ?? label}</button>`)
      } else {
        controls.push(`<button ${button} class="course-primary">${symbol ? icon(symbol) : ''}${label}${shortcut}</button>`)
      }
    }
    find('.map-pins').innerHTML = pins.join('')
    if (state.result) controls.push(`<button data-retry>${icon('turn')}${state.result === 'retry' ? text.retry : text.repeat}</button>`)
    if (state.result === 'success') controls.push(`<button class="course-primary" data-next>${quick ? text.next : text.contents}${icon('right')}</button>`)
    for (const key of ['rm','points','result'] as const) {
      if (state[key] === undefined) delete host.dataset[key]
      else host.dataset[key] = String(state[key])
    }
    const recognition = id === 'objective' || id === 'threats'
    const status = state.result === 'success' ? text.success : state.result ? text.review : recognition ? text.recognition : text.exercise
    const strip = find('.lesson-strip')
    if (!find('[data-prompt]')) {
      strip.innerHTML = `<div class="practice-copy"><div class="practice-status"></div>
        <p role="status" data-prompt></p></div><div class="practice-buttons"></div>`
    }
    find('.practice-status').innerHTML = `${status}
      ${state.rm != null ? `<b>${icon('coins')}${money(state.rm)}</b>` : ''}
      ${state.points != null ? `<b>${icon('command')}${points(state.points)}</b>` : ''}`
    find('.practice-buttons').innerHTML = `${controls.join('')}
      <button data-film-replay aria-label="${text.replay}" title="${text.replay}">${icon('film')}</button>`
    find('[data-prompt]').textContent = state.prompt
    const focus = find('[data-next]') ?? find('[data-retry]') ?? find('[data-practice="launch"]')
      ?? find('.practice-buttons [data-practice]') ?? find('[data-practice]')
    focus.focus({preventScroll:true})
  }

  function next() {
    if (!quick) return index(true)
    const position = lessonIds.indexOf(id)
    if (position < 3) {
      id = lessonIds[position + 1]
      return watch()
    }
    if (access.finished) return index(true)
    view('finish')
    host.innerHTML = `<div class="course-end">${icon('command')}<h3>${text.finished}</h3>
      <p>${text.takeaway}</p><div>
      <button data-index>${text.more}</button>
      <button data-exit>${text.exit}</button>
      <button class="course-primary" data-enter-mission data-room="yard">${text.enter}${icon('right')}</button>
      </div></div>`
    find('[data-index]').focus()
  }

  function decide(action: string) {
    const target = choose(lessons[id].drill, at, action)
    if (target !== at) practice(target)
    else find('[data-practice="launch"]')?.focus({preventScroll:true})
  }

  host.addEventListener('click', event => {
    const button = (event.target as Element).closest('button')
    if (!button || button.disabled) return
    const key = button.dataset
    if (key.lesson || 'quick' in key) {
      scroll = find('.course-catalog').scrollTop
      quick = 'quick' in key
      id = quick ? lessonIds[0] : key.lesson as LessonId
      watch()
    } else if ('index' in key) index(true)
    else if ('exit' in key) dialog.close()
    else if ('filmReplay' in key) watch(true)
    else if ('skipFilm' in key) practice(at)
    else if ('retry' in key) practice('start')
    else if ('next' in key || 'skipLesson' in key) next()
    else if (key.practice) decide(key.practice)
  })

  dialog.addEventListener('keydown', event => {
    if (!host.isConnected || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.key === 'Tab') return
    if (event.repeat) return event.preventDefault()
    const key = event.key.toUpperCase()
    // Repeated native cancel events can become non-cancelable in a long-lived dialog.
    if (key === 'ESCAPE' && host.dataset.view !== 'index') {
      event.preventDefault()
      index(true)
    } else if (key === 'U' || key === 'M' && event.shiftKey) {
      event.preventDefault()
      prefs.toggle(key === 'U' ? 'captions' : 'audio')
    } else if (host.dataset.view === 'practice') {
      const {drill} = lessons[id]
      if (id === 'strike' && /^ARROW(LEFT|UP|DOWN|RIGHT)$/.test(key) && find('[data-practice="launch"]')) {
        event.preventDefault()
        return decide(at === 'aimCluster' ? 'projectedSingle' : 'projectedCluster')
      }
      const action = Object.keys(drill.steps[at].next).find(name => drill.actions[name].key === key)
      if (action) {
        event.preventDefault()
        decide(action)
      }
    }
  })
  dialog.addEventListener('cancel', event => {
    if (!host.isConnected || host.dataset.view === 'index') return
    event.preventDefault()
    index(true)
  })
  dialog.addEventListener('submit', close)
  dialog.addEventListener('close', () => { if (!dialog.open) close() })
  return {
    open(options: Access) {
      access = options
      dialog.dataset.course = ''
      record.replaceChildren(host)
      index()
      dialog.showModal()
      find(access.pending ? '[data-room="title"]' : '[data-quick]').focus()
    },
    settings: (failed = false) => film?.settings(failed),
    close,
  }
}
