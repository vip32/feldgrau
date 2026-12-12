/** @file Synthesizes the yard firefight and plays a bounded stereo mix of recent mission events. */

import { ticksPerSecond, type BattleEvent, type Run } from '../simulation/run'
import { bearing, clamp, quarter, type Point, type View } from './view'

type Cue = BattleEvent['kind'] | 'incoming'
const rate = 24000
const tau = Math.PI * 2

// Bake the crack, low thump and scattered reflections into each clip once.
// The three short patterns use different registers and spacing so the player
// can hear both sides even when they're on the same side of the screen.
function percussion(context: AudioContext, cue: BattleEvent['kind']) {
  const boom = cue === 'bomb' || cue === 'shell' || cue === 'breach'
  const length = cue === 'bomb' ? 1.8 : boom ? .94 : .54
  const buffer = context.createBuffer(1, Math.round(length * rate), rate)
  const data = buffer.getChannelData(0)
  const pitch = cue === 'return' ? 185 : cue === 'bomb' ? 51 : cue === 'breach' ? 72 : boom ? 92 : 123
  const hits = cue === 'burst' ? [0, .076, .16] : cue === 'return' ? [0, .124]
    : cue === 'bomb' ? [0, .106, .285] : [0]
  const bendDecay = Math.exp(-95 / rate)
  const crackDecay = Math.exp(-(boom ? 28 : 90) / rate)
  const knockDecay = Math.exp(-(boom ? 12 : 37) / rate)
  const tailDecay = Math.exp(-(cue === 'bomb' ? 3.1 : boom ? 5.6 : 14) / rate)
  for (const [index, time] of hits.entries()) {
    const start = Math.round(time * rate)
    const weight = boom ? .55 ** index : 1 - index * .12
    let low = 0, mid = 0, high = 0
    let bend = 1, attack = 1, punch = 1, decay = 1
    for (let i = start; i < data.length; i++) {
      const t = (i - start) / rate
      const noise = Math.random() * 2 - 1
      low += .027 * (noise - low)
      mid += .18 * (noise - mid)
      high += .64 * (noise - high)
      const phase = tau * (pitch * (1 - index * .06) * t + 2.4 * (1 - bend))
      const body = Math.sin(phase) + .36 * Math.sin(phase * 2.05)
      const crack = (high - mid + noise * .28) * 2.4 * attack
      const knock = (.57 * body + 2 * mid) * punch
      const tail = (boom ? 3.2 * low + .39 * mid : .76 * mid + .07 * high) * decay
      data[i] += weight * Math.min(1, t * 1700) * (crack + knock + tail)
      bend *= bendDecay
      attack *= crackDecay
      punch *= knockDecay
      decay *= tailDecay
    }
  }
  // Two fading echoes from the sides of the yard.
  for (let i = data.length - 1; i >= 0; i--) {
    const echo = (data[i - 991] ?? 0) * .23 + (data[i - 3041] ?? 0) * .12
    data[i] = Math.tanh(data[i] + echo) * Math.min(1, (data.length - i - 1) / 400)
  }
  return buffer
}

// Loop a low, breathy whistle. The remaining mission ticks drive its pitch
// even when the player changes simulation speed during a pass.
function whistle(context: AudioContext) {
  const buffer = context.createBuffer(1, rate, rate)
  const data = buffer.getChannelData(0)
  let air = 0
  for (let i = 0; i < rate; i++) {
    air += .14 * (Math.random() * 2 - 1 - air)
    const a = i * tau / rate
    const tone = Math.sin(530 * a + .8 * Math.sin(9 * a)) + .44 * Math.sin(1065 * a)
    data[i] = Math.tanh(.34 * tone + air * Math.min(1, i / 300, (rate - i) / 300))
  }
  return buffer
}

const levels = { gun: .22, burst: .19, return: .145, shell: .27, breach: .24, bomb: .44, incoming: .14 }
const channels = { gun: 0, burst: 0, return: 1, shell: 2, breach: 3, bomb: 4, incoming: 5 }
const limits = [4, 3, 2, 1, 1, 1]
const spacing = [.043, .06, .105, .2, .2, 0]

