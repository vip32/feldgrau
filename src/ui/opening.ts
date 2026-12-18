/** @file Presents the train title and a skippable arrival in an isolated, empty yard. */

import { de } from '../content/de'
import { dossierText } from '../content/dossier'
import { openingText as text } from '../content/opening'
import { engineSources } from '../presentation/flight'
import { openingDuration, openingShot } from '../presentation/openingShot'
import { openingSound } from '../presentation/openingSound'
import type { makeYard } from '../presentation/scene'
import { voice } from '../presentation/voice'
import { createRun } from '../simulation/run'
import { icon } from './icons'
import { clock } from './mission'
import title from './title.webp'
import './opening.css'

type Menu = {
  elapsed?: number
  settings: HTMLDialogElement
  audible: () => boolean
  subtitles: () => boolean
  toggle: (key: 'audio' | 'captions') => void
}

function layer(canvas: HTMLCanvasElement, menu: Menu, stage: 'title' | 'film', content: string) {
  const root = document.createElement('section')
  root.id = 'opening'
  root.dataset.stage = stage
  root.setAttribute('aria-label', de.title)
  root.innerHTML = content + `
    <div class="film-options">
      ${stage === 'title' ? `<button data-entry="settings" aria-haspopup="dialog" aria-controls="settings"
        aria-label="${de.settings}" title="${de.settings} (,)">${icon('settings')}</button>` : ''}
      <button data-entry="sound" aria-label="${text.sound}" title="${text.sound} (${de.soundKey})"></button>
      <button data-entry="captions" aria-label="${de.captions}" title="${de.captions} (U)">${icon('captions')}</button>
    </div>`
  canvas.parentElement!.append(root)
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const audio = get('[data-entry="sound"]')
  const captions = get('[data-entry="captions"]')
  const listeners = new AbortController()

  function preferences() {
    const enabled = menu.audible()
    audio.setAttribute('aria-pressed', String(enabled))
    audio.innerHTML = icon(enabled ? 'audio' : 'silent')
    captions.setAttribute('aria-pressed', String(menu.subtitles()))
    if (stage === 'film') get('.film-caption').hidden = !menu.subtitles()
  }

  audio.onclick = () => { menu.toggle('audio'); preferences() }
  captions.onclick = () => { menu.toggle('captions'); preferences() }
  // Artwork clicks can move focus to the body while this screen still owns the shortcuts.
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey || menu.settings.open) return
    const key = event.key.toLowerCase()
    const control = key === 'm' && event.shiftKey ? audio : key === 'u' ? captions :
      key === 'escape' && stage === 'film' ? get('[data-entry="skip"]') :
      key === ',' && stage === 'title' ? get('[data-entry="settings"]') : null
    if (control) {
      event.preventDefault()
      if (!event.repeat) control.click()
    }
  }, { signal: listeners.signal })
  preferences()
  function close() {
    listeners.abort()
    root.remove()
  }
  return { get, audio, preferences, close, signal: listeners.signal }
}

/**
 * Show Continue when elapsed mission seconds are supplied, including zero.
 * Resolve with the chosen route without reading or changing the save slot.
 */
export function titleScreen(canvas: HTMLCanvasElement, menu: Menu): Promise<'bunker' | 'continue'> {
  const { get, preferences, close, signal } = layer(canvas, menu, 'title', `
    <img class="title-print" src="${title}" alt="${text.title}">
    <nav>
      ${menu.elapsed === undefined ? '' : `<button data-entry="continue">${icon('resume')}${text.continue}<time>${clock(menu.elapsed)}</time></button>`}
      <button data-entry="bunker">${icon('map')}${text.bunker}</button>
    </nav>`)
  get('[data-entry="settings"]').onclick = () => menu.settings.showModal()
  menu.settings.addEventListener('close', preferences, { signal })
  return new Promise(resolve => {
    function enter(destination: 'bunker' | 'continue') {
      close()
      resolve(destination)
    }
    get('[data-entry="bunker"]').onclick = () => enter('bunker')
    if (menu.elapsed !== undefined) get('[data-entry="continue"]').onclick = () => enter('continue')
    const primary = get('nav button')
    primary.classList.add('primary')
    primary.focus({ preventScroll: true })
    // A fragment targeting the inert canvas can clear focus after startup.
    // Restore it once, without interrupting someone already using the menu.
    if (document.readyState !== 'complete') window.addEventListener('load', () => {
      if (document.activeElement === document.body) primary.focus({ preventScroll: true })
    }, { once: true, signal })
  })
}

