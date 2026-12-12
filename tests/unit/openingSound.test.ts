/** @file Checks opt-in playback, wheel ducking and cleanup without opening an audio device. */

import { afterEach, expect, test, vi } from 'vitest'
import { crossing, engineSources } from '../../src/presentation/flight'
import { openingDuration, openingShot } from '../../src/presentation/openingShot'
import { openingSound } from '../../src/presentation/openingSound'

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
