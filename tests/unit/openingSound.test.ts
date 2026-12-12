/** @file Checks opt-in playback, train whistles, wheel ducking and cleanup without an audio device. */

import { afterEach, expect, test, vi } from 'vitest'
import { crossing, engineSources } from '../../src/presentation/flight'
import { openingDuration, openingShot } from '../../src/presentation/openingShot'
import { openingSound } from '../../src/presentation/openingSound'
import { steamHorn, trainSound } from '../../src/presentation/trainSound'
import { departureDuration } from '../../src/presentation/departureShot'

afterEach(() => { vi.unstubAllGlobals() })

test('missing audio leaves the opening silent and safe to skip', async () => {
  vi.stubGlobal('AudioContext', undefined)
  const sound = openingSound()
  expect(await sound.enable()).toBe(false)
  sound.update(0, [])
  sound.dispose()
})

test('one gesture enables rails and engines, mute releases all three and skip closes the device', async () => {
  const start = vi.fn(), stop = vi.fn(), close = vi.fn(async () => {})
  const parameter = () => ({ value: 0, setTargetAtTime: vi.fn() })
  const gains: ReturnType<typeof parameter>[] = []
  const connect = (next: unknown) => next
  const opened = vi.fn()
  vi.stubGlobal('AudioContext', class {
    state = 'running'
    currentTime = 0
    close = close
    constructor() { opened() }
    createBuffer(_channels: number, length: number) {
      return { getChannelData: () => new Float32Array(length) }
    }
    createBufferSource() { return { connect, start, stop, playbackRate: parameter() } }
    createBiquadFilter() { return { connect, Q: parameter(), frequency: parameter() } }
    createStereoPanner() { return { connect, pan: parameter() } }
    createGain() {
      const gain = parameter()
      gains.push(gain)
      return { connect, gain }
    }
  })

  const sound = openingSound()
  function draw(seconds: number) {
    const { planes, view } = openingShot(seconds)
    sound.update(seconds, engineSources(planes, view))
  }
  draw(0)
  expect(opened).not.toHaveBeenCalled()
  expect(await sound.enable()).toBe(true)
  expect(start).not.toHaveBeenCalled()
  draw(0)
  draw(crossing)
  draw(crossing + 2)
  expect(opened).toHaveBeenCalledTimes(1)
  expect(start).toHaveBeenCalledTimes(3)
  const [approach, pass, departure] = gains[0].setTargetAtTime.mock.calls.map(call => call[0])
  expect(pass).toBeLessThan(approach)
  expect(departure).toBeGreaterThan(pass)
  sound.silence()
  expect(stop).toHaveBeenCalledTimes(3)
  draw(7)
  expect(start).toHaveBeenNthCalledWith(4, 0, 7)
  draw(openingDuration)
  expect(stop).toHaveBeenCalledTimes(6)
  sound.dispose()
  sound.dispose()
  expect(close).toHaveBeenCalledTimes(1)
  expect(await sound.enable()).toBe(false)
  draw(0)
  expect(start).toHaveBeenCalledTimes(6)
})

test('both waiting whistles breathe in and fade out, with a pause between the two short notes', () => {
  const context = {
    createBuffer(_channels: number, size: number, sampleRate: number) {
      const samples = new Float32Array(size)
      return { sampleRate, getChannelData: () => samples }
    },
  } as unknown as AudioContext
  for (const paired of [false, true]) {
    const clip = steamHorn(context, paired)
    const samples = clip.getChannelData(0)
    const level = (start: number, end: number) => {
      const span = samples.subarray(start * clip.sampleRate, end * clip.sampleRate)
      return Math.sqrt(span.reduce((sum, s) => sum + s * s, 0) / span.length)
    }
    expect(samples.every(s => Math.abs(s) < 1)).toBe(true)
    expect(level(.03, .07)).toBeGreaterThan(.03)
    expect(level(.2, .35)).toBeGreaterThan(.15)
    if (paired) expect(level(.65, .85)).toBeLessThan(.12)
    else expect(level(.65, .85)).toBeGreaterThan(.15)
    expect(level(1.2, 1.4)).toBeGreaterThan(.15)
    expect(level(3, 3.2)).toBeLessThan(.01)
  }
})

test('the departing train follows visible seconds across mute, slow frames and skip', () => {
  const start = vi.fn(), stop = vi.fn()
  const connect = (next: unknown) => next
  const samples = new Float32Array(24000 * departureDuration)
  const context = {
    state: 'running', currentTime: 0,
    createBuffer: () => ({ getChannelData: () => samples }),
    createBufferSource: () => ({ start, stop, connect }),
    createGain: () => ({ connect, gain: { setTargetAtTime: vi.fn() } }),
  } as unknown as AudioContext
  const train = trainSound(context, 'departure')
  expect(start).not.toHaveBeenCalled()
  for (const second of [0, 3, 7, 9]) {
    const part = samples.slice(second * 24000, (second + 1) * 24000)
    expect(part.every(Number.isFinite)).toBe(true)
    expect(part.some(s => Math.abs(s) > .15)).toBe(true)
  }
  train.update(0)
  train.update(.05)
  train.silence()
  train.silence()
  expect(stop).toHaveBeenCalledTimes(1)
  train.update(4)
  expect(start).toHaveBeenLastCalledWith(0, 4)
  Object.assign(context, { currentTime: 2 })
  train.update(4.5)
  expect(start).toHaveBeenLastCalledWith(0, 4.5)
  train.update(departureDuration)
  expect(start).toHaveBeenCalledTimes(3)
  expect(stop).toHaveBeenCalledTimes(3)
})
