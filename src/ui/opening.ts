/** @file Runs the title screen and the optional train film with an isolated, empty yard. */

import { de } from '../content/de'
import { dossierText } from '../content/dossier'
import { openingText as text } from '../content/opening'
import { engineSources } from '../presentation/flight'
import { openingDuration, openingShot } from '../presentation/openingShot'
import { voice } from '../presentation/voice'
import { openingSound } from '../presentation/openingSound'
import type { makeYard } from '../presentation/scene'
import { createRun } from '../simulation/run'
import { clock } from './mission'
import { showDossier } from './dossier'
import { icon } from './icons'
import title from './title.webp'
import './opening.css'

type Menu = {
  elapsed?: number
  arrival: number
  settings: HTMLElement
  order: HTMLDialogElement
  audible: () => boolean
  subtitles: () => boolean
  toggle: (key: 'audio' | 'captions') => void
  restart: () => void
}

/**
 * Present the opening over an initialized canvas. Resolve with the destination
 * and whether the full shot played. Elapsed and arrival times are mission seconds.
 * Returning to the title never changes a checkpoint or spends mission time.
 */
export function opening(canvas: HTMLCanvasElement, yard: Awaited<ReturnType<typeof makeYard>>, menu: Menu) {
  const run = createRun()
  const resume = menu.elapsed !== undefined
  const root = document.createElement('section')
  root.id = 'opening'
  root.dataset.stage = 'title'
  root.tabIndex = -1
  root.setAttribute('aria-label', de.title)
  root.innerHTML = `
    <img class="title-print" src="${title}" alt="${text.title}">
    <div class="film-heading"><small>${dossierText.chapter} · ${dossierText.date}</small>
      <h1>${de.city}</h1></div>
    <nav>
      ${resume ? `<button data-entry="continue">${icon('resume')}${text.continue}<time>${clock(menu.elapsed ?? 0)}</time></button>` : ''}
      <button data-entry="bunker">${icon('map')}${text.campaign}</button>
      <button data-entry="watch"></button>
      <button data-entry="skip"><span>${text.skip}</span><kbd>Esc</kbd></button>
      <button data-entry="direct"></button>
    </nav>
    <div class="film-options">
      <button data-entry="settings" popovertarget="settings" aria-label="${de.settings}" title="${de.settings} (,)">${icon('settings')}</button>
      <button data-entry="sound" aria-label="${text.sound}" title="${text.sound} (${de.soundKey})" aria-pressed="false">${icon('silent')}</button>
      <button data-entry="captions" aria-label="${de.captions}" title="${de.captions} (U)" aria-pressed="true">${icon('captions')}</button>
    </div>
    <p class="film-error" role="status" hidden>${de.noAudio}</p>
    <div class="film-caption" aria-live="polite"><small>${text.source}</small><p></p></div>
    <div class="film-progress"></div>`
  canvas.parentElement!.append(root)
  const get = (selector: string) => root.querySelector<HTMLElement>(selector)!
  const watch = get('[data-entry="watch"]')
  const skip = get('[data-entry="skip"]')
  const audio = get('[data-entry="sound"]')
  const captions = get('[data-entry="captions"]')
  const caption = get('.film-caption')
  const line = get('.film-caption p')
  const progress = get('.film-progress')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const listeners = new AbortController()
  const { signal } = listeners
  let frame = 0
  let elapsed = 0
  let previous: number | null = null
  let sound = openingSound()
  const speech = voice()
  let watched = false

  return new Promise<{ destination: 'yard' | 'bunker'; watched: boolean }>(resolve => {
    function stop() {
      cancelAnimationFrame(frame)
      sound.dispose()
      speech.stop()
      get('.film-error').hidden = true
    }

    function enter(destination: 'yard' | 'bunker') {
      stop()
      listeners.abort()
      root.remove()
      resolve({ destination, watched })
    }

    function titleScreen() {
      root.dataset.stage = 'title'
      watch.innerHTML = motion.matches ? text.dossier + icon('right') : icon('resume') + text.watch
      get('[data-entry="direct"]').textContent = resume ? de.restart : text.direct
      const first = get(resume ? '[data-entry="continue"]' : '[data-entry="watch"]')
      first.classList.add('primary')
      first.focus({ preventScroll: true })
    }

    function dossier() {
      stop()
      sound = openingSound()
      titleScreen()
      showDossier(() => enter('bunker'), menu.arrival)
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
        if (elapsed >= openingDuration) {
          watched = true
          return dossier()
        }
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

    function resize() {
      if (root.dataset.stage === 'film') yard.resize({ width: canvas.clientWidth, height: canvas.clientHeight })
    }

    function start() {
      if (motion.matches) return dossier()
      preferences()
      if (menu.audible()) void enableSound()
      root.dataset.stage = 'film'
      get('[data-entry="direct"]').textContent = resume ? text.continue : text.direct
      root.focus()
      elapsed = 0
      line.textContent = text.first
      progress.style.transform = 'scaleX(0)'
      previous = null
      resize()
      frame = requestAnimationFrame(draw)
    }

    function preferences() {
      const enabled = menu.audible()
      const subtitles = menu.subtitles()
      speech.mute(!enabled)
      captions.setAttribute('aria-pressed', String(subtitles))
      caption.hidden = !subtitles
      audio.setAttribute('aria-pressed', String(enabled))
      audio.innerHTML = icon(enabled ? 'audio' : 'silent')
    }

    async function enableSound() {
      const current = sound
      if (!await current.enable() && current === sound && menu.audible() && !signal.aborted) {
        menu.toggle('audio')
        preferences()
        get('.film-error').hidden = false
      }
    }

    function toggleSound() {
      menu.toggle('audio')
      preferences()
      get('.film-error').hidden = true
      if (!menu.audible()) sound.silence()
      else if (root.dataset.stage === 'film') {
        void enableSound()
        speech.play(elapsed < 4 ? 'first' : 'last', elapsed % 4)
      }
    }

    function toggleCaptions() {
      menu.toggle('captions')
      preferences()
    }

    watch.onclick = start
    skip.onclick = dossier
    get('[data-entry="bunker"]').onclick = () => enter('bunker')
    if (resume) get('[data-entry="continue"]').onclick = () => enter('yard')
    get('[data-entry="direct"]').onclick = () => {
      if (resume && root.dataset.stage === 'title') menu.restart()
      else enter('yard')
    }
    preferences()
    menu.settings.addEventListener('toggle', preferences, { signal })
    audio.onclick = toggleSound
    captions.onclick = toggleCaptions
    root.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey || menu.settings.matches(':popover-open')) return
      const key = event.key.toLowerCase()
      if (key === 'escape' || (key === 'm' && event.shiftKey) || key === 'u') {
        event.preventDefault()
        if (event.repeat) return
        if (key === 'escape') dossier()
        else if (key === 'm') toggleSound()
        else toggleCaptions()
      } else if (key === ',' && root.dataset.stage === 'title') {
        event.preventDefault()
        get('[data-entry="settings"]').click()
      }
    })
    menu.order.addEventListener('close', () => {
      if (menu.order.returnValue === 'reset') enter('yard')
    }, { signal })
    window.addEventListener('resize', resize, { signal })
    motion.addEventListener('change', () => {
      if (root.dataset.stage === 'film') dossier()
      else titleScreen()
    }, { signal })
    document.addEventListener('visibilitychange', () => {
      if (root.dataset.stage !== 'film') return
      cancelAnimationFrame(frame)
      previous = null
      if (document.hidden) { sound.silence(); speech.stop() }
      else frame = requestAnimationFrame(draw)
    }, { signal })
    titleScreen()
  })
}
