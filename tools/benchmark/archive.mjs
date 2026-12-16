/** @file Measure the production viewer on a disposable complete collection. */

import { localBuild } from './wave.mjs'
import { verifyCache } from './guards.mjs'
import { summarize } from './stats.mjs'

const otherUnits = ['reserve', 'stuka', 'line', 'runner', 'guard', 'truck', 'car', 'tank', 'flight']
const ids = ['roof', 'outpost', 'tower', ...otherUnits]
const files = ['crew', ...otherUnits]

/** Return active frame statistics in milliseconds. Reject incomplete visits or unexpected idle draws. */
export function validateViewer(visit) {
  const { cache, viewerLoad } = visit
  verifyCache(cache, viewerLoad)
  if (cache === 'warm' && viewerLoad.cachedScripts !== viewerLoad.scripts) {
    throw new Error('Partially cached viewer scripts ' + JSON.stringify(viewerLoad))
  }
  const summary = {}
  for (const [phase, id, minimumMs] of [
    ['line', 'line', 4000], ['stuka', 'stuka', 4000], ['film', 'line', 8500], ['idle', 'truck', 2000],
  ]) {
    const run = visit[phase]
    if (run.id !== id || !Number.isFinite(run.durationMs) || run.durationMs < minimumMs
      || ![run.width, run.height].every(size => Number.isInteger(size) && size > 0)) {
      throw new Error('Invalid viewer sample for ' + phase + ' on ' + id)
    }
    if (run.width !== run.clientWidth || run.height !== run.clientHeight) {
      throw new Error('Drawing buffer does not match the active canvas for ' + phase)
    }
    if (phase === 'idle') {
      if (run.draws !== 0 || run.intervalsMs.length) throw new Error('Unexpected truck draws at rest: ' + run.draws)
    } else {
      if (run.draws !== run.intervalsMs.length + 1) throw new Error('Incomplete frame timings for ' + phase)
      summary[phase] = summarize(run.intervalsMs)
      // Draw-to-draw FPS excludes both ends. Reject a long freeze outside that interval.
      if (run.durationMs - summary[phase].durationMs > 100) {
        throw new Error('More than 100 ms outside the measured frames for ' + phase)
      }
    }
  }
  if (!Number.isFinite(visit.film.voiceSeconds) || visit.film.voiceSeconds <= 8) {
    throw new Error('Film narration did not advance past eight seconds')
  }
  if (visit.switchesMs.length !== 8 || visit.platesMs.length !== 4) throw new Error('Incomplete file changes')
  for (const times of [[visit.firstMs], visit.switchesMs, visit.platesMs]) summarize(times)
  return summary
}

// Keep the initial yard load separate from scripts imported on first inspection.
function scriptTransfers(skip = 0) {
  const scripts = performance.getEntriesByType('resource').filter(r => r.name.endsWith('.js')).slice(skip)
  return {
    ...(skip === 0 ? { loadMs: Math.round(performance.now()) } : {}),
    scripts: scripts.length,
    cachedScripts: scripts.filter(r => r.transferSize === 0 && r.decodedBodySize > 0).length,
  }
}

