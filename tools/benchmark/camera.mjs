/** @file Replays a camera route through the production controls inside Chromium. */

/**
 * Run one lap in the page, or stop at a screenshot position. Playwright serializes
 * this function, so it must have no dependencies on the surrounding Node process.
 * The yard queues its draw before each sampling callback in the same frame.
 *
 * @param {'lap'|'wide'|'close'} mode - Full lap or untimed screenshot stop.
 * @returns The intervals in milliseconds grouped by bearing and movement, plus
 *   the count of frames with an active flyover. Screenshot stops return no data.
 * @throws If the flyover is absent, the view stalls, a zoom check fails or a turn times out.
 */
export async function replay(mode) {
  const canvas = document.querySelector('#yard')
  const outline = document.querySelector('#selected')
  const overlay = document.querySelector('#overlay')
  const needle = document.querySelector('#needle')
  const zoom = document.querySelector('[data-action="zoomReset"]')
  const key = value => window.dispatchEvent(new KeyboardEvent('keydown', { key: value }))
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const checkZoom = expected => {
    if (zoom.textContent !== expected) throw new Error('Unexpected zoom at checkpoint ' + expected)
  }

  // Compose each shot before restarting the pass. Match the weather clock's
  // stall limit, then let the paused frame reach the compositor before capture.
  async function freezePass() {
    key('g')
    let last = await frame(), elapsed = 0
    while (elapsed < 4250) {
      const now = await frame()
      elapsed += Math.min(100, now - last)
      last = now
    }
    if (overlay.dataset.flight !== 'passing') throw new Error('Missing flyover at ' + mode + ' stop')
    key('f')
    await frame()
    await frame()
  }

  key('r')
  key('1')
  key('-')
  key('-')
  await frame()
  await frame()
  checkZoom('80%')
  if (mode === 'wide') return freezePass()

  if (mode === 'lap') key('g')
  const samples = []
  let flyoverFrames = 0
  let previous = outline.getAttribute('points')
  async function record(leg) {
    const time = await frame()
    const points = outline.getAttribute('points')
    if (document.hidden || !points || points === previous) {
      throw new Error('Expected a visible camera update on ' + leg)
    }
    // Reading the existing flag avoids a layout query or a protocol round trip.
    if (overlay.dataset.flight === 'passing') flyoverFrames++
    previous = points
    samples.push({ time, leg })
  }

  for (let turn = 0; turn < 4; turn++) {
    const bearing = 34 + turn * 90
    const box = outline.getBoundingClientRect()
    const clientX = Math.round(box.x + box.width / 2)
    const clientY = Math.round(box.y + box.height / 2)
    for (const deltaY of [-25, 25]) {
      // One wheel event per frame. The off-centre anchor pans while zooming.
      for (let step = 0; step < 24; step++) {
        canvas.dispatchEvent(new WheelEvent('wheel', { clientX, clientY, deltaY }))
        await record(bearing + (deltaY < 0 ? '-in' : '-out'))
      }
      checkZoom(deltaY < 0 ? '185%' : '80%')
      if (mode === 'close' && turn === 1 && deltaY < 0) return freezePass()
    }
    key('e')
    const deadline = performance.now() + 5000
    do {
      await record(bearing + '-turn')
      if (performance.now() > deadline) throw new Error('Camera turn did not complete')
    } while (Math.abs(needle.transform.baseVal.getItem(0).angle + bearing + 90) > 0.001)
  }

  // Charge the interval until the next callback to the frame just drawn.
  // The final callback closes the last interval without adding an idle sample.
  const finish = await frame()
  if (!flyoverFrames) throw new Error('No active flyover during camera lap')
  const legs = {}
  for (const [i, sample] of samples.entries()) {
    const next = samples[i + 1]?.time ?? finish
    const intervals = legs[sample.leg] ??= []
    intervals.push(Number((next - sample.time).toFixed(3)))
  }
  return { intervalsMs: legs, flyoverFrames }
}
