/** @file Synchronizes one narrated lesson and the projector with the bunker's film clock. */

import { filmMs, type LessonId } from '../content/tutorialFilms'
import { projector } from './archiveSound'

/**
 * Borrow the game's running audio device for one film at a time. Play samples
 * the elapsed milliseconds after decoding and rejects only current failures.
 * Stop cancels pending work and silences both sources without closing the device.
 */
export function tutorialSound() {
  let request: AbortController | undefined
  let motor: AudioBuffer | undefined
  const sources: AudioBufferSourceNode[] = []

  function stop() {
    request?.abort()
    request = undefined
    for (const source of sources) {
      source.stop()
      source.disconnect()
    }
    sources.length = 0
  }

  async function play(device: AudioContext, id: LessonId, elapsedMs: () => number) {
    stop()
    request = new AbortController()
    // Each replay has a distinct signal. Decoding can finish even after abort.
    const { signal } = request
    try {
      const url = new URL(`../voices/tutorial/${id}.mp3`, import.meta.url)
      const response = await fetch(url, { signal })
      if (signal.aborted) return
      if (!response.ok) throw new Error('Lesson narration unavailable')
      const data = await response.arrayBuffer()
      if (signal.aborted) return
      const voice = await device.decodeAudioData(data)
      if (signal.aborted) return
      if (device.state !== 'running') throw new Error('Audio device unavailable')
      motor ??= projector(device)
      const offset = elapsedMs() / 1000
      if (offset >= filmMs / 1000 || offset >= voice.duration) return
      for (const buffer of [motor, voice]) {
        const source = device.createBufferSource()
        source.buffer = buffer
        source.loop = buffer === motor
        source.start(0, offset % buffer.duration)
        sources.push(source)
        source.connect(device.destination)
      }
    } catch (error) {
      if (signal.aborted) return
      stop()
      throw error
    }
  }
  return { play, stop }
}