// Executes in the page. Count only scene renders and never infer idle fps from compositor callbacks.
async function study(mode) {
  const root = document.querySelector('#archive[open]')
  const stage = root.querySelector('.stage')
  const canvas = stage.querySelector('#yard')
  const gl = canvas.getContext('webgl2')
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const id = stage.dataset.subject
  const idle = mode === 'idle', film = mode === 'film'
  const firstYaw = stage.dataset.yaw
  let rotated = false, channel, voiceSeconds = 0
  // Observe the actual media clock in the disposable tab. Count only the line file.
  const media = HTMLMediaElement.prototype
  const play = media.play
  if (film) media.play = function (...args) {
    if (/\/line(?:-[\w-]+)?\.mp3$/.test(this.src)) channel = this
    return play.apply(this, args)
  }
  const clear = gl.clear
  let drawn = false
  gl.clear = function (mask) {
    if (mask & this.COLOR_BUFFER_BIT) drawn = true
    return clear.call(this, mask)
  }
  const stamps = []
  try {
    const start = await frame()
    drawn = false
    let dimensions
    if (film) root.querySelector('[data-film]').click()
    let now = start, seen = false
    for (;;) {
      if (!film && !idle) {
        const surface = stage.querySelector('[data-surface]')
        surface.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'ArrowRight' }))
      }
      now = await frame()
      if (document.hidden || stage.dataset.subject !== id || stage.dataset.state !== 'ready') {
        throw new Error('Viewer lost the active subject during ' + mode)
      }
      if (drawn && stage.dataset.yaw !== firstYaw) rotated = true
      if (channel && !channel.paused && !channel.muted && channel.volume) {
        voiceSeconds = Math.max(voiceSeconds, channel.currentTime)
      }
      if (film) {
        if (root.dataset.view === 'film') seen = true
        else if (seen) break
        if (now - start > 14000) throw new Error('Film did not return to inspection')
      }
      // At device scale 1, sample both sizes together after the film resize has settled.
      if (!dimensions && now - start >= 1000 && (drawn || idle)) {
        dimensions = {
          width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
          clientWidth: canvas.clientWidth, clientHeight: canvas.clientHeight,
        }
      }
      if (drawn) stamps.push(now)
      drawn = false
      if (!film && now - start >= (idle ? 2000 : 4000)) break
    }
    if (!film && !idle && !rotated) throw new Error('Stationary camera in orbit run')
    if (stage.dataset.subject !== id || root.dataset.view !== 'desk') throw new Error('Unexpected viewer state')
    const intervalsMs = stamps.slice(1).map((t, i) => Number((t - stamps[i]).toFixed(2)))
    return {
      id, ...(film ? { voiceSeconds } : {}), ...dimensions,
      durationMs: Math.round(now - start), draws: stamps.length, intervalsMs,
    }
  } finally {
    delete gl.clear
    if (film) media.play = play
  }
}

// The stage only becomes ready after the shader and model have rendered. Allow that frame to paint.
async function change({ id, plates }) {
  const root = document.querySelector('#archive[open]')
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const visible = element => element?.checkVisibility({ visibilityProperty: true })
  const start = performance.now()
  root.querySelector('[data-file="' + id + '"]').click()
  const ready = () => root.querySelector('.stage[data-state="ready"][data-subject="' + id + '"] #yard')
  while (!visible(ready())) {
    if (document.hidden || performance.now() - start > 6000) throw new Error('File did not load ' + id)
    await frame()
  }
  await frame()
  if (!visible(ready()) || root.dataset.view !== 'desk') throw new Error('Unexpected viewer state for ' + id)
  const loadMs = Number((performance.now() - start).toFixed(2))
  if (!plates) return { loadMs }

  const canvases = () => [...root.querySelectorAll('.manual canvas[data-plate]')]
  const previous = new Set(canvases())
  const begin = performance.now()
  root.querySelector('[data-manual]').click()
  while (root.dataset.view !== 'manual' || canvases().filter(c => !previous.has(c) && visible(c)).length !== 3) {
    if (document.hidden || performance.now() - begin > 6000) throw new Error('Manual did not load for ' + id)
    await frame()
  }
  await frame()
  return { loadMs, platesMs: Number((performance.now() - begin).toFixed(2)) }
}

/**
 * Measure cold and warm archive visits in one temporary browser context.
 * Record frame and load times in milliseconds, heap usage in bytes and idle draws separately.
 * Throw if the selected files, sound, renderer or cache state do not match the route.
 */
