/** @file The station's wind, footsteps, off-screen echoes, steam and original two-part score. */

import { emergence, forecastColumn, roadPoint } from './roadMotion'
import { mission } from '../content/mission'
import { ticksPerSecond, type Run } from '../simulation/run'
import { snowFront } from './stationCues'
import { bearing, clamp, quarter, type Point, type View } from './view'

const rate = 22050
const lengths = { wind: 4, step: .31, echo: 2.8, steam: 2.5, signal: .66, whistle: 2.3 }
type Effect = keyof typeof lengths
const engine = { x: -9, z: 0 }

function texture(context: AudioContext, name: Effect) {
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
  const end = mission.departureSeconds
  if (before < end - 30 && now >= end - 30) return 'signal'
  if (before < end - 15 && now >= end - 15) return 'whistle'
  if ([45, 5].some(remaining => before < end - remaining && now >= end - remaining)) return 'steam'
  return null
}

/** Compute real-time score levels from committed mission time, with headroom under dialogue. */
export function scoreLevel(run: Run, speaking: boolean, departing: boolean) {
  const t = run.tick / ticksPerSecond
  const tension = clamp((t - mission.story.duskSeconds) / 210, 0, 1)
  const playing = run.groups.length > 0
  const pressure = Math.max(tension, (100 - run.station) * .008)
  const gain = departing ? .42 : playing ? .025 + pressure * .17 : .018 * pressure
  return gain * (speaking ? .28 : 1)
}

/**
 * Share one wind loop between live play, departure and yard dialogs. Use dialog
 * while reading, update for live frames and silence to release all sources and timers.
 */
export function yardSound(context: AudioContext) {
  const sounds = new Map<Effect, AudioBuffer>()
  const empty = { wind: null, step: null, echo: null, steam: null, signal: null, whistle: null }
  type Track = { audio: AudioBufferSourceNode; gain: GainNode; pan: StereoPannerNode }
  const voices: Record<Effect, Track | null> = { ...empty }
  const themes = [new URL('../music/siding.mp3', import.meta.url), new URL('../music/platform.mp3', import.meta.url)]
  const decoded = new Map<number, AudioBuffer | null>()
  let score: Track | undefined
  let part = -1
  let previous: Run | null = null
  let reading: { view: View; speaking: boolean; timer: ReturnType<typeof setInterval> } | undefined
  let before = 0, nextStep = 0, nextEcho = 0, nextSteam = 0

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
  function stop(track: Track | null | undefined) {
    if (!track) return
    track.gain.gain.setTargetAtTime(0, context.currentTime, .009)
    track.audio.stop(context.currentTime + .06)
  }
  function play(name: Effect, at: Point, view: View, gain: number, rate = 1) {
    if (!sounds.has(name)) sounds.set(name, texture(context, name))
    const dx = at.x - view.x, dz = at.z - view.z
    const angle = bearing + quarter * view.turn
    const pan = clamp((Math.cos(angle) * dx - Math.sin(angle) * dz) * view.zoom / 36, -.83, .83)
    stop(voices[name])
    voices[name] = start(sounds.get(name)!, gain / (1 + Math.hypot(dx, dz) / 50),
      pan, name === 'wind' ? 1 : rate * (.91 + .17 * Math.random()), name === 'wind')
  }
  function load(index: number) {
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
    for (const key of Object.keys(voices) as Effect[]) {
      stop(voices[key])
      voices[key] = null
    }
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
      play('wind', view, view, 0)
    }
    const storm = (1 + .26 * Math.sin(time * .82)) * (.85 + .75 * snowFront(seconds))
    const quiet = speaking || !run.groups.length && seconds > 30
    const wind = voices.wind!
    wind.gain.gain.setTargetAtTime(storm * (quiet ? .067 : dialog ? .105 : .139), time, .45)
    wind.pan.pan.setTargetAtTime(.33 * Math.sin(time * .47 - quarter * view.turn), time, .4)
    if (mode !== 'departure' && run.status === 'holding') {
      const cue = dialog ? null : platformCue(before, seconds)
      if (cue) play(cue, engine, view, speaking ? .16 : .32)
      else if (time >= nextSteam) {
        play('steam', engine, view, dialog ? .06 : .092)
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
    for (const key of ['step', 'signal', 'whistle'] as const) {
      stop(voices[key])
      voices[key] = null
    }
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
    if (music) {
      load(0)
      if (seconds > 500) load(1)
    }
    const index = music ? Number(departing) : -1
    if (part !== index) {
      stop(score)
      score = undefined
      part = index
    }
    const buffer = decoded.get(index)
    if (!buffer) return
    if (!score && (!departing || exitSeconds < buffer.duration)) {
      score = start(buffer, 0, 0, 1, !departing, exitSeconds ?? (seconds % buffer.duration))
    }
    score?.gain.gain.setTargetAtTime(scoreLevel(run, speaking, departing), time, speaking ? .09 : .45)
  }
  return { update, dialog, silence }
}
