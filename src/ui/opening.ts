/** @file Runs the skippable title and train shot before mission controls take ownership of the yard. */

import { de } from '../content/de'
import { dossierText } from '../content/dossier'
import { openingText as text } from '../content/opening'
import { engineSources } from '../presentation/flight'
import { openingDuration, openingShot } from '../presentation/openingShot'
import { voice } from '../presentation/voice'
import { openingSound } from '../presentation/openingSound'
import type { makeYard } from '../presentation/scene'
import type { Run } from '../simulation/run'
import { showDossier } from './dossier'
import { icon } from './icons'
import title from './title.webp'
import './opening.css'

export type Entry = { audible: boolean; subtitles: boolean; watched: boolean }

/**
 * Present the opening over an initialized canvas. Resolve with the chosen
 * media preferences and whether the full shot played. No mission
 * time passes here. The film and its optional sound stop on every exit.
 */
export function opening(canvas: HTMLCanvasElement, yard: Awaited<ReturnType<typeof makeYard>>, run: Run) {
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
      <button data-entry="watch"></button>
      <button data-entry="skip"><span></span><kbd>Esc</kbd></button>
      <button data-entry="direct">${text.direct}${icon('right')}</button>
    </nav>
    <div class="film-options">
      <button data-entry="sound" aria-label="${text.sound}" title="${text.sound} (${de.soundKey})" aria-pressed="false">${icon('silent')}</button>
      <button data-entry="captions" aria-label="${de.captions}" title="${de.captions} (U)" aria-pressed="true">${icon('captions')}</button>
    </div>
    <p class="film-error" role="status" hidden>${de.noAudio}</p>
    <div class="film-caption" aria-live="polite"><small>${text.source}</small><p></p></div>
    <div class="film-progress"></div>`
  canvas.inert = true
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
  let audible = false
  let subtitles = true
  let watched = false

  return new Promise<Entry>(resolve => {
    function stop() {
      cancelAnimationFrame(frame)
      sound.dispose()
      speech.stop()
      get('.film-error').hidden = true
    }

    function enter() {
      stop()
      listeners.abort()
      root.remove()
      canvas.inert = false
      resolve({ subtitles, audible, watched })
    }

    function titleScreen() {
      root.dataset.stage = 'title'
      watch.innerHTML = motion.matches ? text.dossier + icon('right') : icon('resume') + text.watch
      skip.hidden = motion.matches
      get('[data-entry="skip"] span').textContent = text.dossier
      root.focus({ preventScroll: true })
    }

    function dossier() {
      stop()
      sound = openingSound()
      titleScreen()
      showDossier(enter)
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
        if (audible) sound.update(elapsed, engineSources(planes, view))
        const cue = elapsed < 4 ? text.first : text.last
        if (line.textContent !== cue || step < delta || delta === 0) {
          line.textContent = cue
          if (audible) speech.play(elapsed < 4 ? 'first' : 'last', elapsed % 4)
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
      if (audible) void enableSound()
      root.dataset.stage = 'film'
      get('[data-entry="skip"] span').textContent = text.skip
      root.focus()
      elapsed = 0
      line.textContent = text.first
      progress.style.transform = 'scaleX(0)'
      previous = null
      resize()
      frame = requestAnimationFrame(draw)
    }

    function setSound(enabled: boolean) {
      audible = enabled
      speech.mute(!enabled)
      if (enabled && root.dataset.stage === 'film') speech.play(elapsed < 4 ? 'first' : 'last', elapsed % 4)
      audio.setAttribute('aria-pressed', String(enabled))
      audio.innerHTML = icon(enabled ? 'audio' : 'silent')
    }

    async function enableSound() {
      const current = sound
      if (!await current.enable() && current === sound && audible && !signal.aborted) {
        setSound(false)
        get('.film-error').hidden = false
      }
    }

    function toggleSound() {
      setSound(!audible)
      get('.film-error').hidden = true
      if (audible) void enableSound()
      else sound.silence()
    }

    function toggleCaptions() {
      subtitles = !subtitles
      captions.setAttribute('aria-pressed', String(subtitles))
      caption.hidden = !subtitles
    }

    watch.onclick = start
    skip.onclick = dossier
    get('[data-entry="direct"]').onclick = enter
    audio.onclick = toggleSound
    captions.onclick = toggleCaptions
    root.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return
      const key = event.key.toLowerCase()
      if (key === 'escape' || (key === 'm' && event.shiftKey) || key === 'u') {
        event.preventDefault()
        if (event.repeat) return
        if (key === 'escape') dossier()
        else if (key === 'm') toggleSound()
        else toggleCaptions()
      } else if (event.target === root && (key === 'enter' || key === ' ')) {
        event.preventDefault()
        if (!event.repeat && root.dataset.stage === 'title') start()
      }
    })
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
