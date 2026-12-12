/** @file Synthesizes the waiting locomotive's whistle and the opening and departure rail tracks. */

import { crossing } from './flight'
import { departureDuration, departureShot } from './departureShot'
import { openingDuration, openingShot } from './openingShot'

/**
 * Bake one low steam whistle or a short pair into a mono buffer at 22,050 Hz.
 * The caller can cache the result and position it at the waiting engine.
 */
export function steamHorn(context: AudioContext, paired: boolean) {
  const rate = 22050
  const buffer = context.createBuffer(1, Math.round(rate * (paired ? 3.2 : 3.6)), rate)
  const samples = buffer.getChannelData(0)
  const tau = 2 * Math.PI
  // Read all five partials from one cycle to keep the first call cheap on laptops.
  const cycle = new Float32Array(4096)
  for (let i = 0; i < cycle.length; i++) cycle[i] = Math.sin(tau * i / cycle.length)
  const sine = (angle: number) => cycle[Math.floor(angle * (4096 / tau)) & 4095]
  const decay = Math.exp(-4.3 / rate)
  let breath = 0
  let low = 0, air = 0, flutter = 0, phase = 0
  for (let i = 0; i < samples.length; i++) {
    const time = i / rate
    const second = paired && time >= .87
    const t = second ? time - .87 : time
    const length = paired ? (second ? .92 : .5) : 2.04
    // Escaping steam precedes the note and outlasts the drop in pressure.
    const noise = Math.random() * 2 - 1
    low += .064 * (noise - low)
    air += .58 * (noise - air)
    flutter += .003 * (noise - flutter)
    breath = t <= length ? Math.min(1, breath + 19 / rate) : breath * decay
    const pressure = Math.max(0, Math.min(1, (t - .07) * 5, (length - t) * 3.9))
    const hiss = (air - low) * breath * (.43 - .24 * pressure)
    // Three slightly uneven pitches rise together, then fall away at different rates.
    phase += tau / rate * (198 + 21 * pressure + 1.4 * sine(24 * time) + 32 * flutter)
    const body = .37 * sine(phase) + .13 * sine(2.004 * phase)
    const chimes = .25 * sine(1.188 * phase + .6 * sine(17 * time)) +
      .18 * sine(1.504 * phase) + .08 * sine(3.008 * phase)
    const tone = pressure * (body + pressure * chimes) * (.93 + 1.6 * flutter + .24 * low)
    // Stagger the reflections off the two sides of the yard and fade the last tail.
    const reflection = .25 * (samples[i - 2857] ?? 0) + .19 * (samples[i - 4999] ?? 0)
    samples[i] = Math.tanh(hiss + tone + reflection) * Math.min(1, (samples.length - i - 1) / 4000)
  }
  return buffer
}

// Generate one finite track so a pause can resume at the same film time.
function trainTrack(context: AudioContext, leaving: boolean, duration: number) {
  const shot = leaving ? departureShot : openingShot
  const rate = 24000
  const track = context.createBuffer(1, duration * rate, rate)
  const samples = track.getChannelData(0)
  let low = 0, mid = 0, air = 0, whistle = 0
  for (let i = 0; i < samples.length; i++) {
    const noise = Math.random() * 2 - 1
    low += .027 * (noise - low)
    mid += .17 * (noise - mid)
    air += .45 * (noise - air)
    // The rolling sound continues between the slower exhaust strokes.
    const t = i / rate
    const phase = leaving ? -departureShot(t).offset / 3.2 % 1 : t / .48 % 1
    const puff = Math.min(1, phase * 10) * Math.exp(-phase * 4.3)
    const roll = leaving ? Math.min(1, .14 + t / 4) : 1
    let sample = roll * (low * .9 + mid * .13) + puff * (.56 * mid + .33 * (air - mid))
    if (leaving && t < 2.45) {
      // A steam release, then a short, breathy two-tone whistle before the pass.
      const rise = Math.min(1, Math.max(0, (t - .24) / .16))
      const tail = Math.min(1, (2.45 - t) / .92)
      whistle += 2 * Math.PI * (304 + 12 * rise + 1.6 * Math.sin(24 * t) - 18 * (1 - tail)) / rate
      sample += .45 * (air - low) * Math.exp(-1.6 * t) +
        rise * tail * (.21 * Math.sin(whistle) + .13 * Math.sin(1.192 * whistle) + .06 * Math.sin(2.01 * whistle))
    }
    samples[i] = sample
  }
  // Space pairs of impacts by distance to follow either braking or acceleration.
  const origin = shot(0).offset
  const peak = leaving ? departureShot(duration).speed : openingShot(0).speed
  let next = .42, rear = false
  for (let start = 0; start < samples.length; start += rate / 100) {
    const { offset, speed } = shot(start / rate)
    if (origin - offset < next) continue
    const weight = (rear ? .76 : 1) * Math.sqrt(speed / peak)
    next += rear ? 2.05 : .65
    rear = !rear
    // A low knock and a shorter metallic ring that carries on small speakers.
    for (let i = 0; i < rate * .2 && start + i < samples.length; i++) {
      const t = i / rate
      const angle = 2 * Math.PI * t
      const knock = .47 * Math.sin(92 * angle) * Math.exp(-t * 29)
      const ring = (.2 * Math.sin(443 * angle) + .13 * Math.sin(927 * angle)) * Math.exp(-t * 52)
      samples[start + i] += weight * (knock + ring)
    }
  }
  return track
}

/**
 * Prepare one finite rail track. Update with visible seconds and call silence on
 * mute, skip or hide. The next update resumes from picture time on the same device.
 */
export function trainSound(context: AudioContext, direction: 'arrival' | 'departure') {
  const leaving = direction === 'departure'
  const duration = leaving ? departureDuration : openingDuration
  const track = trainTrack(context, leaving, duration)
  let playing: { source: AudioBufferSourceNode; level: GainNode; start: number } | undefined

  function silence() {
    if (!playing) return
    const now = context.currentTime
    playing.level.gain.setTargetAtTime(0, now, .006)
    playing.source.stop(now + .05)
    playing = undefined
  }

  function update(seconds: number) {
    if (context.state !== 'running' || seconds < 0 || seconds >= duration) return silence()
    // Rejoin a slow renderer if it dropped visible time during a long stall.
    if (leaving && playing && Math.abs(context.currentTime - playing.start - seconds) > .25) silence()
    if (!playing) {
      const source = context.createBufferSource()
      const level = context.createGain()
      source.buffer = track
      level.gain.value = 0
      source.connect(level).connect(context.destination)
      source.onended = () => level.disconnect()
      source.start(0, seconds)
      playing = { source, level, start: context.currentTime - seconds }
    }
    const distance = Math.min(1, Math.abs(seconds - crossing) / 2)
    const fade = Math.min(1, (duration - seconds) / (leaving ? 3.1 : .55))
    const volume = leaving ? .23 + .23 * distance : .07 + .33 * distance
    playing.level.gain.setTargetAtTime(volume * fade, context.currentTime, .04)
  }
  return { update, silence }
}