export async function benchmarkArchive(browser, assets, viewport, configure) {
  const session = await browser.newBrowserCDPSession()
  const { gpu } = await session.send('SystemInfo.getInfo')
  const devices = gpu.devices.map(({ vendorId, deviceId, driverVendor, driverVersion }) =>
    ({ vendorId, deviceId, driverVendor, driverVersion }))
  await session.detach()
  const server = await localBuild(assets)
  const runs = []
  let graphics, context
  try {
    context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
    await context.addInitScript(ids => {
      const collection = { version: 1, discovered: ids, viewed: ids, read: ids }
      localStorage.setItem('feldgrau.stalingrad.units', JSON.stringify(collection))
    }, ids)
    const page = await context.newPage()
    const cdp = await context.newCDPSession(page)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    async function memory() {
      await cdp.send('HeapProfiler.collectGarbage')
      const heap = await cdp.send('Runtime.getHeapUsage')
      return { ...heap, ...await cdp.send('Memory.getDOMCounters') }
    }
    async function open() {
      await page.keyboard.press('9')
      await page.locator('#archive[open][data-view="index"]').waitFor()
    }
    async function close() {
      await page.locator('#archive [data-close]').click()
      await page.locator('#archive').waitFor({ state: 'hidden' })
    }
    for (const cache of ['cold', 'warm']) {
      const base = 'http://127.0.0.1:' + server.address().port + '/feldgrau/'
      await page.goto(base + '?cache=' + cache)
      await page.locator('[data-entry="direct"]').click()
      await page.locator('#deployment [data-deploy]').click()
      const device = await configure(page)
      if (graphics && device.renderer !== graphics.renderer) throw new Error('Renderer changed between runs')
      graphics = device
      const load = await page.evaluate(scriptTransfers)
      verifyCache(cache, load)
      await page.keyboard.press('Shift+m')
      await page.locator('[data-action="audio"][aria-pressed="true"]').waitFor({ state: 'attached' })
      await page.keyboard.press('F2')
      await page.locator('[data-object="archive"]').waitFor()
      await open()
      const unlocked = await page.locator('#archive [data-file]:not([data-locked])').evaluateAll(nodes =>
        nodes.map(node => node.dataset.file))
      if (unlocked.join() !== files.join()) throw new Error('Expected one entry per unit type')

      const { loadMs: firstMs } = await page.evaluate(change, { id: 'line' })
      const viewerLoad = await page.evaluate(scriptTransfers, load.scripts)
      const line = await page.evaluate(study, 'orbit')
      await page.evaluate(change, { id: 'stuka' })
      const stuka = await page.evaluate(study, 'orbit')
      const switchesMs = [], platesMs = []
      for (let i = 0; i < 8; i++) {
        const id = i % 2 ? 'stuka' : 'line'
        const sample = await page.evaluate(change, { id, plates: i < 4 })
        switchesMs.push(sample.loadMs)
        if (sample.platesMs !== undefined) {
          platesMs.push(sample.platesMs)
          await page.locator('#archive [data-desk]').click()
        }
      }
      await page.evaluate(change, { id: 'line' })
      const film = await page.evaluate(study, 'film')
      await page.evaluate(change, { id: 'truck' })
      const idle = await page.evaluate(study, 'idle')
      await close()
      const visit = { cache, load, viewerLoad, firstMs, line, stuka, film, idle, switchesMs, platesMs }
      const summary = validateViewer(visit)

      const before = await memory()
      for (let i = 0; i < 20; i++) {
        await open()
        await page.evaluate(change, { id: i % 2 ? 'line' : 'stuka' })
        await close()
      }
      const after = await memory()
      if (errors.length) throw new Error(errors.join('\n'))
      console.log(cache, { viewerLoad, firstMs, switchesMs, platesMs, summary, idle: idle.draws })
      runs.push({ ...visit, before, after, summary })
    }
    return { route: 'archive-v1', graphics, devices, runs }
  } finally {
    server.close()
    server.closeAllConnections()
    await context?.close()
  }
}
