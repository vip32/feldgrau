/** @file Tests the adaptive score, station effects and local results without a browser or graphics device. */

import { afterEach, expect, test, vi } from 'vitest'
import { platformCue, scoreLevel, yardSound } from '../../src/presentation/yardSound'
import { home } from '../../src/presentation/view'
import { createRun, ticksPerSecond } from '../../src/simulation/run'
import { recordAttempt } from '../../src/ui/refinement'

afterEach(() => vi.unstubAllGlobals())

test('only a crossed final minute cue sounds and no jump replays past cues', () => {
  expect(platformCue(584.98, 585)).toBe('steam')
  expect(platformCue(599.8, 600)).toBe('signal')
  expect(platformCue(614.5, 615.5)).toBe('whistle')
  expect(platformCue(615, 615.1)).toBeNull()
  expect(platformCue(624, 625)).toBe('steam')
  expect(platformCue(568, 630)).toBeNull()
  expect(platformCue(630, 600)).toBeNull()
})

test('dialogue takes priority over the orchestra, with silence at setup and a full departure motif', () => {
  const run = createRun()
  expect(scoreLevel(run, false, false)).toBe(0)
  run.tick = 590 * ticksPerSecond
  const gap = scoreLevel(run, false, false)
  const theme = scoreLevel(run, false, true)
  expect(theme).toBeGreaterThan(gap)
  expect(scoreLevel(run, true, true)).toBeLessThan(theme)
})

test('ambient sources stop once and a late music fetch cannot play while paused', async () => {
  const parameter = () => ({ value: 0, setTargetAtTime: vi.fn() })
  const connect = (next: unknown) => next
  const voices: { stop: ReturnType<typeof vi.fn> }[] = []
  const device = {
    currentTime: 0, createBuffer: (_: number, size: number) => ({ getChannelData: () => new Float32Array(size) }),
    createGain: () => ({ gain: parameter(), connect }),
    createStereoPanner: () => ({ pan: parameter(), connect }),
    createBufferSource: () => {
      const source = { start: vi.fn(), stop: vi.fn(), connect, playbackRate: parameter() }
      voices.push(source)
      return source
    },
    decodeAudioData: vi.fn(async () => ({ duration: 32 })),
  }
  const fetch = vi.fn(async () => ({ arrayBuffer: async () => new ArrayBuffer(16) }))
  vi.stubGlobal('fetch', fetch)
  const bed = yardSound(device as unknown as AudioContext)
  const run = createRun()
  bed.update(run, home, false, false)
  expect(fetch).not.toHaveBeenCalled()
  bed.update(run, home, true, false)
  bed.silence()
  await vi.waitFor(() => expect(device.decodeAudioData).toHaveBeenCalled())
  bed.silence()
  expect(voices).toHaveLength(1)
  expect(voices[0].stop).toHaveBeenCalledOnce()
  bed.update(run, home, true, false)
  expect(voices).toHaveLength(3)
  bed.silence()
  expect(voices.every(v => v.stop.mock.calls.length === 1)).toBe(true)
})

test('each result is stored once and training has a separate personal best', () => {
  const rows = new Map<string, string>()
  const storage = {
    getItem: (key: string) => rows.get(key) ?? '{"last":10,"best":40}',
    setItem: vi.fn((key: string, value: string) => rows.set(key, value)),
  }
  vi.stubGlobal('localStorage', storage)
  const run = createRun()
  expect(recordAttempt(run)).toBeNull()
  run.station = 70
  run.status = 'departed'
  run.carriage = 'archive'
  expect(recordAttempt(run)).toEqual({ previous: 10, best: 70, temporary: false })
  expect(recordAttempt(run)).toEqual({ previous: 10, best: 70, temporary: false })
  expect(storage.setItem).toHaveBeenCalledOnce()
  const next = createRun()
  next.status = 'stationLost'
  expect(recordAttempt(next)).toMatchObject({ previous: 70, best: 70 })
  const key = storage.setItem.mock.calls[0][0]
  rows.set(key, '{"last":80,"best":90}')
  const third = createRun()
  third.status = 'departed'
  third.station = 50
  expect(recordAttempt(third)).toMatchObject({ previous: 80, best: 90 })
  expect(JSON.parse(rows.get(key)!)).toEqual({ last: 50, best: 90 })
  const other = createRun(1942, true)
  other.status = 'departed'
  other.station = 20
  expect(recordAttempt(other)).toMatchObject({ previous: 10, best: 40 })
})

test('blocked storage keeps a temporary result', () => {
  vi.stubGlobal('localStorage', undefined)
  const run = createRun(1942, false, null, 'veteran')
  run.status = 'stationLost'
  expect(recordAttempt(run)).toEqual({ previous: null, best: 0, temporary: true })
})
