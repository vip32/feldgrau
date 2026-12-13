/** @file Translates committed story transitions into one-shot speech, captions and end-of-mission motion. */

import { de } from '../content/de'
import { mission } from '../content/mission'
import { lines, type Cue } from '../content/voice'
import { voice } from '../presentation/voice'
import { departureDuration, departureShot } from '../presentation/departureShot'
import { countdown } from '../presentation/stationCues'
import { ticksPerSecond, workshopOpen, type Run } from '../simulation/run'
import { story } from '../content/story'

/**
 * Follow the live run without advancing it. A new run or checkpoint replaces
 * the cue history. Elapsed time is visible frame time in milliseconds.
 */
export function playback(overlay: HTMLElement, requestDraw: () => void, openReport: () => void) {
  const spoken = overlay.querySelector<HTMLElement>('#spoken')!
  const radioText = overlay.querySelector<HTMLElement>('#transmission')!
  const player = voice()
  const finish = document.createElement('button')
  finish.id = 'finish'
  finish.hidden = true
  overlay.append(finish)
  let current: Run | null = null
  let seconds = 0
  let radio: Run['radio'] = 'waiting'
  let cargo: Run['carriage'] = 'open'
  let status: Run['status'] = 'holding'
  let cue: Cue | null = null
  let timer = 0
  let exit = 0
  let reported = false
  let station = 100
  let crews = 0, moments = 0
  let nextCall = 0

  function speak(next: Cue) {
    nextCall = performance.now() + 8500
    cue = next
    player.play(next)
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      cue = null
      requestDraw()
    }, next === 'standBack' ? 2100 : 5600)
    const { source, text } = lines[next]
    spoken.innerHTML = `<b>${source}</b> ${text}`
  }

  function showReport() {
    if (reported || !current || current.status === 'holding') return
    exit = departureDuration
    reported = true
    if (current.status === 'departed') speak('departed')
    openReport()
    requestDraw()
  }
  finish.onclick = () => reported ? openReport() : showReport()

  function update(run: Run, elapsed: number, reduced: boolean, captions: boolean) {
    const now = run.tick / ticksPerSecond
    const { duskSeconds, archiveSeconds, choiceSeconds } = mission.story
    if (current !== run) {
      current = run
      seconds = now
      crews = run.posts.length
      moments = run.moments.length
      station = run.station
      nextCall = 0
      cargo = run.carriage
      radio = 'waiting'
      status = 'holding'
      reported = false
      exit = 0
      clearTimeout(timer)
      cue = null
      player.stop()
      finish.hidden = true
    }
    const crossed = (at: number) => seconds < at && now >= at
    // At 3× give short optional lines three real seconds to finish before
    // a platform call. Reserve the whistle and the final seconds for the train.
    const remaining = mission.departureSeconds - now
    const platformBusy = remaining <= countdown.whistle + 9 ||
      [countdown.boarding, countdown.signal].some(at => remaining > at && remaining <= at + 9)
    if (run.status === 'stationLost' && status !== run.status) speak('lost')
    else if (run.status === 'holding') {
      if (run.radio === 'pending' && radio !== 'pending') speak('radio')
      else if (radio === 'pending' && (run.radio === 'hold' || run.radio === 'schedule')) speak(run.radio)
      else if (run.carriage !== cargo) {
        // The default assignment and the one-minute countdown share a tick.
        speak(run.defaulted ? 'boarding' : run.carriage === 'archive' ? 'files' : 'passengers')
      } else if (crossed(choiceSeconds)) speak('choice')
      else if (crossed(archiveSeconds)) speak('archive')
      else if (crossed(duskSeconds)) speak(workshopOpen(run) ? 'crew' : 'closed')
      else if (crossed(mission.departureSeconds - countdown.standBack) && remaining > countdown.release) speak('standBack')
      else if (crossed(mission.departureSeconds - countdown.signal) && remaining > countdown.whistle) speak('signal')
      else if (crossed(mission.departureSeconds - countdown.boarding) && remaining > countdown.signal) speak('lastMinute')
      else if (!platformBusy && !cue && performance.now() >= nextCall && now - seconds < 3) {
        const incident = run.moments.length > moments ? run.moments.at(-1)?.kind : undefined
        if (station > 25 && run.station <= 25) speak('critical')
        else if (station > 50 && run.station <= 50) speak('danger')
        else if (incident === 'loss') speak('abandoned')
        else if (incident === 'damage') speak('damaged')
        else if (incident === 'repair') speak('fixed')
        else if (incident === 'replacement') speak('relief')
        else if ((crews < run.posts.length || seconds === 0 && run.posts.length) && now > 0) speak('ready')
      }
    }
    if (run.status !== 'holding' && !reported) {
      const lost = run.status === 'stationLost'
      if (finish.hidden) finish.textContent = (lost ? de.stationLost : story.departed) + ' · ' + story.viewReport
      finish.hidden = false
      exit += elapsed / 1000
      if (reduced || exit >= (lost ? 4.2 : departureDuration)) showReport()
    }
    overlay.toggleAttribute('data-stranded', run.status === 'stationLost' && !reported)
    // Required choices and results stay readable even when subtitles are off.
    const transcript = radioText.querySelector<HTMLElement>('.transcript')
    if (transcript) transcript.hidden = !captions
    spoken.hidden = !captions || !cue || run.radio === 'pending' || run.status !== 'holding'
    const report = overlay.querySelector<HTMLElement>('#outcome .transcript')
    if (report) report.hidden = !captions
    station = run.station
    crews = run.posts.length
    moments = run.moments.length
    seconds = now
    radio = run.radio
    cargo = run.carriage
    status = run.status
    return run.status === 'departed' ? departureShot(exit) : undefined
  }

  document.addEventListener('visibilitychange', () => { if (document.hidden) player.stop() })
  function mute(muted: boolean, replay = true) {
    player.mute(muted)
    if (!muted && replay && (cue || current?.radio === 'pending')) player.play(current?.radio === 'pending' ? 'radio' : cue!)
  }
  return { update, mute, speaking: () => cue !== null, stop: player.stop, showReport, exitSeconds: () => exit, exiting: () => !!current && current.status !== 'holding' && !reported }
}
