/** @file Decode the shipped projector narration and check the speech and quiet windows at each cut. */

import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { lessonIds } from '../../src/content/tutorialFilms'

test('three audible cues fit every film', async ({ page }) => {
  const directory = 'src/voices/tutorial'
  expect(readdirSync(directory).sort()).toEqual(lessonIds.map(id => id + '.mp3').sort())
  for (const id of lessonIds) {
    const encoded = readFileSync(`${directory}/${id}.mp3`)
    // Web Audio resamples to the context rate. Check the original tag-free MPEG-2
    // Layer III frame too (bitrate index 8 = 64 kbps, frequency index 0 = 22,050 Hz).
    expect(encoded.readUInt16BE() & 0xfffe, id).toBe(0xfff2)
    expect(encoded[2] >> 4, id).toBe(8)
    expect((encoded[2] >> 2) & 3, id).toBe(0)
    const { channels, duration, sampleRate, cues } = await page.evaluate(async data => {
      const context = new OfflineAudioContext(1, 1, 22050)
      const bytes = Uint8Array.from(atob(data), byte => byte.charCodeAt(0))
      const clip = await context.decodeAudioData(bytes.buffer)
      const samples = clip.getChannelData(0)
      function rms(start: number, end: number) {
        const window = samples.subarray(start * clip.sampleRate, end * clip.sampleRate)
        let energy = 0
        for (const sample of window) energy += sample * sample
        return Math.sqrt(energy / window.length)
      }
      const cues = [0, 5, 10].map(start => ({
        leadRms: rms(start, start + 0.45),
        speechRms: rms(start + 0.5, start + 4.8),
        tailRms: rms(start + 4.8, start + 5),
      }))
      return { channels: clip.numberOfChannels, duration: clip.duration, sampleRate: clip.sampleRate, cues }
    }, encoded.toString('base64'))
    expect(channels, id).toBe(1)
    expect(sampleRate, id).toBe(22050)
    expect(Math.abs(duration - 15), id).toBeLessThan(0.1)
    for (const [beat, { leadRms, speechRms, tailRms }] of cues.entries()) {
      expect(leadRms, `${id} beat ${beat}`).toBeLessThan(0.003)
      expect(speechRms, `${id} beat ${beat}`).toBeGreaterThan(0.005)
      expect(tailRms, `${id} beat ${beat}`).toBeLessThan(0.003)
    }
  }
})
