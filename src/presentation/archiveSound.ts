/** @file Owns the projection room, film score and one narration channel for a single archive visit. */

import type { ArchiveId } from '../content/archive'

/** Start a muted visit. The caller supplies preferences and times the film independently. */
export function archiveSound() {
  let audible = false, music = false, speaking = false, disposed = false
  let context: AudioContext | undefined
  let score: ReturnType<typeof archiveScore> | undefined
  let player: HTMLAudioElement | undefined
  let cancel: (() => void) | undefined

  function mix(offsetSeconds?: number) {
    try {
      score?.settings(audible, music, speaking)
      if (offsetSeconds !== undefined) score?.play(offsetSeconds)
    } catch {
      // A refused audio buffer must leave narration and exit available.
      score?.dispose()
      score = undefined
    }
  }

  /** Cancel playback on mute. Return true only on unmute so an active film can rejoin its timeline. */
  function settings(enabled: boolean, withMusic: boolean) {
    if (disposed) return false
    const unmuted = enabled && !audible
    audible = enabled
    music = withMusic
    if (!audible) stop()
    else if (typeof AudioContext !== 'undefined') {
      try {
        if (!context) {
          context = new AudioContext()
          score = archiveScore(context, context.destination)
        }
        if (context.state === 'suspended') void context.resume().catch(() => {})
      } catch {
        // Speech can still play on systems without a working Web Audio device.
      }
    }
    mix()
    return unmuted
  }

  /** Cancel narration and the cue on skip, switch or finish. Leave the room audible while reading. */
  function stop() {
    score?.stop()
    cancel?.()
  }

  /**
   * Join the cue and local clip at the film offset in seconds. Resolve on end, mute or cancellation.
   * Reject on voice failure so the film can continue with transcript and retry available.
   */
  function play(id: ArchiveId, offsetSeconds = 0): Promise<void> {
    stop()
    if (!audible || disposed) return Promise.resolve()
    mix(offsetSeconds)
    return new Promise((resolve, reject) => {
      const audio = player ??= new Audio()
      // Budget half a second for startup so the final words fit before the cut.
      const timeout = setTimeout(() => finish(true), 500)
      function finish(failed = false) {
        if (cancel !== finish) return
        cancel = undefined
        clearTimeout(timeout)
        audio.oncanplay = audio.onseeked = audio.onended = audio.onerror = audio.onwaiting = null
        audio.pause()
        audio.removeAttribute('src')
        audio.load()
        speaking = false
        mix()
        if (failed) reject(new Error('Archive narration unavailable'))
        else resolve()
      }
      cancel = finish
      audio.onended = () => finish()
      audio.onerror = () => finish(true)
      audio.oncanplay = () => {
        if (cancel !== finish) return
        audio.oncanplay = null
        if (offsetSeconds >= audio.duration) return finish()
        if (!offsetSeconds) return void start()
        // A server without byte ranges may silently seek to zero. Check the
        // settled position before letting a previous shot speak over this one.
        audio.onseeked = start
        try {
          audio.currentTime = offsetSeconds
        } catch { finish(true) }
      }
      async function start() {
        if (cancel !== finish) return
        audio.onseeked = null
        if (audio.currentTime + .1 < offsetSeconds) return finish(true)
        try {
          await audio.play()
          if (cancel !== finish) return
          clearTimeout(timeout)
          audio.onwaiting = () => finish(true)
          speaking = true
          mix()
        } catch {
          finish(true)
        }
      }
      audio.preload = 'auto'
      audio.src = new URL(`../voices/units/${id}.mp3`, import.meta.url).href
    })
  }

  /** Permanently release the media element, score and visit's private context on archive exit. */
  function dispose() {
    if (disposed) return
    disposed = true
    stop()
    score?.dispose()
    void context?.close().catch(() => {})
    player = score = context = undefined
  }
  return { settings, play, stop, dispose }
}

const rate = 12000
// A power-of-two wavetable keeps per-sample trigonometry off the first film frame.
const cycle = 4096
const mask = cycle - 1
const phasePerRadian = cycle / (2 * Math.PI)

function sineTable() {
  const sine = new Float32Array(cycle)
  for (let i = 0; i < cycle; i++) sine[i] = Math.sin(i / phasePerRadian)
  return sine
}

/** Synthesize a quiet four-second mono loop of the projector motor, shutter and air. */
export function projector(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, 4 * rate, rate)
  const pcm = buffer.getChannelData(0)
  const sine = sineTable()
  let seed = 193, air = 0, low = 0, shutter = 0
  // Overlap the first 125 ms of filtered noise with the tail at the same shutter phase.
  const blend = rate / 8
  for (let i = -blend; i < pcm.length; i++) {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0
    air += .22 * (seed / 2147483648 - 1 - air)
    low += .027 * (air - low)
    const phase = cycle * (i + pcm.length) / rate
    shutter = i % (rate / 24) === 0 ? 1 : shutter * .98
    const motor = sine[(96 * phase + 220 * sine[phase / 2 & mask]) & mask] + .42 * sine[192 * phase & mask]
    const sample = .003 * motor + .017 * (air - low) * (.82 + .16 * sine[phase / 4 & mask] + shutter)
    if (i < 0) pcm[pcm.length + i] = sample * (1 + i / blend)
    else pcm[i] += sample * Math.min(1, (pcm.length - i) / blend)
  }
  return buffer
}

