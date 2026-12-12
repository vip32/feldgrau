/** @file Exercises stereo placement, voice limits and replay boundaries in the procedural combat mixer. */

import { afterEach, expect, test, vi } from 'vitest'
import { battleSound } from '../../src/presentation/battleSound'
import { home } from '../../src/presentation/view'
import { createRun, type BattleEvent } from '../../src/simulation/run'

afterEach(() => vi.unstubAllGlobals())

function device() {
  const parameter = () => ({ value: 0, setTargetAtTime: vi.fn() })
  const connect = (next: unknown) => next
  const source = () => ({
    connect, start: vi.fn(), stop: vi.fn(), playbackRate: parameter(),
    loop: false, onended: () => {},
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
  expect(clips).toHaveLength(7)
  for (const clip of clips) {
    expect(clip.every(value => Number.isFinite(value) && Math.abs(value) <= 1)).toBe(true)
    expect(clip.some(value => Math.abs(value) > .3)).toBe(true)
  }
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
