/** @file Regenerate the projector narration with Node 24+, Piper and FFmpeg. See docs/voices.md. */

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { filmMs, films, lessonIds } from '../src/content/tutorialFilms.ts'

const { values: { model } } = parseArgs({ options: { model: { type: 'string' } } })
if (!model) throw new Error('Usage: node tools/tutorial-voices.mjs --model "$PIPER_MODEL"')

function verify(path, expected) {
  const digest = createHash('sha256').update(readFileSync(path)).digest('hex')
  if (digest !== expected) throw new Error(`Unexpected SHA-256 for ${path}: ${digest}`)
}

verify(model, 'fd270eb3d1ebf91d763f8a0f949b1b1bebdfefaea18c3aaf8577dd34536e064f')
verify(model + '.json', 'e5bb7410dcbbcc0be6f4544f6bc66612b315ab5cb3099ec44bb46d860bc7cca9')

const rate = 22050
const bytesPerSecond = rate * 2 // Piper emits mono signed 16-bit samples.
const filters = [
  'highpass=f=135', 'lowpass=f=5400',
  'acompressor=threshold=0.11:ratio=2.2',
  'aecho=0.95:1:47:0.07',
  'alimiter=limit=0.88:level=0:latency=1',
].join(',')

// Check every take before replacing any shipped recording.
function narrate(id) {
  const lines = films[id].beats
  const track = Buffer.alloc(bytesPerSecond * filmMs / 1000)
  for (const [index, line] of lines.entries()) {
    const take = execFileSync('piper', [
      '--model', model, '--length-scale', '0.98', '--sentence-silence', '0.08', '--output-raw',
    ], { input: line })
    const duration = take.length / bytesPerSecond
    const cue = `${id} line ${index + 1} (${duration.toFixed(3)} s)`
    if (!duration || duration > 4.3) throw new Error(`${cue} must fit the 4.3-second speech window`)
    console.log(cue)
    take.copy(track, bytesPerSecond * (0.5 + index * filmMs / lines.length / 1000))
  }
  return { id, track }
}

const recordings = lessonIds.map(narrate)
const directory = 'src/voices/tutorial'
mkdirSync(directory, { recursive: true })
for (const { id, track } of recordings) {
  execFileSync('ffmpeg', [
    '-loglevel', 'error', '-y', '-f', 's16le', '-ar', String(rate), '-ac', '1', '-i', 'pipe:0',
    '-af', filters, '-t', String(filmMs / 1000), '-codec:a', 'libmp3lame', '-b:a', '64k',
    '-map_metadata', '-1', '-id3v2_version', '0', `${directory}/${id}.mp3`,
  ], { input: track })
}
