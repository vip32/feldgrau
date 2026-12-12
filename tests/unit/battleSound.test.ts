/** @file Exercises stereo placement, voice limits and replay boundaries in the procedural combat mixer. */

import { afterEach, expect, test, vi } from 'vitest'
import { battleSound } from '../../src/presentation/battleSound'
import { home } from '../../src/presentation/view'
import { createRun, rules, ticksPerSecond, type BattleEvent, type Group } from '../../src/simulation/run'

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
  const clips: Float32Array[] = []
  const context = {
    currentTime: 0, state: 'running',
    createBuffer(_channels: number, length: number) {
      const samples = new Float32Array(length)
      clips.push(samples)
      return { getChannelData: () => samples }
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
    createGain() { return { connect, gain: parameter() } },
  } as unknown as AudioContext
  return { context, voices, pans, clips }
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
  expect(clips).toHaveLength(15)
  for (const clip of clips) {
    expect(clip.every(value => Number.isFinite(value) && Math.abs(value) <= 1)).toBe(true)
    expect(clip.some(value => Math.abs(value) > .3)).toBe(true)
  }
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
  run.tick = 81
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

test('slow frames drop old hits, a crowd shares a bounded channel and the raid cue ends on impact', async () => {
  const { context, voices, pans } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  run.events.push(event(1, 1))
  run.tick = 20
  run.raid = { x: -12, z: 0, impactTick: 60 }
  sound.update(run, home)
  expect(voices).toHaveLength(1)
  expect(voices[0].loop).toBe(true)
  for (let i = 1; i < 10; i++) {
    run.tick += 3
    Object.assign(context, { currentTime: i * .06 })
    run.events.push(event(i * 2, run.tick), event(i * 2 + 1, run.tick, 'burst'))
    sound.update(run, home)
  }
  expect(voices).toHaveLength(5)
  const pitch = voices[0].playbackRate.setTargetAtTime.mock.calls
  expect(pitch.at(-1)![0]).toBeLessThan(pitch[0][0])
  run.tick = 60
  run.raid = null
  run.events.push(event(20, run.tick, 'bomb'))
  sound.update(run, home)
  expect(voices[0].stop).toHaveBeenCalledOnce()
  expect(voices).toHaveLength(6)
  expect(pans.at(-1)!.value).toBeLessThan(0)
})

test('infantry calls rotate, respect seven real seconds and give way to a single wave cue', async () => {
  const { context, voices } = device()
  const sound = battleSound()
  await sound.enable(context)
  const run = createRun()
  sound.update(run, home)
  function fall(id: number, time: number, calls = true, clear = false) {
    Object.assign(context, { currentTime: time })
    run.fallen.push({
      id, fellAt: ++run.tick, lane: 0, progress: .7, variant: 'line', health: 0, maxHealth: 4, facing: 0,
      lastShot: -100, lastHit: 0, entered: 0, travelTicks: 210,
    })
    sound.update(run, home, calls, clear ? { ...home, kind: 'infantry' } : undefined)
  }
  fall(1, 0)
  expect(voices).toHaveLength(0)
  fall(3, 1)
  voices[0].onended()
  fall(14, 7.9)
  expect(voices).toHaveLength(1)
  fall(25, 8)
  voices[1].onended()
  fall(36, 15, false)
  expect(voices).toHaveLength(2)
  fall(47, 16)
  expect(new Set(voices.map(v => v.buffer)).size).toBe(3)
  fall(58, 16.3, true, true)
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
