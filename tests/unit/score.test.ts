/** @file Tests the adaptive score, station effects and local results without a browser or graphics device. */

import { afterEach, expect, test, vi } from 'vitest'
import { platformCue, scoreLevel, yardSound } from '../../src/presentation/yardSound'
import { home } from '../../src/presentation/view'
import { createRun, ticksPerSecond } from '../../src/simulation/run'
import { recordAttempt } from '../../src/ui/refinement'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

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

function stationMixer() {
  const parameter = () => ({ value: 0, setTargetAtTime: vi.fn() })
  const connect = (next: unknown) => next
  const voices: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; buffer?: { duration: number } }[] = []
  const levels: ReturnType<typeof parameter>[] = []
  const device = {
    currentTime: 0,
    createBuffer: (_: number, size: number, rate: number) => ({
      duration: size / rate, getChannelData: () => new Float32Array(size),
    }),
    createGain: () => {
      const gain = parameter()
      levels.push(gain)
      return { gain, connect }
    },
    createStereoPanner: () => ({ pan: parameter(), connect }),
    createBufferSource: () => {
      const source = { start: vi.fn(), stop: vi.fn(), connect, playbackRate: parameter() }
      voices.push(source)
      return source
    },
    decodeAudioData: vi.fn(async () => ({ duration: 32 })),
  }
  const fetch = vi.fn(async (_url: URL) => ({ arrayBuffer: async () => new ArrayBuffer(16) }))
  vi.stubGlobal('fetch', fetch)
  const bed = yardSound(device as unknown as AudioContext)
  return { bed, voices, levels, device, fetch }
}

test('ambient sources stop once and a late music fetch cannot play while paused', async () => {
  const { bed, device, voices, fetch } = stationMixer()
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
  bed.dialog(run, home, false)
  expect(voices[1].stop).not.toHaveBeenCalled()
  expect(voices[2].stop).toHaveBeenCalledOnce()
  bed.silence()
  expect(voices.every(v => v.stop.mock.calls.length === 1)).toBe(true)
})

test('the countdown resumes in place and releases its loop on music off, retry and departure', async () => {
  const { bed, device, voices, fetch } = stationMixer()
  let run = createRun()
  const listen = (time: number, music = true, exit?: number) => {
    run.tick = time * ticksPerSecond
    bed.update(run, home, music, false, exit)
  }
  listen(566)
  await vi.waitFor(() => expect(device.decodeAudioData).toHaveBeenCalledTimes(2))
  expect(fetch.mock.calls.map(args => String(args[0]))).toEqual([
    expect.stringContaining('siding.mp3'), expect.stringContaining('countdown.mp3'),
  ])
  listen(567)
  const siding = voices.at(-1)!
  listen(570)
  expect(siding.stop).toHaveBeenCalledOnce()
  const pulse = voices.at(-1)!
  expect(pulse.start).toHaveBeenCalledWith(0, 0)
  listen(571, false)
  expect(pulse.stop).toHaveBeenCalledOnce()
  bed.silence()
  await vi.waitFor(() => expect(device.decodeAudioData).toHaveBeenCalledTimes(3))
  listen(580)
  const resumed = voices.at(-1)!
  expect(resumed.start).toHaveBeenCalledWith(0, 10)
  run = createRun()
  listen(570)
  expect(resumed.stop).toHaveBeenCalledOnce()
  const retry = voices.at(-1)!
  expect(retry.start).toHaveBeenCalledWith(0, 0)
  run.status = 'departed'
  listen(630, true, .12)
  expect(retry.stop).toHaveBeenCalledOnce()
  expect(voices.at(-1)!.start).toHaveBeenCalledWith(0, .12)
  expect(fetch).toHaveBeenCalledTimes(3)
  bed.silence()
})

