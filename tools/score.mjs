/** @file Renders the station, last-minute and departure scores. Run with Node and FFmpeg from the project root. */

import { mkdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const rate = 32000
const tau = 2 * Math.PI
mkdirSync('src/music', { recursive: true })

// Three desks of slightly detuned bowed strings. Separate the vibrato phase,
// bow noise and attack for each player, then send both sides to a common hall.
function score(name, duration) {
  const pcm = new Float32Array(rate * duration * 2)
  let seed = 1942
  function note(start, length, midi, level, pan = 0, felt = false) {
    const frequency = 440 * 2 ** ((midi - 69) / 12)
    for (const voice of felt ? [0] : [-1, 0, 1]) {
      const offset = Math.floor((start + .033 * (voice + 1)) * rate)
      const position = pan + voice * .18
      const pitch = tau * frequency * (1 + voice * .0031) / rate
      let phase = midi + voice * 1.8
      let grain = 0
      for (let i = 0; i < length * rate && offset + i < duration * rate; i++) {
        const t = i / rate
        seed = Math.imul(1664525, seed) + 1013904223 >>> 0
        grain += .23 * (seed / 2147483648 - 1 - grain)
        phase += pitch * (1 + (felt ? 0 : .0034 * Math.sin(31 * t + phase * .0004 + voice)))
        const envelope = Math.min(1, t / (felt ? .007 : .53), (length - t) / .81)
        const body = Math.sin(phase) + .43 * Math.sin(phase * 2.001)
        const sound = felt ? (body + .19 * Math.sin(phase * 3.014) + grain * Math.exp(-44 * t)) * Math.exp(-1.72 * t) :
          (body + .31 * Math.sin(phase * 3) + .14 * Math.sin(phase * 5) + .043 * grain) *
          (.28 + .04 * Math.sin(3.9 * t + midi))
        const sample = envelope * level * sound
        pcm[2 * (offset + i)] += sample * (1 - position)
        pcm[2 * (offset + i) + 1] += sample * (1 + position)
      }
    }
  }
  function chord(start, length, notes, gain) {
    notes.forEach((midi, i) => note(start + .067 * i, length, midi, gain * (i === 0 ? 1 : .63), i % 2 ? .29 : -.32))
  }
  function render() {
    for (const delay of [1193, 1957, 3449, 4787]) {
      for (let i = delay * 2; i < pcm.length; i++) pcm[i] += pcm[(i - delay * 2) ^ 1] * .2
    }
    const peak = pcm.reduce((value, s) => Math.max(value, Math.abs(s)), .01)
    for (let i = 0; i < pcm.length; i++) {
      pcm[i] *= .83 / peak * Math.min(1, (pcm.length - i) / (rate * 2.4))
    }
    execFileSync('ffmpeg', ['-loglevel','error','-y','-f','f32le','-ac','2','-ar',String(rate),'-i','pipe:0',
      '-codec:a','libmp3lame','-b:a','96k','-map_metadata','-1','-id3v2_version','0','src/music/' + name + '.mp3'],
    { input: Buffer.from(pcm.buffer) })
  }
  return { note, chord, render }
}

// Suspended fourth over a low D. Leave space between phrases for the radio.
const night = score('siding', 32)
night.chord(0, 8.6, [38,45,52], .18)
night.chord(6.5, 6, [34,41,50], .14)
night.chord(15, 7.3, [31,43,50,53], .13)
night.chord(20, 7.8, [33,45,52], .16)
for (const [t, key] of [[2.3,69],[4.3,65],[7,64],[16.4,62],[18.4,57],[21.5,64],[24,60]]) {
  night.note(t, 3.6, key, .28, .15, true)
}
night.render()

// A quiet double pulse in the bass under the station calls. Keep the high
// strings suspended on A until the departure cue can resolve the phrase.
const countdown = score('countdown', 20)
for (let beat = 0; beat < 16; beat++) {
  const t = beat * 1.25
  const key = [38, 34, 31, 33][Math.floor(beat / 4)]
  countdown.note(t, 1.2, key, .38, -.15, true)
  countdown.note(t + .41, .81, key + 12, .17, .18, true)
}
countdown.chord(0, 5.5, [50, 57, 64], .13)
countdown.chord(4.6, 6, [46, 53, 62], .16)
countdown.chord(9.6, 6, [43, 50, 57, 65], .14)
countdown.chord(14.6, 5.4, [45, 52, 58, 64], .15)
for (const [t, key] of [[2.1, 69], [6.9, 65], [12.1, 64], [16.4, 67]]) {
  countdown.note(t, 3.3, key, .1, .2)
}
countdown.render()

// The opening fragment returns in full over the accelerating train.
const departure = score('platform', 10)
departure.chord(0, 3.7, [34,46,50,57], .22)
departure.chord(2.6, 3.1, [36,43,52,55], .25)
departure.chord(4.9, 4.7, [38,45,50,53,64], .22)
for (const [t, key] of [[.05,69],[1.5,65],[2.65,64],[3.85,67],[5.1,62]]) {
  departure.note(t, t < 5 ? 2 : 4.2, key, .25, -.1)
  departure.note(t + .06, 3, key + 12, .23, .36, true)
}
departure.render()
