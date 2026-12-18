/** @file Exercise the lesson mixer with out-of-order downloads and Web Audio decodes. */

import { afterEach, expect, test, vi } from 'vitest'
import { tutorialSound } from '../../src/presentation/tutorialSound'

afterEach(() => vi.unstubAllGlobals())

function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (error: Error) => void
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no })
  return { promise, resolve, reject }
}

function mixer() {
  const activeSources = new Set<object>(), connected = new Set<object>()
  const voiceOffsets: number[] = [], loopOffsets: number[] = []
  const download = vi.fn(async (_url: URL, _init: RequestInit) => new Response('clip'))
  vi.stubGlobal('fetch', download)
  const decode = vi.fn(async () => ({ duration: 15 }))
  const close = vi.fn()
  const device = {
    state: 'running', close, decodeAudioData: decode, destination: {},
    createBuffer(_channels: number, length: number, rate: number) {
      const samples = new Float32Array(length)
      return { duration: length / rate, getChannelData: () => samples }
    },
    createBufferSource() {
      return {
        loop: false,
        connect() { connected.add(this) },
        disconnect() { connected.delete(this) },
        start(_when: number, offset: number) {
          activeSources.add(this)
          if (this.loop) loopOffsets.push(offset)
          else voiceOffsets.push(offset)
        },
        stop() { activeSources.delete(this) },
      }
    },
  } as unknown as AudioContext
  return { sound: tutorialSound(), device, download, decode, close, activeSources, connected, voiceOffsets, loopOffsets }
}

test('late decode after replaying the same lesson', async () => {
  const { sound, device, decode, activeSources, connected, voiceOffsets, loopOffsets, close } = mixer()
  const first = deferred<{ duration: number }>(), second = deferred<{ duration: number }>()
  decode.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
  let elapsed = 0
  const old = sound.play(device, 'placement', () => elapsed)
  await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce())
  const replay = sound.play(device, 'placement', () => elapsed)
  await vi.waitFor(() => expect(decode).toHaveBeenCalledTimes(2))
  elapsed = 6100
  second.resolve({ duration: 15 })
  await replay
  first.resolve({ duration: 15 })
  await old
  expect(voiceOffsets).toEqual([6.1])
  expect(loopOffsets).toEqual([expect.closeTo(2.1)])
  expect(activeSources.size).toBe(2)
  expect(connected.size).toBe(2)
  sound.stop()
  sound.stop()
  expect(activeSources.size).toBe(0)
  expect(connected.size).toBe(0)
  expect(close).not.toHaveBeenCalled()
})

test('stopping a pending request aborts it and ignores even a successful late response', async () => {
  const { sound, device, download, decode } = mixer()
  const pending = deferred<Response>()
  download.mockReturnValueOnce(pending.promise)
  const play = sound.play(device, 'placement', () => 0)
  sound.stop()
  expect(download.mock.calls[0][1].signal?.aborted).toBe(true)
  const response = new Response('late')
  pending.resolve(response)
  await play
  expect(response.bodyUsed).toBe(false)
  expect(decode).not.toHaveBeenCalled()
})

test('a late response body cannot enter the decoder after a skip', async () => {
  const { sound, device, download, decode } = mixer()
  const body = deferred<ArrayBuffer>()
  const response = new Response()
  vi.spyOn(response, 'arrayBuffer').mockReturnValueOnce(body.promise)
  download.mockResolvedValueOnce(response)
  const play = sound.play(device, 'placement', () => 0)
  await vi.waitFor(() => expect(response.arrayBuffer).toHaveBeenCalledOnce())
  sound.stop()
  body.resolve(new ArrayBuffer(16))
  await play
  expect(decode).not.toHaveBeenCalled()
})

test('a failed decode from the previous lesson leaves its replacement playing', async () => {
  const { sound, device, decode, activeSources, voiceOffsets } = mixer()
  const late = deferred<{ duration: number }>()
  decode.mockReturnValueOnce(late.promise)
  const previous = sound.play(device, 'placement', () => 0)
  await vi.waitFor(() => expect(decode).toHaveBeenCalledOnce())
  await sound.play(device, 'wave', () => 450)
  late.reject(new Error('stale recording'))
  await previous
  expect(voiceOffsets).toEqual([.45])
  expect(activeSources.size).toBe(2)
  await sound.play(device, 'strike', () => 0)
  expect(activeSources.size).toBe(2)
  sound.stop()
})

test('only current download and playback failures reject and silence both sources', async () => {
  const { sound, device, download, decode, activeSources, connected } = mixer()
  const play = () => sound.play(device, 'placement', () => 0)
  download.mockResolvedValueOnce(new Response(null, { status: 404 }))
  await expect(play()).rejects.toThrow()
  expect(decode).not.toHaveBeenCalled()
  decode.mockRejectedValueOnce(new Error('bad audio'))
  await expect(play()).rejects.toThrow()
  const create = device.createBufferSource
  vi.spyOn(device, 'createBufferSource').mockReturnValueOnce(create()).mockImplementationOnce(() => {
    throw new Error('device unavailable')
  })
  await expect(play()).rejects.toThrow()
  expect(activeSources.size).toBe(0)
  expect(connected.size).toBe(0)
})

test('a decode that finishes beyond the cut cannot start a projector loop', async () => {
  const { sound, device, activeSources } = mixer()
  await sound.play(device, 'objective', () => 15100)
  expect(activeSources.size).toBe(0)
})

test('a suspended device cannot queue speech that would start out of sync on wake', async () => {
  const { sound, device, activeSources } = mixer()
  Object.assign(device, { state: 'suspended' })
  await expect(sound.play(device, 'placement', () => 400)).rejects.toThrow()
  expect(activeSources.size).toBe(0)
})
