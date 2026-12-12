/** @file Translates committed story transitions into one-shot speech, captions and end-of-mission motion. */

import { mission } from '../content/mission'
import { lines, type Cue } from '../content/voice'
import { voice } from '../presentation/voice'
import { departureDuration, departureShot } from '../presentation/departureShot'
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
  finish.textContent = story.departed + ' · ' + story.viewReport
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

  function speak(next: Cue) {
    cue = next
    player.play(next)
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      cue = null
      requestDraw()
    }, 5600)
    const { source, text } = lines[next]
    spoken.innerHTML = `<b>${source}</b> ${text}`
  }

  function showReport() {
    if (reported || current?.status !== 'departed') return
    exit = departureDuration
    reported = true
    speak('departed')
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
      cargo = run.carriage
      radio = 'waiting'
      status = 'holding'
      reported = false
      exit = 0
      cue = null
      player.stop()
      finish.hidden = true
    }
    const crossed = (at: number) => seconds < at && now >= at
    if (run.status === 'stationLost' && status !== run.status) speak('lost')
    else if (run.status === 'holding') {
      if (run.radio === 'pending' && radio !== 'pending') speak('radio')
      else if (radio === 'pending' && (run.radio === 'hold' || run.radio === 'schedule')) speak(run.radio)
      else if (run.carriage !== cargo) speak(run.carriage === 'archive' ? 'files' : 'passengers')
      else if (crossed(choiceSeconds)) speak('choice')
      else if (crossed(archiveSeconds)) speak('archive')
      else if (crossed(duskSeconds)) speak(workshopOpen(run) ? 'crew' : 'closed')
    }
    if (run.status === 'departed' && !reported) {
      finish.hidden = false
      exit += elapsed / 1000
      if (reduced || exit >= departureDuration) showReport()
    }
    // Required choices and results stay readable even when subtitles are off.
    const transcript = radioText.querySelector<HTMLElement>('.transcript')
    if (transcript) transcript.hidden = !captions
    spoken.hidden = !captions || !cue || run.radio === 'pending' || run.status !== 'holding'
    const report = overlay.querySelector<HTMLElement>('#outcome .transcript')
    if (report) report.hidden = !captions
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
  return { update, mute, stop: player.stop, showReport, exitSeconds: () => exit, exiting: () => current?.status === 'departed' && !reported }
}
