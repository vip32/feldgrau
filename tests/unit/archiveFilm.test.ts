/** @file Check station projector shots, local transcripts and cancellation of the visit's single narrator. */

import { readdirSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Scene } from '@babylonjs/core/scene'
import { archiveScene } from '../../src/presentation/archiveScene'
import { archiveIds } from '../../src/content/archive'
import { films } from '../../src/content/archiveFilms'
import { beatAt, shot } from '../../src/presentation/archiveFilm'
import { archiveSound } from '../../src/presentation/archiveSound'

test('every file has a nine-second introduction with three beats and its own recording', () => {
  expect(Object.keys(films).sort()).toEqual([...archiveIds].sort())
  expect(readdirSync('src/voices/units').sort()).toEqual(archiveIds.map(id => id + '.mp3').sort())
  for (const id of archiveIds) {
    expect(films[id].beats).toHaveLength(3)
    for (const beat of films[id].beats) expect(beat.trim()).not.toBe('')
  }
  expect([0, 2999, 3000, 5999, 6000, 8999, 9000].map(beatAt)).toEqual([0, 0, 1, 1, 2, 2, null])
})

test.each(archiveIds)('%s keeps all three projector angles elevated and respects reduced motion', id => {
  for (let t = 0; t < 9000; t += 173) {
    const { orbit: { zoom, elevation }, selection } = shot(id, t)
    expect(selection.id).toBe(id)
    expect(elevation).toBeGreaterThanOrEqual(12)
    expect(elevation).toBeLessThanOrEqual(75)
    expect(zoom).toBeGreaterThanOrEqual(1)
    expect(zoom).toBeLessThanOrEqual(3)
  }
  expect(shot(id, 250).orbit).not.toEqual(shot(id, 2100).orbit)
  expect(shot(id, 1000, true)).toEqual(shot(id, 2900, true))
})

test('shots reuse their models and restore the inspected crew and lens', async () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const view = archiveScene(scene, { clientWidth: 640, clientHeight: 360 } as HTMLElement)
    const crew = { id: 'tower', member: 2, upgrade: 'capacity', mastered: true } as const
    await view.show(crew)
    const lens = { yaw: 80, elevation: 22, zoom: 2 }
    Object.assign(view.orbit, lens)
    view.project(shot('tower', 0))
    const first = view.subject
    expect(view.selection).toMatchObject({ member: null, upgrade: null, mastered: false })
    expect(scene.getMeshByName('archiveBase')!.isEnabled()).toBe(false)
    view.project(shot('tower', 2800))
    expect(view.subject).toBe(first)
    expect(view.orbit).not.toEqual(lens)
    view.project(shot('tower', 3100))
    expect(view.selection?.upgrade).toBe('capacity')
    expect(view.subject).not.toBe(first)
    view.project(null)
    expect(view.selection).toEqual(crew)
    expect(view.orbit).toEqual(lens)
    expect(scene.getMeshByName('archiveBase')!.isEnabled()).toBe(true)
    view.dispose()
  } finally { engine.dispose() }
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function narration() {
  const created = vi.fn()
  const audio = {
    src: '', play: vi.fn(async () => {}), pause: vi.fn(), load: vi.fn(),
    removeAttribute: vi.fn(), oncanplay: null as null | (() => void),
    onerror: null as null | (() => void), onended: null as null | (() => void),
    onwaiting: null as null | (() => void),
  }
  vi.stubGlobal('Audio', class {
    constructor() {
      created()
      return audio
    }
  })
  return { audio, created }
}

test('the archive loads no speech while muted or reading and owns just one channel', async () => {
  const { audio, created } = narration()
  const sound = archiveSound()
  await sound.play('tower')
  sound.settings(true, false)
  expect(created).not.toHaveBeenCalled()
  const first = sound.play('roof')
  expect(audio.src).toContain('/voices/units/roof.mp3')
  audio.oncanplay!()
  expect(audio.play).toHaveBeenCalledTimes(1)
  audio.onended!()
  await first
  const next = sound.play('line')
  expect(created).toHaveBeenCalledTimes(1)
  expect(audio.src).toContain('/voices/units/line.mp3')
  sound.stop()
  await next
  expect(audio.removeAttribute).toHaveBeenCalledWith('src')
  expect(audio.load).toHaveBeenCalled()
})

test('late downloads cannot play after a switch, skip, mute or close', async () => {
  const { audio } = narration()
  const sound = archiveSound()
  sound.settings(true, true)
  const first = sound.play('tower')
  const oldReady = audio.oncanplay!
  const next = sound.play('runner')
  const skipped = audio.oncanplay!
  oldReady()
  sound.stop()
  skipped()
  const muted = sound.play('line')
  const hidden = audio.oncanplay!
  sound.settings(false, true)
  sound.settings(true, true)
  hidden()
  const last = sound.play('reserve')
  const loaded = audio.oncanplay!
  sound.dispose()
  sound.settings(true, true)
  loaded()
  expect(audio.play).not.toHaveBeenCalled()
  await Promise.all([first, next, muted, last, sound.play('car')])
})

