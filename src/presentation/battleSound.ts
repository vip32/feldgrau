/** @file Synthesizes the yard firefight and plays a bounded stereo mix of recent mission events. */

import { rules, ticksPerSecond, type BattleEvent, type Run } from '../simulation/run'
import { groupPosition, positions } from '../content/field'
import type { Vehicle } from '../content/escalation'
import type { Defeat } from './waveShot'
import { finaleClip, reactionClip } from './reactionSound'
import { emergence, forecastColumn, roadPoint } from './roadMotion'
import { hostilePose } from './airRaid'
import {
  hostileDropSeconds, supportDropSeconds, supportFlight, supportLeadSeconds, supportPullUpSeconds, supportStaggerSeconds,
} from './flight'
import { bearing, clamp, quarter, type Point, type View } from './view'

type Engine = Vehicle | 'air'
const reactions = ['cry', 'gasp', 'groan'] as const
const reactionInterval = 7 // Audio seconds, independent of mission speed.
type Cue = BattleEvent['kind'] | 'incoming' | 'dive' | 'siren' | 'engine' | 'wail' | 'rasp' | 'crash' | typeof reactions[number]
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

// Keep the attack and its echoes in one voice. The octave carries on smaller speakers.
function apAccent(context: AudioContext, regular: AudioBuffer) {
  const samples = regular.getChannelData(0)
  const buffer = context.createBuffer(1, samples.length, rate)
  const data = buffer.getChannelData(0)
  data.set(samples)
  for (let i = 0; i < .125 * rate; i++) {
    const t = i / rate
    const phase = tau * 80 * t
    const pulse = .38 * (Math.sin(phase) + .36 * Math.sin(2 * phase))
    const envelope = Math.min(1, t * 250) * (1 - t * 8) ** 2
    data[i] += pulse * envelope * (1 - data[i] ** 2)
  }
  return buffer
}

// A wavering high note with a fainter overtone and a rush of air. Integer
// cycles meet at the loop seam even when the player changes mission speed.
function whistle(context: AudioContext) {
  const buffer = context.createBuffer(1, rate, rate)
  const data = buffer.getChannelData(0)
  let air = 0
  for (let i = 0; i < rate; i++) {
    air += .35 * (Math.random() * 2 - 1 - air)
    const a = i * tau / rate
    const phase = 830 * a + 1.3 * Math.sin(7 * a) + .36 * Math.sin(19 * a)
    const tone = Math.sin(phase) + .21 * Math.sin(2 * phase + 5 * a)
    const breath = air * Math.min(1, i / 300, (rate - i) / 300)
    data[i] = Math.tanh(.68 * tone + .48 * breath)
  }
  return buffer
}

// Two slightly detuned rotors beat against each other. The lower register and
// rough harmonics leave the thin, descending bomb whistle audible above them.
function diveSiren(context: AudioContext) {
  const buffer = context.createBuffer(1, rate, rate)
  const data = buffer.getChannelData(0)
  function rotor(phase: number) {
    return Math.sin(phase) + .42 * Math.sin(2 * phase) + .27 * Math.sin(3 * phase) + .31 * Math.sin(phase / 2)
  }
  for (let i = 0; i < rate; i++) {
    const a = i * tau / rate
    const lead = rotor(420 * a + .78 * Math.sin(6 * a))
    const wing = rotor(434 * a + .63 * Math.sin(5 * a))
    data[i] = Math.tanh(.94 * lead + .56 * wing) * (.92 + .08 * Math.cos(35 * a))
  }
  return buffer
}

function siren(context: AudioContext) {
  const buffer = context.createBuffer(1, rate * 2, rate)
  const data = buffer.getChannelData(0)
  let phase = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const envelope = Math.sin(t * Math.PI / 2)
    phase += (276 + 218 * envelope) * tau / rate
    const twin = Math.sin(phase) + .61 * Math.sin(phase * 1.26) + .23 * Math.sin(phase * 2.01)
    data[i] = Math.tanh(twin) * envelope
  }
  return buffer
}

