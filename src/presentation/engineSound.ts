/** @file Synthesizes two moving aircraft engines for the rail yard flyover with Web Audio. */

type Source = { pan: number; distance: number; approach: number }

// Generate one mono loop on demand. A rough low pulse and its overtones
// modulate filtered noise, so the sound retains texture on small speakers.
function engineLoop(context: AudioContext) {
  const rate = 24000
  const loop = context.createBuffer(1, rate * 4, rate)
  const samples = loop.getChannelData(0)
  const overlap = rate * .04
  let bass = 0, air = 0, flutter = 0
  for (let i = 0; i < samples.length + overlap; i++) {
    const noise = Math.random() * 2 - 1
    bass += .035 * (noise - bass)
    air += .2 * (noise - air)
    flutter += .001 * (noise - flutter)
    const t = 2 * Math.PI * i / rate
    const phase = 26 * t + .26 * Math.sin(2 * t) + .1 * Math.sin(3.25 * t) + 4 * flutter
    const pulse = Math.sin(3 * phase)
    const rumble = .16 * Math.sin(2 * phase) + .21 * pulse + .13 * Math.sin(6 * phase + pulse)
    const rush = (2.1 * bass + .58 * air + .08 * noise) * (.86 + .38 * pulse)
    const value = Math.tanh(1.5 * (rumble + rush))
    // Crossfade the extra 40 ms into the beginning to mask the loop seam.
    const j = i - samples.length
    if (j < 0) samples[i] = value
    else samples[j] = value + (samples[j] - value) * j / overlap
  }
  return loop
}

function voice(context: AudioContext, loop: AudioBuffer, index: number) {
  const source = context.createBufferSource()
  const filter = context.createBiquadFilter()
  const level = context.createGain()
  const stereo = context.createStereoPanner()
  source.buffer = loop
  source.loop = true
  filter.type = 'lowpass'
  filter.Q.value = -3
  level.gain.value = 0
  source.connect(filter).connect(level).connect(stereo).connect(context.destination)
  source.onended = () => stereo.disconnect()
  // Different starting phases and pitches keep the pair from sounding in unison.
  source.start(0, index * 1.7)
  function move({ pan, distance, approach }: Source) {
    const now = context.currentTime
    const near = Math.max(0, 1 - distance / 85)
    const pitch = (index ? .975 : 1.015) * (1 + .115 * approach)
    source.playbackRate.setTargetAtTime(pitch, now, .045)
    filter.frequency.setTargetAtTime(360 + 3700 * near * near, now, .05)
    level.gain.setTargetAtTime(.32 * near * near, now, .035)
    stereo.pan.setTargetAtTime(.94 * pan, now, .025)
  }
  function stop() {
    const now = context.currentTime
    level.gain.setTargetAtTime(0, now, .006)
    source.stop(now + .05)
  }
  return { move, stop }
}

/**
 * Create a silent flyover mixer. Call `enable` from a user gesture to open
 * the audio device. It returns false when the browser cannot play audio.
 * While enabled, pass at most two sources to `update` in stable order.
 * Pan and approach range from -1 to 1 (positive means right and inbound,
 * respectively). Distance is in yard metres, falling silent at 85 metres.
 * Call `silence` on pause, mute or tab hide. It releases both sources after
 * a short fade and retains the generated loop for the next flyover.
 * Pass an existing audio context to mix with other sounds on one device.
 * The owner of a supplied context is responsible for closing it. The context
 * getter exposes the current device for other mixers without opening another.
 */
export function engineSound(sharedContext?: AudioContext) {
  let context = sharedContext
  let loop: AudioBuffer | undefined
  const voices: ReturnType<typeof voice>[] = []
  async function enable() {
    try {
      if (sharedContext?.state === 'closed') return false
      if (!context || context.state === 'closed') {
        voices.length = 0
        context = new AudioContext()
      }
      if (!context.createStereoPanner) return false
      if (context.state !== 'running') await context.resume()
      loop ??= engineLoop(context)
      return context.state === 'running'
    } catch {
      return false
    }
  }
  function silence() {
    for (const engine of voices) engine.stop()
    voices.length = 0
  }
  function update(sources: readonly Source[]) {
    if (!context || !loop || context.state !== 'running') return silence()
    const count = Math.min(sources.length, 2)
    while (voices.length > count) voices.pop()!.stop()
    for (let i = 0; i < count; i++) {
      voices[i] ??= voice(context, loop, i)
      voices[i].move(sources[i])
    }
  }
  return { enable, silence, update, context: () => context }
}
