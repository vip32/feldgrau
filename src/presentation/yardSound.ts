/** @file Mixes station weather, footsteps, distant echoes, locomotive sounds and the three-part score. */

import { emergence, forecastColumn, roadPoint } from './roadMotion'
import { platformClear } from './departureShot'
import { mission } from '../content/mission'
import { ticksPerSecond, type Run } from '../simulation/run'
import { countdown, snowFront } from './stationCues'
import { steamHorn } from './trainSound'
import { bearing, clamp, quarter, type Point, type View } from './view'

const rate = 22050
const lengths = { wind: 4, step: .31, echo: 2.8, steam: 2.5, signal: .66, whistle: 2.3 }
type Effect = keyof typeof lengths | 'singleHorn' | 'doubleHorn'
const engine = { x: -9, z: 0 }

function texture(context: AudioContext, name: Effect) {
  if (name === 'singleHorn' || name === 'doubleHorn') return steamHorn(context, name === 'doubleHorn')
  const size = Math.floor(rate * lengths[name])
  const buffer = context.createBuffer(1, size, rate)
  const pcm = buffer.getChannelData(0)
  let slow = 0, mid = 0, fast = 0, pitch = 0
  for (let i = 0; i < size; i++) {
    const t = i / rate
    const noise = Math.random() * 2 - 1
    slow += .024 * (noise - slow)
    mid += .15 * (noise - mid)
    fast += .61 * (noise - fast)
    const tau = t * Math.PI * 2
    const fade = Math.min(1, i / 125, (size - i) / 220)
    switch (name) {
      case 'wind':
        pcm[i] = fade * (slow + (mid - slow) * .17 + .026 * Math.sin(129 * tau + 4 * Math.sin(tau / 4)))
        break
      case 'steam':
        pcm[i] = fade * (fast - slow) * Math.min(1, t * 10) * Math.exp(-1.5 * t)
        break
      case 'step':
        pcm[i] = fade * ((mid + .2 * fast) * Math.exp(-15 * t) + slow * Math.exp(-32 * Math.abs(t - .105)))
        break
      case 'signal':
        pcm[i] = fade * (mid + .31 * Math.sin(363 * tau) + .21 * Math.sin(849 * tau)) *
          (Math.exp(-25 * t) + .63 * Math.exp(-33 * Math.abs(t - .26)))
        break
      case 'whistle':
        pitch += (312 + 13 * Math.min(1, 5 * t) + 2.4 * Math.sin(26 * t)) * 2 * Math.PI / rate
        pcm[i] = fade * Math.min(1, t * 6, 2.3 - t) * (.42 * Math.sin(pitch) + .23 * Math.sin(1.19 * pitch) + mid * .13)
        break
      case 'echo':
        pcm[i] = fade * (slow + .055 * Math.sin(54 * tau)) * Math.min(1, 9 * t) * Math.exp(-1.2 * t)
    }
  }
  return buffer
}

/** Resolve crossed train cues in mission seconds. Ignore skipped gaps and checkpoint loads. */
export function platformCue(before: number, now: number): Effect | null {
  if (now - before > 3) return null
  const crossed = (remaining: number) =>
    before < mission.departureSeconds - remaining && now >= mission.departureSeconds - remaining
  if (crossed(countdown.signal)) return 'signal'
  if (crossed(countdown.whistle)) return 'whistle'
  if (crossed(countdown.firstVent) || crossed(countdown.secondVent) || crossed(countdown.release)) return 'steam'
  return null
}

/** Compute real-time score levels from committed mission time, with headroom under dialogue. */
export function scoreLevel(run: Run, speaking: boolean, departing: boolean) {
  const t = run.tick / ticksPerSecond
  const remaining = mission.departureSeconds - t
  const voice = speaking ? .28 : 1
  if (departing) return .42 * voice
  if (remaining <= countdown.boarding) {
    // Let the pulse bridge gaps between groups. Leave a breath of silence
    // under the last rush of steam before the departure theme enters.
    const build = 1 - remaining / countdown.boarding
    const fade = clamp((remaining - 1) / (countdown.release - 1), 0, 1)
    const lift = platformClear(run) ? .075 : 0
    return (.14 + .18 * build + lift) * fade * voice
  }
  const tension = clamp((t - mission.story.duskSeconds) / 210, 0, 1)
  const playing = run.groups.length > 0
  const pressure = Math.max(tension, (100 - run.station) * .008)
  return (playing ? .025 + pressure * .17 : .018 * pressure) * voice
}