/**
 * Play the arrival against a fresh run and release its audio and frame callbacks
 * before resolving. Reduced motion skips immediately. Only natural completion
 * on a fresh deployment should suppress the regular yard flyover.
 */
export function arrivalFilm(canvas: HTMLCanvasElement, yard: Awaited<ReturnType<typeof makeYard>>,
  menu: Menu): Promise<'completed' | 'skipped'> {
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (motion.matches) return Promise.resolve('skipped')

  const { get, audio, preferences, close, signal } = layer(canvas, menu, 'film', `
    <div class="film-heading"><small>${dossierText.chapter} · ${dossierText.date}</small>
      <h1>${de.city}</h1></div>
    <nav><button data-entry="skip"><span>${text.skip}</span><kbd>Esc</kbd></button></nav>
    <p class="film-error" role="status" hidden>${de.noAudio}</p>
    <div class="film-caption" aria-live="polite"><small>${text.source}</small><p>${text.first}</p></div>
    <div class="film-progress"></div>`)
  const skip = get('[data-entry="skip"]')
  const line = get('.film-caption p')
  const progress = get('.film-progress')
  const run = createRun()
  const sound = openingSound()
  const speech = voice()
  let frame = 0
  let elapsed = 0
  let previous: number | null = null

  return new Promise(resolve => {
    function finish(result: 'completed' | 'skipped') {
      cancelAnimationFrame(frame)
      sound.dispose()
      speech.stop()
      close()
      resolve(result)
    }

    function draw(time: number) {
      const delta = previous === null ? 0 : time - previous
      if (previous === null || delta >= 32) {
        previous = time
        // A slow first WebGL frame must not consume the crossing or a whole
        // caption. Restart the wheel track at the same film time after a stall.
        const step = Math.min(delta, 500)
        if (step < delta) sound.silence()
        elapsed += step / 1000
        if (elapsed >= openingDuration) return finish('completed')
        const shot = openingShot(elapsed)
        const { view, planes } = shot
        const size = { width: canvas.clientWidth, height: canvas.clientHeight }
        yard.render(view, size, elapsed, .78, planes, run, shot)
        if (menu.audible()) sound.update(elapsed, engineSources(planes, view))
        const cue = elapsed < 4 ? text.first : text.last
        if (line.textContent !== cue || step < delta || delta === 0) {
          line.textContent = cue
          if (menu.audible()) speech.play(elapsed < 4 ? 'first' : 'last', elapsed % 4)
        }
        progress.style.transform = 'scaleX(' + elapsed / openingDuration + ')'
      }
      frame = requestAnimationFrame(draw)
    }

    async function enableSound() {
      if (!await sound.enable() && !signal.aborted && menu.audible()) {
        menu.toggle('audio')
        preferences()
        speech.mute(true)
        get('.film-error').hidden = false
      }
    }

    function resize() {
      yard.resize({ width: canvas.clientWidth, height: canvas.clientHeight })
    }

    function visibility() {
      cancelAnimationFrame(frame)
      previous = null
      if (document.hidden) { sound.silence(); speech.stop() }
      else frame = requestAnimationFrame(draw)
    }

    skip.onclick = () => finish('skipped')
    audio.addEventListener('click', () => {
      get('.film-error').hidden = true
      speech.mute(!menu.audible())
      if (!menu.audible()) sound.silence()
      else {
        void enableSound()
        speech.play(elapsed < 4 ? 'first' : 'last', elapsed % 4)
      }
    })
    window.addEventListener('resize', resize, { signal })
    motion.addEventListener('change', () => finish('skipped'), { signal })
    document.addEventListener('visibilitychange', visibility, { signal })
    speech.mute(!menu.audible())
    if (menu.audible()) void enableSound()
    skip.focus({ preventScroll: true })
    resize()
    visibility()
  })
}
