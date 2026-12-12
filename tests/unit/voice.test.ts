/** @file Checks the chapter transcript inventory and opt-in playback on a single media element. */

import { readdirSync } from 'node:fs'
import { afterEach, expect, test, vi } from 'vitest'
import { lines } from '../../src/content/voice'
import { voice } from '../../src/presentation/voice'

afterEach(() => vi.unstubAllGlobals())

test('each transcript has a matching local speech clip', () => {
  const clips = readdirSync('src/voices').filter(file => file.endsWith('.mp3')).sort()
  expect(clips).toEqual(Object.keys(lines).map(key => key + '.mp3').sort())
  for (const { source, text } of Object.values(lines)) {
    expect(source.trim()).not.toBe('')
    expect(text.trim()).not.toBe('')
  }
})

test('speech starts muted, shares a single channel and stops on mute or skip', () => {
  const play = vi.fn(async () => {})
  const pause = vi.fn()
  const load = vi.fn()
  const audio = { src: '', currentTime: 0, volume: 0, play, pause, load, removeAttribute: vi.fn() }
  const created = vi.fn()
  vi.stubGlobal('Audio', class {
    constructor() {
      created()
      return audio
    }
  })
  const speech = voice()
  speech.play('first')
  expect(created).not.toHaveBeenCalled()
  speech.volume(.4)
  speech.mute(false)
  speech.play('first', 1.5)
  expect(audio.src).toContain('first.mp3')
  expect(audio.currentTime).toBe(1.5)
  expect(audio.volume).toBe(.4)
  speech.play('last')
  expect(created).toHaveBeenCalledTimes(1)
  expect(audio.src).toContain('last.mp3')
  speech.volume(2)
  expect(audio.volume).toBe(1)
  speech.mute(true)
  expect(pause).toHaveBeenCalledTimes(1)
  expect(load).toHaveBeenCalledTimes(1)
  speech.play('radio')
  speech.mute(false)
  expect(play).toHaveBeenCalledTimes(2)
  play.mockRejectedValueOnce(new Error('Media unavailable'))
  speech.play('crew')
  speech.stop()
  expect(pause).toHaveBeenCalledTimes(2)
  expect(audio.removeAttribute).toHaveBeenCalledWith('src')
})