// Integer harmonics meet at the loop seam. Rate changes distinguish the engine classes.
function engine(context: AudioContext) {
  const buffer = context.createBuffer(1, rate, rate)
  const data = buffer.getChannelData(0)
  let rumble = 0
  for (let i = 0; i < rate; i++) {
    const t = tau * i / rate
    const phase = 71 * t + .5 * Math.sin(3 * t)
    const piston = Math.sin(phase) + .51 * Math.sin(phase * 2) + .32 * Math.sin(phase * 4)
    rumble += .13 * (Math.random() * 2 - 1 - rumble)
    const gravel = rumble * Math.min(1, i / 120, (rate - i) / 120)
    data[i] = Math.tanh((piston + 1.64 * gravel) * (.59 + .25 * Math.sin(12 * t)))
  }
  return buffer
}

const levels = { gun: .22, burst: .19, return: .145, shell: .27, breach: .24, bomb: .44, incoming: .21,
  siren: .16, dive: .25, engine: .125, gasp: .23, cry: .26, groan: .22, wail: .38, rasp: .4, crash: .52 }
const channels = { gun: 0, burst: 0, return: 1, shell: 2, breach: 3, bomb: 4, incoming: 5, siren: 6, engine: 7, gasp: 8, cry: 8, groan: 8,
  wail: 9, rasp: 9, crash: 9, dive: 10 }
const limits = [4, 3, 2, 1, 1, 1, 1, 4, 1, 1, 1]
const spacing = [.043, .06, .105, .2, .2, 0, 0, 0, 0, 0, 0]
const rates = { truck: 1, car: 1.44, tank: .72, air: 2.08 }

function stereoPan(dx: number, dz: number, view: View) {
  const angle = bearing + view.turn * quarter
  const across = Math.cos(angle) * dx - Math.sin(angle) * dz
  return clamp(across * view.zoom / 34, -.86, .86)
}

