/** @file Exercises stereo placement, voice limits and replay boundaries in the procedural combat mixer. */

import { afterEach, expect, test, vi } from 'vitest'
import { battleSound } from '../../src/presentation/battleSound'
import { home } from '../../src/presentation/view'
import { createRun, rules, ticksPerSecond, type BattleEvent, type Group } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { finalDefeat } from '../../src/presentation/waveShot'

afterEach(() => vi.unstubAllGlobals())

function device() {
  const parameter = () => ({ value: 0, setTargetAtTime: vi.fn() })
  const connect = (next: unknown) => next
  const source = () => ({
    connect, start: vi.fn(), stop: vi.fn(), playbackRate: parameter(),
    buffer: null as AudioBuffer | null, loop: false, onended: () => {},
  })
  const voices: ReturnType<typeof source>[] = []
  const pans: ReturnType<typeof parameter>[] = []
  const gains: ReturnType<typeof parameter>[] = []
  const clips: Float32Array[] = []
  const context = {
    currentTime: 0, state: 'running',
    createBuffer(_channels: number, length: number, rate: number) {
      const samples = new Float32Array(length)
      clips.push(samples)
      return { duration: length / rate, getChannelData: () => samples }
    },
    createWaveShaper() { return { connect } },
    createBufferSource() {
      const node = source()
      voices.push(node)
      return node
    },
    createStereoPanner() {
      const pan = parameter()
      pans.push(pan)
      return { connect, pan, disconnect: vi.fn() }
    },
    createGain() {
      const gain = parameter()
      gains.push(gain)
      return { connect, gain }
    },
  } as unknown as AudioContext
  return { context, voices, pans, gains, clips }
}

function event(id: number, tick: number, kind: BattleEvent['kind'] = 'gun'): BattleEvent {
  return { id, tick, kind, from: { x: 16, y: 1, z: 0 }, to: { x: -12, y: 0, z: 0 } }
}

test('muted and unavailable devices are silent, and enabling a shared device synthesizes each clip once', async () => {
  const { context, clips, voices } = device()
  vi.stubGlobal('AudioContext', undefined)
  const sound = battleSound()
  sound.update(createRun(), home)
  expect(await sound.enable()).toBe(false)
  expect(await sound.enable(context)).toBe(true)
  expect(await sound.enable(context)).toBe(true)
  expect(voices).toHaveLength(0)
  expect(clips).toHaveLength(19)
  for (const clip of clips) {
    expect(clip.every(value => Number.isFinite(value) && Math.abs(value) <= 1)).toBe(true)
    expect(clip.some(value => Math.abs(value) > .3)).toBe(true)
  }
})

test.each(['gun', 'burst', 'shell'] as const)('AP adds brief bass to %s in the same limited voice', async kind => {
  const { context, voices } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  run.events.push(event(1, ++run.tick, kind))
  sound.update(run, home)
  run.events.push({ ...event(2, ++run.tick, kind), ap: true })
  sound.update(run, home)
  expect(voices).toHaveLength(1)
  Object.assign(context, { currentTime: 1 })
  run.events.push({ ...event(3, ++run.tick, kind), ap: true })
  sound.update(run, home)
  expect(voices).toHaveLength(2)
  const [regular, ap] = voices.map(v => v.buffer!.getChannelData(0))
  // Check for a low pulse over the first 100 ms, leaving later hits and echoes intact.
  const pulse = ap.subarray(0, 2400).reduce((sum, sample, i) =>
    sum + (sample - regular[i]) * Math.sin(2 * Math.PI * 80 * i / 24000), 0)
  expect(pulse / 2400).toBeGreaterThan(.04)
  expect(ap.subarray(3600).every((sample, i) => sample === regular[3600 + i])).toBe(true)
  Object.assign(context, { state: 'suspended' })
  run.events.push({ ...event(4, ++run.tick, kind), ap: true })
  sound.update(run, home)
  expect(voices[1].stop).toHaveBeenCalledOnce()
  Object.assign(context, { state: 'running', currentTime: 2 })
  sound.update(run, home)
  expect(voices).toHaveLength(2)
})

test('one warning sounds on crossing the raid boundary and never restarts after silence or retry', async () => {
  const { context, voices } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  run.tick = 5
  run.air = { impactTick: 2 + rules.airWarningSeconds * ticksPerSecond, targets: ['store'], covered: [], blackout: false }
  sound.update(run, home)
  sound.update(run, home)
  expect(voices).toHaveLength(1)
  expect(voices[0].loop).toBe(false)
  sound.silence()
  sound.update(run, home)
  sound.update({ ...run }, home)
  expect(voices).toHaveLength(1)
  expect(voices[0].stop).toHaveBeenCalledOnce()
})