/**
 * Share one wind loop between live play, departure and yard dialogs. Use dialog
 * while reading, update for live frames and silence to release all sources and timers.
 */
export function yardSound(context: AudioContext) {
  const sounds = new Map<Effect, AudioBuffer>()
  type Track = { audio: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode }
  const voices: Partial<Record<Effect, Track>> = {}
  const themes = {
    siding: new URL('../music/siding.mp3', import.meta.url),
    countdown: new URL('../music/countdown.mp3', import.meta.url),
    platform: new URL('../music/platform.mp3', import.meta.url),
  }
  type Theme = keyof typeof themes
  const decoded = new Map<Theme, AudioBuffer | null>()
  let score: Track | undefined
  let part: Theme | undefined
  let previous: Run | null = null
  let reading: { view: View; speaking: boolean; timer: ReturnType<typeof setInterval> } | undefined
  let before = 0, nextStep = 0, nextEcho = 0, nextSteam = 0
  let hornDue = 0, paired = false

  function start(buffer: AudioBuffer, gain: number, pan: number, rate: number, loop: boolean, offset = 0) {
    const audio = context.createBufferSource()
    const level = context.createGain()
    const stereo = context.createStereoPanner()
    audio.buffer = buffer
    audio.loop = loop
    audio.playbackRate.value = rate
    level.gain.value = gain
    stereo.pan.value = pan
    audio.connect(level).connect(stereo).connect(context.destination)
    audio.onended = () => stereo.disconnect()
    audio.start(0, offset)
    return { audio, gain: level, pan: stereo }
  }
  function stop(track: Track | undefined, fade = .009) {
    if (!track) return
    track.gain.gain.setTargetAtTime(0, context.currentTime, fade)
    track.audio.stop(context.currentTime + fade * 7)
  }
  function release(name: Effect, fade?: number) {
    if (!voices[name]) return
    stop(voices[name], fade)
    delete voices[name]
  }
  function play(name: Effect, at: Point, view: View, gain: number, rate = 1) {
    if (!sounds.has(name)) sounds.set(name, texture(context, name))
    const dx = at.x - view.x, dz = at.z - view.z
    const angle = bearing + quarter * view.turn
    const pan = clamp((Math.cos(angle) * dx - Math.sin(angle) * dz) * view.zoom / 36, -.83, .83)
    stop(voices[name])
    const horn = name === 'singleHorn' || name === 'doubleHorn'
    const speed = horn ? .985 + .03 * Math.random() : rate * (.91 + .17 * Math.random())
    voices[name] = start(sounds.get(name)!, gain / (1 + Math.hypot(dx, dz) / 50),
      pan, name === 'wind' ? 1 : speed, name === 'wind')
  }
  function load(index: Theme) {
    if (decoded.has(index)) return
    decoded.set(index, null)
    // Late or unavailable decodes never start sound. Only an active draw may do that.
    void fetch(themes[index]).then(response => response.arrayBuffer())
      .then(data => context.decodeAudioData(data)).then(buffer => decoded.set(index, buffer)).catch(() => {})
  }
  function endDialog() {
    if (!reading) return
    clearInterval(reading.timer)
    reading = undefined
  }
  function silence() {
    endDialog()
    if (!previous) return
    for (const key of Object.keys(voices) as Effect[]) release(key)
    stop(score)
    score = undefined
    previous = null
  }
  function environment(run: Run, view: View, speaking: boolean, mode: 'play' | 'dialog' | 'departure') {
    const dialog = mode === 'dialog'
    const time = context.currentTime
    const seconds = run.tick / ticksPerSecond
    if (previous !== run) {
      silence()
      previous = run
      before = seconds
      nextStep = time + .1
      nextEcho = time + 3
      nextSteam = time + 6
      // Reopening the yard must not cut short the rest between two calls.
      hornDue = Math.max(hornDue, time + 18)
      play('wind', view, view, 0)
    }
    const storm = (1 + .26 * Math.sin(time * .82)) * (.85 + .75 * snowFront(seconds))
    const quiet = speaking || !run.groups.length && seconds > 30
    const wind = voices.wind!
    wind.gain.gain.setTargetAtTime(storm * (quiet ? .067 : dialog ? .105 : .139), time, .45)
    wind.pan.pan.setTargetAtTime(.33 * Math.sin(time * .47 - quarter * view.turn), time, .4)
    const waiting = mode !== 'departure' && run.status === 'holding'
    const remaining = mission.departureSeconds - seconds
    const canCall = waiting && !speaking && run.radio !== 'pending' && remaining > countdown.boarding
    if (!canCall) {
      release('singleHorn', .045)
      release('doubleHorn', .045)
    }
    if (remaining <= countdown.standBack) release('whistle', .025)
    if (!waiting) release('steam')
    if (waiting) {
      const cue = dialog ? null : platformCue(before, seconds)
      if (cue === 'steam') {
        const gain = remaining <= countdown.release ? .41 : remaining <= countdown.secondVent ? .32 : .23
        play(cue, engine, view, speaking ? gain * .5 : gain)
      } else if (cue) play(cue, engine, view, speaking ? .16 : .32)
      else if (time >= nextSteam && (dialog || remaining >= countdown.boarding)) {
        // Occasionally open the whistle valve in place of a routine steam release.
        // Use device seconds so fast play and long orders keep the same spacing.
        if (canCall && time >= hornDue) {
          play(paired ? 'doubleHorn' : 'singleHorn', engine, view, dialog ? .095 : .16)
          paired = !paired
          hornDue = time + 60 + Math.random() * 20
        } else play('steam', engine, view, dialog ? .06 : .092)
        nextSteam = time + 13 + Math.random() * 8
      }
      if (!quiet && time >= nextEcho) {
        play('echo', { x: time % 2 < 1 ? 39 : -39, z: -28 }, view, dialog ? .15 : .28)
        nextEcho = time + 6 + Math.random() * 11
      }
      if (!dialog && time >= nextStep) {
        const unit = run.groups.find(g => !g.vehicle) ?? forecastColumn(run).find(g => !g.vehicle)
        if (unit) {
          const gain = emergence(unit)
          play('step', roadPoint(unit), view, (speaking ? .038 : .105) * gain, .69 + .31 * gain)
        }
        nextStep = time + .32 + .16 * Math.random()
      }
    }
    before = seconds
  }
  function dialog(run: Run, view: View, speaking: boolean) {
    if (previous === run && reading?.view === view && reading.speaking === speaking) return
    endDialog()
    for (const key of ['step', 'signal', 'whistle'] as const) release(key)
    stop(score)
    score = undefined
    // Frozen weather can leave the renderer idle. Refresh only the mix, on the audio clock.
    const refresh = () => environment(run, view, speaking, 'dialog')
    refresh()
    reading = { view, speaking, timer: setInterval(refresh, 400) }
  }
  function update(run: Run, view: View, music: boolean, speaking: boolean, exitSeconds?: number) {
    endDialog()
    const departing = exitSeconds !== undefined
    environment(run, view, speaking, departing ? 'departure' : 'play')
    const time = context.currentTime
    const seconds = run.tick / ticksPerSecond
    const age = seconds - (mission.departureSeconds - countdown.boarding)
    const theme = !music ? undefined : departing ? 'platform' : age >= 0 ? 'countdown' : 'siding'
    if (part !== theme) {
      stop(score, theme === 'countdown' ? .025 : .009)
      score = undefined
      part = theme
    }
    if (!theme) return
    load(theme)
    if (age >= -30 && age < 0) load('countdown')
    if (age >= 0) load('platform')
    const buffer = decoded.get(theme)
    if (!buffer) return
    if (!score && (!departing || exitSeconds < buffer.duration)) {
      const offset = (age >= 0 ? age : seconds) % buffer.duration
      score = start(buffer, 0, 0, 1, !departing, exitSeconds ?? offset)
    }
    const fade = speaking || !departing && seconds >= mission.departureSeconds - countdown.release
    score?.gain.gain.setTargetAtTime(scoreLevel(run, speaking, departing), time, fade ? .09 : .45)
  }
  return { update, dialog, silence }
}
