/** @file Synthesizes brief wordless vocal reactions and the rail yard's wave-ending chime. */

const rate = 24000
const tau = 2 * Math.PI
const voices = {
  gasp: { length: .43, pitch: 265, rise: 118, first: 710, second: 1190 },
  cry: { length: .71, pitch: 315, rise: 155, first: 835, second: 1530 },
  groan: { length: .56, pitch: 218, rise: 76, first: 590, second: 1040 },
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
export function reactionClip(context: AudioContext, name: keyof typeof voices) {
  const { length, pitch, rise, first, second } = voices[name]
  const buffer = context.createBuffer(1, Math.round(length * rate), rate)
  const data = buffer.getChannelData(0)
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
  return buffer
}

/** Generate a low impact followed by two resonant, rising metal notes for one clear. */
export function clearClip(context: AudioContext) {
  const notes = [[.055, 294], [.21, 440]]
  const buffer = context.createBuffer(1, rate * 1.2, rate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const thud = Math.sin(tau * (62 * t + 2 * (1 - Math.exp(-38 * t)))) * Math.exp(-7 * t)
    let sound = thud * .92
    for (const [at, hz] of notes) {
      const age = t - at
      if (age <= 0) continue
      const phase = tau * age * hz
      sound += (.42 * Math.sin(phase) + .13 * Math.sin(phase * 2.06) + .08 * Math.sin(phase * 3.74)) *
        Math.min(1, age * 190) * Math.exp(-3.9 * age)
    }
    data[i] = Math.tanh(sound) * Math.min(1, t * 250, (data.length - 1 - i) / 1400)
  }
  return buffer
}