test('engine loops share one voice per class, pan on camera turns and end with the pass or the last vehicle', async () => {
  const { context, voices, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  run.tick = 61 // The aircraft is audible before the drops start.
  run.air = { impactTick: 100, targets: ['store', 'depot'], covered: [], blackout: false }
  run.groups = (['truck', 'tank', 'car', 'truck'] as const).map((vehicle, i): Group => ({
    id: i + 1, lane: 0, progress: .35, variant: 'line', vehicle, health: 1, maxHealth: 1, facing: 0,
    lastShot: -100, lastHit: -100, entered: 0, travelTicks: 210,
  }))
  sound.update(run, home)
  run.tick++
  sound.update(run, { ...home, turn: 2 })
  expect(voices).toHaveLength(4)
  expect(voices.every(v => v.loop)).toBe(true)
  expect(pans[0].setTargetAtTime.mock.calls[0][0]).toBeCloseTo(-pans[0].setTargetAtTime.mock.calls[1][0])
  run.tick = 161
  run.air = null
  run.groups = []
  sound.update(run, home)
  for (const voice of voices) expect(voice.stop).toHaveBeenCalledOnce()
})

test('camera turns reverse the stereo image and historical events stay silent after mute and retry', async () => {
  const { context, voices, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  run.events.push(event(1, ++run.tick))
  sound.update(run, home)
  sound.update(run, home)
  run.events.push(event(2, ++run.tick, 'return'))
  sound.update(run, { ...home, turn: 2 })
  expect(voices).toHaveLength(2)
  expect(pans[0].value).toBeGreaterThan(0)
  expect(pans[1].value).toBeCloseTo(-pans[0].value)
  sound.silence()
  sound.silence()
  for (const voice of voices) expect(voice.stop).toHaveBeenCalledTimes(1)
  run.events.push(event(3, ++run.tick, 'bomb'))
  sound.update(run, home)
  sound.update({ ...run }, home)
  expect(voices).toHaveLength(2)
})

test('one Stuka siren winds up with the pair and falls away as the wingman pulls up', async () => {
  const { context, voices, gains, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  run.raid = { x: 0, z: 0, impactTick: 41 }
  sound.update(run, home)
  expect(voices).toHaveLength(0)
  run.tick = 1
  sound.update(run, home)
  expect(voices).toHaveLength(1)
  const siren = voices[0]
  expect(siren.loop).toBe(true)
  const pitch = siren.playbackRate.setTargetAtTime.mock.calls
  const volume = gains.at(-1)!.setTargetAtTime.mock.calls
  run.tick = 21
  sound.update(run, home)
  expect(voices).toHaveLength(2)
  expect(voices[1].buffer).not.toBe(siren.buffer)
  expect(pitch[1][0]).toBeGreaterThan(siren.playbackRate.value * 1.8)
  expect(volume[1][0]).toBeGreaterThan(volume[0][0] * 3)
  run.tick = 26
  sound.update(run, home)
  expect(pans[0].value).toBeGreaterThan(0)
  expect(pans[0].setTargetAtTime.mock.calls.at(-1)![0]).toBeLessThan(0)
  expect(pitch[2][0]).toBeLessThan(pitch[1][0])
  expect(volume[2][0]).toBeLessThan(volume[1][0])
  run.tick = 28
  sound.update(run, home)
  expect(siren.stop).toHaveBeenCalledOnce()
  expect(voices[1].stop).not.toHaveBeenCalled()
  expect(voices).toHaveLength(2)
})

test('muting cuts the dive and rejoining samples its current pitch without a second windup', async () => {
  const { context, voices } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  run.raid = { x: 0, z: 0, impactTick: 40 }
  sound.update(run, home)
  sound.silence()
  expect(voices[0].stop).toHaveBeenCalledOnce()
  run.tick = 12
  sound.update(run, home)
  expect(voices).toHaveLength(2)
  expect(voices[1].buffer).toBe(voices[0].buffer)
  expect(voices[1].playbackRate.value).toBeGreaterThan(voices[0].playbackRate.value)
  sound.update(createRun(), home)
  expect(voices[1].stop).toHaveBeenCalledOnce()
})

test('the support pair shares one descending, swelling whistle from first release to impact', async () => {
  const { context, voices, gains, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  run.raid = { x: -12, z: 0, impactTick: 40 }
  run.tick = 13
  sound.update(run, home)
  expect(voices).toHaveLength(1) // Dive siren only.
  run.tick = 14
  sound.update(run, home)
  expect(voices).toHaveLength(2)
  const whistle = voices[1]
  expect(whistle.loop).toBe(true)
  const start = whistle.playbackRate.value
  const volume = gains.at(-1)!.setTargetAtTime.mock.calls
  run.tick = 39 // Skip past the second release as a slow frame might.
  sound.update(run, { ...home, turn: 2 })
  expect(voices).toHaveLength(2)
  expect(pans[1].setTargetAtTime.mock.calls.at(-1)![0]).toBeCloseTo(-pans[1].value)
  expect(whistle.playbackRate.setTargetAtTime.mock.calls.at(-1)![0]).toBeLessThan(start * .55)
  expect(volume.at(-1)![0]).toBeGreaterThan(volume[0][0] * 2)
  run.tick++
  run.raid = null
  sound.update(run, home)
  expect(whistle.stop).toHaveBeenCalledOnce()
})

test('only exposed sites whistle and late coverage cuts the sound while the aircraft continues', async () => {
  const { context, voices } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  run.air = { impactTick: 200, targets: ['store', 'depot'], covered: ['store'], blackout: true }
  run.tick = 175
  sound.update(run, home)
  expect(voices).toHaveLength(1) // Aircraft engine.
  run.tick++
  sound.update(run, home)
  expect(voices).toHaveLength(2)
  expect(voices[1].loop).toBe(true)
  run.tick++
  run.air.covered.push('depot')
  sound.update(run, home)
  expect(voices[1].stop).toHaveBeenCalledOnce()
  expect(voices[0].stop).not.toHaveBeenCalled()
  run.tick++
  sound.update(run, home)
  expect(voices).toHaveLength(2)
})

test('overlapping passes share a whistle and resume at the current pitch without replaying the start', async () => {
  const { context, voices } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  run.raid = { x: 8, z: -6, impactTick: 100 }
  run.air = { impactTick: 105, targets: ['depot', 'store'], covered: [], blackout: false }
  run.tick = 73
  sound.update(run, home)
  run.tick++
  sound.update(run, home)
  run.tick = 84
  sound.update(run, home)
  expect(voices).toHaveLength(3) // One siren, one hostile engine and one shared whistle.
  const initial = voices[2]
  sound.silence()
  for (const voice of voices) expect(voice.stop).toHaveBeenCalledOnce()
  run.tick = 99
  sound.update(run, home)
  expect(voices).toHaveLength(5)
  const whistle = voices.slice(3).find(v => v.buffer === initial.buffer)!
  expect(whistle.playbackRate.value).toBeLessThan(initial.playbackRate.value * .55)
  run.raid = null
  run.tick++
  sound.update(run, home)
  expect(whistle.stop).not.toHaveBeenCalled()
  run.tick = 105
  sound.update(run, home)
  expect(whistle.stop).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(5)
})

test('slow frames drop old hits and a crowd shares a bounded channel alongside a support drop', async () => {
  const { context, voices, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  run.events.push(event(1, 1))
  run.tick = 34
  run.raid = { x: -12, z: 0, impactTick: 60 }
  sound.update(run, home)
  expect(voices).toHaveLength(2)
  expect(voices.every(voice => voice.loop)).toBe(true)
  for (let i = 1; i < 9; i++) {
    run.tick += 3
    Object.assign(context, { currentTime: i * .06 })
    run.events.push(event(i * 2, run.tick), event(i * 2 + 1, run.tick, 'burst'))
    sound.update(run, home)
  }
  expect(voices).toHaveLength(6)
  const pitch = voices[1].playbackRate.setTargetAtTime.mock.calls
  expect(pitch.at(-1)![0]).toBeLessThan(pitch[0][0])
  run.tick = 60
  run.raid = null
  run.events.push(event(20, run.tick, 'bomb'))
  sound.update(run, home)
  expect(voices[0].stop).toHaveBeenCalledOnce()
  expect(voices[1].stop).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(7)
  expect(pans.at(-1)!.value).toBeLessThan(0)
})

test('the first Soldier wave opens with a cry and keeps a distinct ending at normal and triple speed', async () => {
  for (const speed of [1, 3] as const) {
    const { context, voices } = device()
    const sound = battleSound()
    await sound.enable(context)
    const game = new Session()
    for (const id of ['store', 'depot']) {
      game.order({ kind: 'occupy', id })
      game.order({ kind: 'capacity', id })
    }
    game.speed = speed
    game.toggle()
    const { run } = game
    const calls: number[] = []
    let firstFall = 0
    sound.update(run, home)
    while (!run.cleared && run.tick < 65 * ticksPerSecond) {
      game.advance(1000 / ticksPerSecond / speed)
      if (!firstFall && run.fallen.length) firstFall = run.tick
      Object.assign(context, { currentTime: run.tick / ticksPerSecond / speed })
      const start = voices.length
      sound.update(run, home, true, finalDefeat(run, 0))
      for (const source of voices.slice(start)) {
        if ([.71, .43, .56].includes(source.buffer!.duration)) calls.push(run.tick)
        source.onended()
      }
    }
    expect(calls[0]).toBe(firstFall)
    expect(calls).toHaveLength(speed === 1 ? 2 : 1)
    expect(voices.filter(v => v.buffer!.duration === 2.45)).toHaveLength(1)
  }
})

function fallen(id: number, fellAt: number, lane = 0) {
  return {
    id, fellAt, lane, progress: .05, variant: 'line' as const, health: 0, maxHealth: 4, facing: 0,
    lastShot: -100, lastHit: 0, entered: 0, travelTicks: 210,
  }
}

test('only the latest fresh fall can sound and a pause never replays it', async () => {
  const { context, voices, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  run.fallen.push(fallen(1, 1))
  run.tick = 7
  sound.update(run, home)
  expect(voices).toHaveLength(0)
  run.fallen.push(fallen(2, 8), fallen(3, 9, 1))
  run.tick = 10
  sound.update(run, home)
  expect(voices).toHaveLength(1)
  expect(pans[0].value).toBeGreaterThan(0)
  sound.silence()
  Object.assign(context, { currentTime: 9 })
  run.tick++
  sound.update(run, home)
  expect(voices).toHaveLength(1)
})

test('infantry calls rotate, respect seven real seconds and give way to a single wave cue', async () => {
  const { context, voices } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  function fall(id: number, time: number, calls = true, clear = false) {
    Object.assign(context, { currentTime: time })
    run.fallen.push(fallen(id, ++run.tick))
    sound.update(run, home, calls, clear ? { ...home, kind: 'infantry' } : undefined)
  }
  fall(1, 1)
  expect(voices).toHaveLength(1)
  expect(voices[0].buffer!.duration).toBe(.71)
  voices[0].onended()
  fall(2, 7.9)
  expect(voices).toHaveLength(1)
  fall(4, 8)
  voices[1].onended()
  fall(5, 15, false)
  expect(voices).toHaveLength(2)
  fall(6, 16)
  expect(new Set(voices.map(v => v.buffer)).size).toBe(3)
  fall(7, 16.3, true, true)
  sound.update(run, home, true, { ...home, kind: 'infantry' })
  expect(voices[2].stop).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(4)
  sound.silence()
  sound.update(run, home, true, { ...home, kind: 'infantry' })
  expect(voices).toHaveLength(4)
})

test('the last infantry voice obeys the reaction setting while metal replaces the ordinary wreck sound', async () => {
  const { context, voices, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  const foot = { x: 7, z: 0, kind: 'infantry' as const }
  run.tick++
  sound.update(run, home, false, foot)
  expect(voices).toHaveLength(0)
  for (let i = 0; i < 2; i++) {
    run.tick++
    sound.update(run, home, true, foot)
    voices[i].onended()
  }
  run.events.push({ ...event(1, ++run.tick, 'bomb'), cause: 'wreck' })
  sound.update(run, home, false, { x: -7, z: 0, kind: 'vehicle' })
  expect(voices).toHaveLength(3)
  expect(new Set(voices.map(v => v.buffer)).size).toBe(3)
  expect(voices.every(v => v.buffer!.getChannelData(0).length > 2 * 24000)).toBe(true)
  expect(pans[2].value).toBeCloseTo(-pans[0].value)
  voices[2].onended()
  run.events.push({ ...event(2, ++run.tick, 'bomb'), cause: 'wreck' })
  sound.update(run, home)
  expect(voices[3].buffer).toBe(voices[2].buffer)
  expect(voices[3].playbackRate.value).toBeGreaterThan(voices[2].playbackRate.value)
})
