/** @file Play one lesson on a local clock and stop all media at the handoff to practice. */

import { films, filmMs, type LessonId } from '../content/tutorialFilms'
import { tutorialText as text } from '../content/tutorialText'
import { de } from '../content/de'
import { filmFrame } from '../presentation/tutorialFilm'
import { tutorialSound } from '../presentation/tutorialSound'
import { icon } from './icons'

export type TutorialPrefs = {
  read(): { audible: boolean, subtitles: boolean, reducedMotion: boolean, device?: AudioContext }
  toggle(key: 'audio' | 'captions'): void
}

/** Mount film controls into the lesson's lower strip. Dispose before replacing the stage.
 * The caller owns the illustration and receives exactly one natural end callback. */
export function reel(host: HTMLElement, id: LessonId, prefs: TutorialPrefs, finish: () => void) {
  const film = films[id]
  const find = <T extends HTMLElement = HTMLElement>(q: string) => host.querySelector<T>(q)!
  const map = find('.tutorial-map')
  const sound = tutorialSound()
  let start = performance.now()
  let elapsed = 0
  let frame = 0
  let paused = document.hidden
  let stopped = false
  let device: AudioContext | undefined
  let beat = -1
  const strip = find('.lesson-strip')
  strip.innerHTML = `<div class="film-track"><i></i></div>
    <div class="film-line"><span data-film-caption></span><small data-film-error hidden>${text.silent}</small></div>
    <div class="film-buttons" role="group" aria-label="${text.controls}">
      <button data-film-pause></button>
      <button data-film-replay aria-label="${text.replay}" title="${text.replay}">${icon('turn')}</button>
      <button data-film-audio aria-label="${de.audio}" title="${de.audio} · Shift+M"></button>
      <button data-film-subtitles aria-label="${de.captions}" title="${de.captions} · U">${icon('captions')}</button>
      <details data-film-transcript><summary>${text.transcript}</summary>
        <div>${film.beats.map(line => `<p>${line}</p>`).join('')}</div>
      </details>
      <button class="course-primary" data-skip-film>${text.skipFilm}${icon('right')}</button>
    </div>`
  const pause = find<HTMLButtonElement>('[data-film-pause]')
  const caption = find('[data-film-caption]')
  const error = find('[data-film-error]')
  const track = find('.film-track i')
  const leader = find('.lesson-leader')
  const current = () => paused ? elapsed : elapsed + performance.now() - start

  function paint() {
    const ms = current()
    const sample = filmFrame(ms, prefs.read().reducedMotion)
    if (!sample) return finish()
    if (beat !== sample.beat) {
      beat = sample.beat
      host.dataset.beat = map.dataset.beat = String(beat)
      caption.textContent = film.beats[beat]
    }
    leader.hidden = ms >= 500
    map.style.setProperty('--progress', String(sample.progress))
    track.style.transform = `scaleX(${ms / filmMs})`
    if (!paused) frame = requestAnimationFrame(paint)
  }

  function settings(failed = false) {
    if (stopped) return
    if (document.hidden && !paused) return togglePause()
    const { audible, subtitles, device: context } = prefs.read()
    const audio = find('[data-film-audio]')
    audio.setAttribute('aria-pressed', String(audible))
    audio.innerHTML = icon(audible ? 'audio' : 'silent')
    find('[data-film-subtitles]').setAttribute('aria-pressed', String(subtitles))
    caption.hidden = !subtitles
    host.dataset.paused = String(paused)
    pause.title = paused ? text.resume : text.pause
    pause.setAttribute('aria-label', pause.title)
    pause.innerHTML = icon(paused ? 'resume' : 'freeze')
    if (failed) error.hidden = false
    const next = audible && !paused && context?.state === 'running' ? context : undefined
    if (device !== next) {
      sound.stop()
      device = next
      if (next) {
        error.hidden = true
        void sound.play(next, id, current).catch(() => { if (!stopped) error.hidden = false })
      }
    }
    cancelAnimationFrame(frame)
    paint()
  }

  function togglePause() {
    if (stopped || (paused && document.hidden)) return
    elapsed = current()
    start = performance.now()
    paused = !paused
    settings()
  }

  pause.onclick = togglePause
  find('[data-film-audio]').onclick = () => prefs.toggle('audio')
  find('[data-film-subtitles]').onclick = () => prefs.toggle('captions')
  settings()
  pause.focus({preventScroll: true})
  return {
    settings,
    stop() {
      stopped = true
      cancelAnimationFrame(frame)
      sound.stop()
      leader.hidden = true
      delete host.dataset.beat
      delete host.dataset.paused
      delete map.dataset.beat
    },
  }
}