function mix(context: AudioContext) {
  // A soft ceiling keeps room for the flyover and speech during crowded waves.
  const ceiling = context.createWaveShaper()
  ceiling.curve = Float32Array.from({ length: 1025 }, (_, i) => .58 * Math.tanh((i / 512 - 1) / .58))
  const bus = context.createGain()
  ceiling.connect(bus)
  bus.connect(context.destination)
  let ducked = false
  function dialogue(speaking: boolean) {
    if (ducked === speaking) return
    ducked = speaking
    bus.gain.setTargetAtTime(speaking ? .43 : 1, context.currentTime, speaking ? .05 : .25)
  }
  const clips = new Map<Cue, AudioBuffer>()
  for (const cue of Object.keys(levels) as Cue[]) {
    clips.set(cue, cue === 'incoming' ? whistle(context) : cue === 'siren' ? siren(context)
      : cue === 'dive' ? diveSiren(context) : cue === 'engine' ? engine(context)
      : cue === 'wail' || cue === 'rasp' || cue === 'crash' ? finaleClip(context, cue)
      : cue === 'gasp' || cue === 'cry' || cue === 'groan' ? reactionClip(context, cue) : percussion(context, cue))
  }
  const apClips = new Map<Cue, AudioBuffer>()
  for (const cue of ['gun', 'burst', 'shell'] as const) apClips.set(cue, apAccent(context, clips.get(cue)!))
  const last = limits.map(() => -Infinity)
  type Voice = { source: AudioBufferSourceNode; level: GainNode; stereo: StereoPannerNode; release: () => void }
  const active = limits.map(() => new Set<Voice>())
  function play(cue: Cue, p: Point, view: View, variation: number, variant?: 'wreck' | 'ap') {
    const shortCrash = variant === 'wreck'
    const channel = shortCrash ? channels.bomb : channels[cue]
    const now = context.currentTime
    const voices = active[channel]
    if (voices.size >= limits[channel] || now - last[channel] < spacing[channel]) return
    last[channel] = now
    const dx = p.x - view.x, dz = p.z - view.z
    const source = context.createBufferSource()
    const level = context.createGain()
    const stereo = context.createStereoPanner()
    source.buffer = (variant === 'ap' ? apClips.get(cue) : undefined) ?? clips.get(cue)!
    source.loop = cue === 'incoming' || cue === 'dive' || cue === 'engine'
    source.playbackRate.value = (shortCrash ? 1.65 : 1) + .075 * variation
    stereo.pan.value = stereoPan(dx, dz, view)
    level.gain.value = source.loop ? 0 : levels[cue] * (1 + variation * .08) / (1 + .013 * Math.hypot(dx, dz))
    if (shortCrash) level.gain.value *= .65
    source.connect(level).connect(stereo).connect(ceiling)
    const voice = { source, level, stereo, release() {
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
    // Give the initial impact a little room before a vocal reaction.
    if (channel === channels.cry) source.start(now + .095)
    else source.start()
    return voice
  }

  function follow(voice: Voice | undefined, cue: 'dive' | 'incoming', point: Point, view: View, pitch: number, gain: number) {
    if (!voice) {
      voice = play(cue, point, view, 0)
      if (!voice) return
      voice.source.playbackRate.value = pitch
    }
    const dx = point.x - view.x, dz = point.z - view.z
    const volume = levels[cue] * gain / (1 + .013 * Math.hypot(dx, dz))
    voice.stereo.pan.setTargetAtTime(stereoPan(dx, dz, view), context.currentTime, .036)
    voice.level.gain.setTargetAtTime(volume, context.currentTime, .026)
    voice.source.playbackRate.setTargetAtTime(pitch, context.currentTime, .03)
    return voice
  }
  let diving: Voice | undefined, falling: Voice | undefined
  function dive(target: Point, remaining: number, view: View) {
    const [lead, wing] = supportFlight(target, -remaining)
    const centre = { x: (lead.x + wing.x) / 2, z: (lead.z + wing.z) / 2 }
    // Wind up to the lead's low point, then peel away as the wingman clears it.
    const descent = Math.min(1, (supportLeadSeconds - remaining) / (supportLeadSeconds - supportPullUpSeconds))
    const climb = Math.max(0, (supportPullUpSeconds - remaining) / supportStaggerSeconds)
    const pitch = .72 + 1.02 * descent ** .85 - .72 * climb ** 1.25
    diving = follow(diving, 'dive', centre, view, pitch, (.14 + .86 * descent) * (1 - climb))
  }
  function approach({ raid, air, tick }: Run, view: View) {
    const friendly = raid ? (raid.impactTick - tick) / ticksPerSecond : Infinity
    if (raid && friendly <= supportLeadSeconds && friendly > supportPullUpSeconds - supportStaggerSeconds) {
      dive(raid, friendly, view)
    } else {
      diving?.release()
      diving = undefined
    }
    // Let the next audible impact lead a single whistle, even on a four-plane pass.
    const hostile = air ? (air.impactTick - tick) / ticksPerSecond : Infinity
    const exposed = air && hostile > 0 && hostile <= hostileDropSeconds
      ? air.targets.find(id => !air.covered.includes(id)) : undefined
    const support = friendly > 0 && friendly <= supportDropSeconds && (!exposed || friendly <= hostile)
    const point = support ? raid : exposed && positions.find(site => site.id === exposed)
    if (!point) {
      falling?.release()
      falling = undefined
      return
    }
    const progress = 1 - (support ? friendly / supportDropSeconds : hostile / hostileDropSeconds)
    falling = follow(falling, 'incoming', point, view, 1.62 - 1.1 * progress ** 1.35, .26 + .74 * progress)
  }
  const motors = new Map<Engine, Voice>()
  function motor(kind: Engine, at: Point | null, view: View, speed: number, gain = 1) {
    const active = motors.get(kind)
    if (!at) {
      active?.release()
      motors.delete(kind)
      return
    }
    const voice = active ?? play('engine', at, view, 0)
    if (!voice) return
    if (!active) motors.set(kind, voice)
    const dx = at.x - view.x, dz = at.z - view.z
    const volume = levels.engine * gain / (1 + .043 * Math.hypot(dx, dz))
    voice.stereo.pan.setTargetAtTime(stereoPan(dx, dz, view), context.currentTime, .036)
    voice.level.gain.setTargetAtTime(volume, context.currentTime, .074)
    voice.source.playbackRate.setTargetAtTime(rates[kind] * speed, context.currentTime, .092)
  }
  function traffic(run: Run, view: View, previousTick: number) {
    const incoming = forecastColumn(run)
    for (const kind of ['truck', 'car', 'tank'] as const) {
      const group = run.groups.find(g => g.vehicle === kind) ?? incoming.find(g => g.vehicle === kind)
      const slow = group?.captureUntil || (group?.slowUntil ?? 0) > run.tick
      const gain = group ? emergence(group) : 0
      motor(kind, group ? roadPoint(group) : null, view, slow ? .68 : .84 + .16 * gain, gain)
    }
    const plane = hostilePose(run, 0, false)
    motor('air', plane, view, plane ? 1 - .083 * plane.age : 1)
    if (!run.air?.targets.length) return
    const { impactTick, covered } = run.air
    const crossed = (tick: number) => previousTick < tick && tick <= run.tick && run.tick - tick <= 8
    if (crossed(impactTick - rules.airWarningSeconds * ticksPerSecond)) play('siren', view, view, 0)
    if (covered.length && (crossed(impactTick - ticksPerSecond) || crossed(impactTick - 5))) {
      const site = positions.find(s => s.id === run.posts.find(p => p.upgrade === 'aa')?.id)
      if (site) play('burst', site, view, .78)
    }
  }
  // The final defeat replaces any ordinary reaction still playing.
  let nextCall = 0, variant = 0, ending = 0
  function react(run: Run, view: View, after: number, enabled: boolean, finish?: Defeat) {
    if (finish) {
      for (const voice of active[channels.cry]) voice.release()
      if (finish.kind === 'vehicle') play('crash', finish, view, Math.sin(run.cleared))
      else if (enabled) {
        play(ending++ % 2 ? 'rasp' : 'wail', finish, view, Math.sin(run.cleared))
        nextCall = context.currentTime + reactionInterval
      }
      return
    }
    if (!enabled || context.currentTime < nextCall) return
    // Falls are chronological. Use only the newest one, never a backlog after a pause.
    const group = run.fallen.at(-1)
    if (!group || group.fellAt <= after || run.tick - group.fellAt > 5) return
    if (play(reactions[variant % reactions.length], groupPosition(group), view, Math.sin(group.id))) {
      variant++
      nextCall = context.currentTime + reactionInterval
    }
  }
  function stop() {
    diving = undefined
    falling = undefined
    motors.clear()
    for (const voices of active) for (const voice of voices) voice.release()
    last.fill(-Infinity)
  }
  return { play, approach, traffic, react, stop, dialogue }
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
  function update(run: Run, view: View, calls = true, finish?: Defeat, speaking = false) {
    if (!context || context.state !== 'running' || !mixer) return silence()
    mixer.dialogue(speaking)
    const { tick, events } = run
    if (previous === run && tick === lastTick) return
    const reset = previous !== run || tick < lastTick
    if (reset) {
      silence()
      previous = run
    } else {
      mixer.react(run, view, lastTick, calls, finish)
      // Prefer the latest hits when one slow frame covers multiple ticks.
      for (let i = events.length - 1; i >= 0; i--) {
        const { id, kind, from, to, tick: at } = events[i]
        if (id <= lastEvent || tick - at > 3) break
        // Ordinary wrecks use a tighter cut of the same crash, sharing the impact limit.
        if (events[i].cause === 'wreck') {
          if (finish?.kind !== 'vehicle') mixer.play('crash', to, view, Math.sin(id), 'wreck')
          continue
        }
        const point = kind === 'bomb' || kind === 'breach' ? to : from
        mixer.play(kind, point, view, Math.sin(id * 19.37), events[i].ap ? 'ap' : undefined)
      }
    }
    mixer.approach(run, view)
    mixer.traffic(run, view, reset ? tick : lastTick)
    lastTick = tick
    lastEvent = events.at(-1)?.id ?? -1
  }
  return { enable, silence, update }
}
