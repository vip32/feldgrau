/** @file Generates the opening and departure rail tracks and follows the visible film clock on a shared device. */

import { crossing } from './flight'
import { departureDuration, departureShot } from './departureShot'
import { openingDuration, openingShot } from './openingShot'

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
