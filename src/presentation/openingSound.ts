/** @file Synthesizes wheel joints and steam under the two engines in the train opening. */

import { engineSound } from './engineSound'
import { crossing, type engineSources } from './flight'
import { openingDuration, openingShot } from './openingShot'

// Generate one finite track so a pause can resume at the same film time.
function trainTrack(context: AudioContext) {
  const rate = 24000
  const track = context.createBuffer(1, openingDuration * rate, rate)
  const samples = track.getChannelData(0)
  let low = 0, mid = 0, air = 0
  for (let i = 0; i < samples.length; i++) {
    const noise = Math.random() * 2 - 1
    low += .027 * (noise - low)
    mid += .17 * (noise - mid)
    air += .45 * (noise - air)
    // The rolling sound continues between the slower exhaust strokes.
    const phase = i / rate % .48
    const puff = Math.min(1, phase / .05) * Math.exp(-phase * 9)
    samples[i] = low * .9 + mid * .13 + puff * (.56 * mid + .33 * (air - mid))
  }
  // Space pairs of impacts by distance so they slow as the locomotive brakes.
  const approach = openingShot(0)
  let next = .42, rear = false
  for (let start = 0; start < samples.length; start += rate / 100) {
    const { offset, speed } = openingShot(start / rate)
    if (approach.offset - offset < next) continue
    const weight = (rear ? .76 : 1) * Math.sqrt(speed / approach.speed)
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
 * Create a silent, single-use opening mixer. Call enable from a gesture and
 * check its boolean result before updating with film seconds and engine poses.
 * Silence releases the voices on mute or tab hide. The next update resumes
 * at its supplied time. Dispose permanently on skip or cut to the dossier.
 */
export function openingSound() {
  let context: AudioContext | undefined
  let engines: ReturnType<typeof engineSound> | undefined
  let track: AudioBuffer | undefined
  let train: { source: AudioBufferSourceNode; level: GainNode } | undefined
  let disposed = false

  async function enable() {
    if (disposed) return false
    try {
      context ??= new AudioContext()
      engines ??= engineSound(context)
      if (!await engines.enable() || disposed) return false
      track ??= trainTrack(context)
      return true
    } catch {
      return false
    }
  }

  function silence() {
    engines?.silence()
    if (!train || !context) return
    const now = context.currentTime
    train.level.gain.setTargetAtTime(0, now, .006)
    train.source.stop(now + .05)
    train = undefined
  }

  function update(seconds: number, sources: ReturnType<typeof engineSources>) {
    if (disposed || !track || !context || !engines) return
    if (context.state !== 'running' || seconds < 0 || seconds >= openingDuration) return silence()
    if (!train) {
      const source = context.createBufferSource()
      const level = context.createGain()
      source.buffer = track
      level.gain.value = 0
      source.connect(level).connect(context.destination)
      source.onended = () => level.disconnect()
      source.start(0, seconds)
      train = { source, level }
    }
    const distance = Math.min(1, Math.abs(seconds - crossing) / 2)
    const fade = Math.min(1, (openingDuration - seconds) / .55)
    train.level.gain.setTargetAtTime((.07 + .33 * distance) * fade, context.currentTime, .04)
    engines.update(sources)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    silence()
    if (context && context.state !== 'closed') void context.close().catch(() => {})
    track = undefined
    context = undefined
    engines = undefined
  }
  return { enable, update, silence, dispose }
}