test('skip settles a pending play request and its late rejection cannot stop a replay', async () => {
  const { audio } = narration()
  const sound = archiveSound()
  sound.settings(true, true)
  let reject!: () => void
  audio.play.mockImplementationOnce(() => new Promise<void>((_, fail) => { reject = () => fail(new Error('aborted')) }))
  const first = sound.play('tower')
  audio.oncanplay!()
  sound.stop()
  await first
  const next = sound.play('tower')
  audio.oncanplay!()
  reject()
  await Promise.resolve()
  expect(audio.pause).toHaveBeenCalledTimes(1)
  audio.onended!()
  await next
})

test('media errors and playback rejection allow retry on the same channel', async () => {
  const { audio } = narration()
  const sound = archiveSound()
  sound.settings(true, false)
  const missing = sound.play('tower')
  expect(audio.onerror).toBeTypeOf('function')
  audio.onerror!()
  await expect(missing).rejects.toThrow()
  audio.play.mockRejectedValueOnce(new Error('blocked'))
  const blocked = sound.play('tower')
  audio.oncanplay!()
  await expect(blocked).rejects.toThrow()
  const retry = sound.play('tower')
  audio.oncanplay!()
  audio.onended!()
  await retry
  expect(audio.play).toHaveBeenCalledTimes(2)
})

test('if loading or starting stalls, surface a voice error during the first shot', async () => {
  vi.useFakeTimers()
  const { audio } = narration()
  const sound = archiveSound()
  sound.settings(true, false)
  const missing = expect(sound.play('line')).rejects.toThrow()
  const ready = audio.oncanplay!
  vi.advanceTimersByTime(3000)
  ready()
  expect(audio.play).not.toHaveBeenCalled()
  await missing
  audio.play.mockImplementationOnce(() => new Promise(() => {}))
  const stalled = expect(sound.play('tower')).rejects.toThrow()
  audio.oncanplay!()
  vi.advanceTimersByTime(3000)
  await stalled
  sound.dispose()
  expect(vi.getTimerCount()).toBe(0)
})

test('one context keeps the projector running through a narration failure and closes on exit', async () => {
  const { audio } = narration()
  const contexts = vi.fn(), close = vi.fn(async () => {})
  const gain = { value: 0, setTargetAtTime(value: number) { gain.value = value } }
  const sources = new Set<{ loop: boolean }>()
  vi.stubGlobal('AudioContext', class {
    constructor() { contexts() }
    state = 'running'
    currentTime = 0
    close = close
    createGain() { return { gain, connect() {}, disconnect() {} } }
    createBuffer(_: number, size: number) { return { getChannelData: () => new Float32Array(size) } }
    createBufferSource() {
      return {
        loop: false, connect() {}, disconnect() {},
        start() { sources.add(this) },
        stop() { sources.delete(this) },
      }
    }
  })
  const sound = archiveSound()
  sound.settings(false, true)
  expect(contexts).not.toHaveBeenCalled()
  sound.settings(true, true)
  expect([...sources].map(source => source.loop)).toEqual([true])
  const speech = sound.play('tower')
  expect(sources.size).toBe(2)
  const reading = gain.value
  audio.oncanplay!()
  await Promise.resolve()
  expect(gain.value).toBeLessThan(reading)
  sound.settings(true, false)
  expect(sources.size).toBe(1)
  expect(audio.pause).not.toHaveBeenCalled()
  sound.settings(true, true)
  audio.onerror!()
  await expect(speech).rejects.toThrow()
  expect(sources.size).toBe(2)
  expect(gain.value).toBe(reading)
  sound.stop()
  expect([...sources].map(source => source.loop)).toEqual([true])
  sound.settings(false, false)
  expect(sources.size).toBe(0)
  sound.settings(true, true)
  sound.dispose()
  sound.dispose()
  expect(contexts).toHaveBeenCalledTimes(1)
  expect(close).toHaveBeenCalledTimes(1)
  expect(sources.size).toBe(0)
})

test('if an active voice runs out of data, reject before it can drift into a later shot', async () => {
  const { audio } = narration()
  const sound = archiveSound()
  sound.settings(true, true)
  const pending = sound.play('line')
  audio.oncanplay!()
  await Promise.resolve()
  expect(audio.onwaiting).toBeTypeOf('function')
  audio.onwaiting!()
  await expect(pending).rejects.toThrow()
  expect(audio.pause).toHaveBeenCalledTimes(1)
})

test('a Web Audio buffer failure leaves HTML narration available', async () => {
  const { audio } = narration()
  vi.stubGlobal('AudioContext', class {
    createGain() {
      return { gain: { setTargetAtTime() {} }, connect() {}, disconnect() {} }
    }
    createBuffer() { throw new Error('device unavailable') }
    async close() {}
  })
  const sound = archiveSound()
  sound.settings(true, true)
  const pending = sound.play('line')
  audio.oncanplay!()
  expect(audio.play).toHaveBeenCalledTimes(1)
  audio.onended!()
  await pending
  sound.dispose()
})