function miniature(context: AudioContext) {
  const buffer = context.createBuffer(2, 9 * rate, rate)
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
  const sine = sineTable()
  // Reuse a single bow cycle. The felt notes lose their higher partials first.
  const bow = sine.map((s, i) => s + .59 * sine[2 * i & mask] +
    .34 * sine[3 * i & mask] + .15 * sine[5 * i & mask])
  function note(start: number, length: number, midi: number, level: number, pan: number, felt = false) {
    const pitch = cycle * 440 * 2 ** ((midi - 69) / 12) / rate
    const release = Math.exp(-1.78 / rate), strike = Math.exp(-2 / rate)
    let phase = 0, ring = 1, attack = 1
    for (let i = 0, j = Math.round(start * rate); i < length * rate && j < left.length; i++, j++) {
      const t = i / rate
      let tone: number
      if (felt) {
        phase += pitch
        tone = Math.min(1, t * 120) * ring * (sine[phase & mask] + attack *
          (.48 * sine[2.003 * phase & mask] + .24 * sine[3.014 * phase & mask]))
        ring *= release
        attack *= strike
      } else {
        phase += pitch * (1 + .0026 * sine[(29 * t + midi) * phasePerRadian & mask])
        const breath = .9 + .1 * sine[(4 * t + midi) * phasePerRadian & mask]
        tone = Math.min(1, 1.6 * t, (length - t) / .77) * breath * bow[phase & mask]
      }
      left[j] += level * tone * (1 - pan)
      right[j] += level * tone * (1 + pan)
    }
  }
  // Hold D under a rising and falling semitone. Leave the last beat for the piano to settle.
  note(0, 9, 38, .018, -.24)
  note(.17, 3.34, 45, .014, .29)
  note(2.79, 3.58, 46, .014, .29)
  note(5.69, 3.31, 45, .013, .29)
  const piano = [[.33, 57, .04], [1.71, 62, .036], [3.23, 65, .041], [5.14, 64, .027], [6.11, 62, .039]]
  for (const [start, midi, level] of piano) note(start, 3.5, midi, level, .09, true)
  // Cross two short reflections, then taper both channels over the final 2.3 seconds.
  for (let i = 683; i < left.length; i++) {
    const fade = Math.min(1, (left.length - i) / (rate * 2.3))
    left[i] = fade * (left[i] + .18 * right[i - 419])
    right[i] = fade * (right[i] + .18 * left[i - 683])
  }
  return buffer
}

/**
 * Borrow a running context and an output in that context. Start muted. Settings
 * control the room, music preference and narration ducking. Play starts a fresh
 * film and stop cuts only the music. Re-enabling music within nine seconds
 * rejoins the current phrase. Dispose permanently on leaving the archive.
 */
function archiveScore(context: AudioContext, output: AudioNode) {
  const bed = context.createGain()
  bed.gain.value = 0
  bed.connect(output)
  let room: AudioBufferSourceNode | undefined, cue: AudioBufferSourceNode | undefined
  let air: AudioBuffer | undefined, theme: AudioBuffer | undefined
  let started: number | undefined, ducked: boolean | undefined
  let audible = false, music = false, disposed = false

  function start(buffer: AudioBuffer, loop: boolean, offset = 0) {
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = loop
    source.connect(bed)
    source.start(0, offset)
    return source
  }
  function cut(source?: AudioBufferSourceNode) {
    source?.stop()
    source?.disconnect()
    return undefined
  }
  function sync() {
    if (!audible) room = cut(room)
    else room ??= start(air ??= projector(context), true)
    const offset = started === undefined ? undefined : context.currentTime - started
    if (!audible || !music || offset === undefined || offset >= 9) cue = cut(cue)
    else cue ??= start(theme ??= miniature(context), false, offset)
  }
  function settings(enabled: boolean, withMusic: boolean, speaking: boolean) {
    if (disposed) return
    audible = enabled
    music = withMusic
    if (ducked !== speaking) {
      ducked = speaking
      bed.gain.setTargetAtTime(speaking ? .34 : 1, context.currentTime, speaking ? .026 : .12)
    }
    sync()
  }
  function stop() {
    cue = cut(cue)
    started = undefined
  }
  function play(offsetSeconds: number) {
    if (disposed) return
    stop()
    started = context.currentTime - offsetSeconds
    sync()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    stop()
    room = cut(room)
    bed.disconnect()
    air = theme = undefined
  }
  return { play, stop, settings, dispose }
}