test('one continuous wind loop carries a frozen approach through a long dialog and back to play', () => {
  vi.useFakeTimers()
  const { bed, device, voices, levels, fetch } = stationMixer()
  const run = createRun()
  run.tick = 28 * ticksPerSecond
  bed.update(run, home, false, false)
  device.currentTime = .2
  bed.update(run, home, false, false)
  const [wind, step] = voices
  bed.dialog(run, home, false)
  bed.dialog(run, home, false)
  expect(step.stop).toHaveBeenCalledOnce()
  expect(vi.getTimerCount()).toBe(1)
  const windLevel = () => levels[0].setTargetAtTime.mock.lastCall![0]
  const reading = windLevel()
  bed.dialog(run, home, true)
  expect(windLevel()).toBeGreaterThan(0)
  expect(windLevel()).toBeLessThan(reading)
  device.currentTime = 4
  vi.advanceTimersByTime(4000)
  expect(voices).toHaveLength(2) // No footsteps or new echoes under speech.
  bed.dialog(run, home, false)
  device.currentTime = 7
  vi.advanceTimersByTime(3000)
  expect(voices.slice(2).map(v => v.buffer?.duration)).toEqual([expect.closeTo(2.8), 2.5]) // Echo, steam.
  expect(run.tick).toBe(28 * ticksPerSecond)
  bed.update(run, home, false, false)
  expect(voices.at(-1)?.buffer).toBe(step.buffer)
  expect(wind.stop).not.toHaveBeenCalled()
  expect(vi.getTimerCount()).toBe(0)
  bed.dialog(run, home, false)
  bed.silence()
  expect(vi.getTimerCount()).toBe(0)
  expect(wind.stop).toHaveBeenCalledOnce()
  expect(fetch).not.toHaveBeenCalled()
})

test('the waiting train alternates quiet dialog and full live calls on the audio clock', () => {
  vi.useFakeTimers()
  const { bed, device, voices, levels } = stationMixer()
  const run = createRun()
  run.tick = 28 * ticksPerSecond
  bed.dialog(run, home, false)
  const calls = () => voices.filter(v => [3.6, 3.2].includes(v.buffer!.duration))
  const at = (seconds: number) => {
    device.currentTime = seconds
    vi.advanceTimersByTime(400)
  }
  at(6)
  expect(calls()).toHaveLength(0)
  at(28)
  const [single] = calls()
  expect(single.buffer?.duration).toBe(3.6)
  expect(run.tick).toBe(28 * ticksPerSecond)
  run.tick = 186 * ticksPerSecond
  bed.update(run, home, false, false)
  expect(single.stop).not.toHaveBeenCalled()
  bed.silence()
  expect(single.stop).toHaveBeenCalledOnce()
  bed.update(run, home, false, false)
  device.currentTime = 87
  bed.update(run, home, false, false)
  expect(calls()).toHaveLength(1)
  device.currentTime = 109
  bed.update(run, home, false, false)
  const pair = calls()[1]
  expect(pair.buffer?.duration).toBe(3.2)
  expect(levels[voices.indexOf(pair)].value).toBeGreaterThan(levels[voices.indexOf(single)].value)
  bed.update(run, home, false, true)
  bed.update(run, home, false, true)
  expect(pair.stop).toHaveBeenCalledOnce()
  device.currentTime = 200
  bed.update(run, home, false, false)
  expect(calls()[2].buffer).toBe(single.buffer)
  bed.silence()
})

test('speech, a pending reply and the last minute reserve the platform for mission cues', () => {
  const { bed, device, voices } = stationMixer()
  const run = createRun()
  bed.update(run, home, false, false)
  device.currentTime = 30
  bed.update(run, home, false, true)
  run.radio = 'pending'
  device.currentTime = 60
  bed.dialog(run, home, false)
  run.radio = 'hold'
  run.tick = 570 * ticksPerSecond
  device.currentTime = 90
  bed.update(run, home, false, false)
  expect(voices.filter(v => v.buffer?.duration === 2.5)).toHaveLength(3)
  run.tick = 614 * ticksPerSecond
  bed.update(run, home, false, false)
  run.tick += ticksPerSecond
  bed.update(run, home, false, false)
  expect(voices.at(-1)?.buffer?.duration).toBeCloseTo(2.3)
  expect(voices.some(v => [3.6, 3.2].includes(v.buffer!.duration))).toBe(false)
  bed.silence()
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
