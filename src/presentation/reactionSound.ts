/** @file Synthesizes wordless vocal reactions and the longer human and mechanical wave endings. */

const rate = 24000
const tau = 2 * Math.PI
const voices = {
  gasp: { length: .43, pitch: 265, rise: 118, first: 710, second: 1190 },
  cry: { length: .71, pitch: 315, rise: 155, first: 835, second: 1530 },
  groan: { length: .56, pitch: 218, rise: 76, first: 590, second: 1040 },
  wail: { length: 1.52, pitch: 213, rise: 137, first: 782, second: 1340 },
  rasp: { length: 1.31, pitch: 177, rise: 104, first: 645, second: 1100 },
} as const

// A pair of poles creates a moving vowel resonance. Let some of the breath
// through the same filter so a shout trails off into an unvoiced exhale.
function resonance(width: number) {
  const r = Math.exp(-Math.PI * width / rate)
  let a = 0, b = 0
  return (input: number, hz: number) => {
    const next = (1 - r) * input + 2 * r * Math.cos(tau * hz / rate) * a - r * r * b
    b = a
    a = next
    return next
  }
}

/** Bake one short vocal gesture at 24 kHz. No speech recording or network access is required. */
export function reactionClip(context: AudioContext, name: 'gasp' | 'cry' | 'groan') {
  const buffer = context.createBuffer(1, Math.round(voices[name].length * rate), rate)
  vocal(buffer.getChannelData(0), name)
  return buffer
}

function vocal(data: Float32Array, name: keyof typeof voices) {
  const { length, pitch, rise, first, second } = voices[name]
  const low = resonance(125), mid = resonance(175), high = resonance(310)
  let cycle = 0, jitter = 0, roughness = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, u = t / length
    const noise = Math.random() * 2 - 1
    jitter += .04 * (noise - jitter)
    roughness += .006 * (noise - roughness)
    const open = Math.min(1, u * 6) * (1 - u * u)
    const hz = pitch * (1 - .52 * u) + rise * open + 8 * Math.sin(t * 43) + 72 * jitter
    cycle += hz / rate
    const phase = cycle % 1
    const pulse = phase < .62 ? Math.sin(tau * phase / .62) : 0
    const rasp = 1 + .26 * Math.sin(Math.PI * cycle) + 2 * roughness
    const source = pulse * rasp * (1 - u * u) + noise * (.24 + u * .7)
    const vowel = low(source, first * (.61 + .39 * open)) +
      .85 * mid(source, second * (.87 + .13 * open)) + .66 * high(source, 2690)
    const envelope = Math.min(1, t * 48) * (1 - u ** 1.7)
    data[i] = Math.tanh(1.42 * vowel) * envelope * .79
  }
  for (let i = data.length - 1; i >= 0; i--) {
    data[i] += .16 * (data[i - 1620] ?? 0) * Math.min(1, (data.length - i - 1) / 800)
  }
}

// Feed a low, irregular impact through the same short reflections as the cry or metal scrape.
function impact(data: Float32Array, start: number, strength: number, decay: number) {
  let rumble = 0
  const offset = Math.round(start * rate)
  for (let i = offset; i < data.length; i++) {
    const t = (i - offset) / rate
    rumble += .046 * (Math.random() * 2 - 1 - rumble)
    const drop = Math.sin(tau * (47 * t + 3.2 * (1 - Math.exp(-23 * t))))
    data[i] += strength * (drop * .65 + rumble * 3) * Math.min(1, t * 170) * Math.exp(-decay * t)
  }
}

/** Bake a strained exhale and landing or a collapsing vehicle with scattered secondary impacts. */
export function finaleClip(context: AudioContext, cue: 'wail' | 'rasp' | 'crash') {
  const metal = cue === 'crash'
  const buffer = context.createBuffer(1, Math.round(rate * (metal ? 2.85 : 2.45)), rate)
  const data = buffer.getChannelData(0)
  if (metal) {
    impact(data, 0, 1.2, 2.2)
    impact(data, .58, .73, 4)
    impact(data, 1.37, .42, 6)
    const low = resonance(140), high = resonance(220)
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, noise = Math.random() * 2 - 1
      const slide = Math.exp(-1.35 * t)
      const scrape = low(noise, 280 + 490 * slide) + 2.6 * high(noise, 975 + 1330 * slide)
      const strain = Math.max(0, Math.sin(t * 11) + .43 * Math.sin(t * 31))
      data[i] += scrape * (.28 + strain * .78) * Math.min(1, t * 8) * Math.exp(-1.5 * t)
    }
    for (let i = 0; i < 13; i++) {
      const at = Math.round((.25 + .135 * i + .1 * Math.random()) * rate)
      const shard = resonance(160 + i * 18)
      const hz = 650 + Math.random() * 2450
      for (let j = 0; j < rate / 6; j++) {
        const clack = shard(Math.random() * 2 - 1, hz)
        data[at + j] += clack * Math.exp(-36 * j / rate) * (2 - .09 * i)
      }
    }
  } else {
    const onset = Math.round(rate * .105)
    vocal(data.subarray(onset, onset + Math.round(voices[cue].length * rate)), cue)
    impact(data, .015, .42, 6)
    impact(data, 1.78, .37, 9)
  }
  for (let i = 0; i < data.length; i++) {
    const echo = .29 * (data[i - 3030] ?? 0) + .17 * (data[i - 5110] ?? 0)
    data[i] = Math.tanh(data[i] + echo) * Math.min(1, (data.length - 1 - i) / 3600)
  }
  return buffer
}