function mix(context: AudioContext) {
  // A soft ceiling keeps room for the flyover and speech during crowded waves.
  const ceiling = context.createWaveShaper()
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => .58 * Math.tanh((i / 512 - 1) / .58))
  ceiling.connect(context.destination)
  const clips = new Map<Cue, AudioBuffer>()
  for (const cue of Object.keys(levels) as Cue[]) {
    clips.set(cue, cue === 'incoming' ? whistle(context) : percussion(context, cue))
  }
  const last = limits.map(() => -Infinity)
  type Voice = { source: AudioBufferSourceNode; release: () => void }
  const active = limits.map(() => new Set<Voice>())
  function play(cue: Cue, p: Point, view: View, variation: number) {
    const channel = channels[cue]
    const now = context.currentTime
    const voices = active[channel]
    if (voices.size >= limits[channel] || now - last[channel] < spacing[channel]) return
    last[channel] = now
    const angle = bearing + view.turn * quarter
    const dx = p.x - view.x, dz = p.z - view.z
    const across = Math.cos(angle) * dx - Math.sin(angle) * dz
    const source = context.createBufferSource()
    const level = context.createGain()
    const stereo = context.createStereoPanner()
    source.buffer = clips.get(cue)!
    source.loop = cue === 'incoming'
    source.playbackRate.value = 1 + .075 * variation
    stereo.pan.value = clamp(across * view.zoom / 34, -.86, .86)
    level.gain.value = levels[cue] * (1 + variation * .08) / (1 + .013 * Math.hypot(dx, dz))
    source.connect(level).connect(stereo).connect(ceiling)
    const voice = { source, release() {
      // Avoid cutting through a waveform on mute, impact, tab hide or retry.
      level.gain.setTargetAtTime(0, context.currentTime, .004)
      source.stop(context.currentTime + .025)
      voices.delete(voice)
    } }
    source.onended = () => {
      voices.delete(voice)
      stereo.disconnect()
    }
    voices.add(voice)
    source.start()
    return voice
  }

  let warning: Voice | undefined
  function approach(raid: Run['raid'], tick: number, view: View) {
    if (!raid) {
      warning?.release()
      warning = undefined
      return
    }
    warning ??= play('incoming', raid, view, 0)
    const remaining = clamp((raid.impactTick - tick) / ticksPerSecond, 0, 2)
    warning?.source.playbackRate.setTargetAtTime(.56 + .48 * remaining, context.currentTime, .036)
  }
  function stop() {
    warning = undefined
    for (const voices of active) for (const voice of voices) voice.release()
    last.fill(-Infinity)
  }
  return { play, approach, stop }
}

/**
 * Create a silent mixer. Call enable from an audio gesture, optionally passing
 * the flyover's live context to share its device. Enable returns false on failure.
 * Update with the committed run and camera while playing. Silence stops every
 * voice and drops the event backlog on pause, mute or tab hide.
 */
export function battleSound() {
  let context: AudioContext | undefined
  let mixer: ReturnType<typeof mix> | undefined
  let previous: Run | undefined
  let lastTick = -1, lastEvent = -1

  async function enable(shared?: AudioContext) {
    try {
      if (!context || context.state === 'closed') {
        context = shared ?? new AudioContext()
        mixer = undefined
      }
      if (context.state !== 'running') await context.resume()
      if (context.state !== 'running') return false
      mixer ??= mix(context)
      return true
    } catch { return false }
  }
  function silence() {
    if (previous) mixer?.stop()
    previous = undefined
  }
  function update(run: Run, view: View) {
    if (!context || context.state !== 'running' || !mixer) return silence()
    const { tick, events, raid } = run
    if (previous === run && tick === lastTick) return
    if (previous !== run || tick < lastTick) {
      silence()
      previous = run
    } else {
      // Prefer the latest hits when one slow frame covers multiple ticks.
      for (let i = events.length - 1; i >= 0; i--) {
        const { id, kind, from, to, tick: at } = events[i]
        if (id <= lastEvent || tick - at > 3) break
        const point = kind === 'bomb' || kind === 'breach' ? to : from
        mixer.play(kind, point, view, Math.sin(id * 19.37))
      }
    }
    mixer.approach(raid, tick, view)
    lastTick = tick
    lastEvent = events.at(-1)?.id ?? -1
  }
  return { enable, silence, update }
}
