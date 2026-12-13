/** @file Measures wave ten through the production UI with cold and warm browser caches. */

import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { once } from 'node:events'
import { verifyCache } from './guards.mjs'
import { summarize } from './stats.mjs'

// Recorded through Session on the Soldier timetable. The production loader must
// regenerate this exact checkpoint, including the wave boundary and balances.
function ninthWave(speed) {
  return JSON.stringify({
    version: 7, seed: 1942, difficulty: 'soldier', training: false, instructor: null, wave: 9, tick: 11204, speed,
    commands: [
      { tick: 0, order: { kind: 'occupy', id: 'store' } },
      { tick: 0, order: { kind: 'capacity', id: 'store' } },
      { tick: 0, order: { kind: 'occupy', id: 'depot' } },
      { tick: 0, order: { kind: 'capacity', id: 'depot' } },
      { tick: 0, order: { kind: 'delivery' } },
      { tick: 4300, order: { kind: 'reply', choice: 'schedule' } },
      { tick: 6600, order: { kind: 'build', id: 'grid3' } },
      { tick: 6600, order: { kind: 'range', id: 'grid3' } },
      { tick: 6600, order: { kind: 'occupy', id: 'tower' } },
      { tick: 6600, order: { kind: 'aa', id: 'tower' } },
      { tick: 9000, order: { kind: 'assign', cargo: 'passengers' } },
    ],
  })
}

// Playwright routing turns off the HTTP cache. Serve only the already hashed
// production files, over loopback, and cache fingerprinted assets between visits.
/** Serve the hashed files to a disposable browser with normal HTTP caching. */
export async function localBuild(assets) {
  const types = {
    '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
    '.mp3': 'audio/mpeg', '.woff': 'font/woff', '.woff2': 'font/woff2',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
  }
  const files = new Map([...assets].map(([url, file]) => [new URL(url).pathname, file]))
  const server = createServer(async (req, res) => {
    const file = files.get(req.url.split('?')[0])
    if (!file) return res.writeHead(404).end()
    try {
      const body = await readFile(file)
      res.writeHead(200, {
        'Content-Type': types[extname(file)] ?? 'application/octet-stream',
        'Content-Length': body.length,
        'Cache-Control': file.endsWith('.html') ? 'no-store' : 'public,max-age=3600,immutable',
      }).end(body)
    } catch { res.writeHead(500).end() }
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return server
}

// Executed inside the page. A callback can fire even when the game skips its
// draw. Count only callbacks with a WebGL colour clear as rendered intervals.
async function sample({speed, expected}) {
  const get = selector => document.querySelector(selector)
  const hud = get('#overlay')
  const elapsed = get('#elapsed')
  const zoom = get('[data-action="zoomReset"]')
  const needle = get('#needle')
  const key = value => window.dispatchEvent(new KeyboardEvent('keydown', { key: value }))
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  if (hud.dataset.mode !== 'paused' || hud.dataset.cleared !== '9' || hud.dataset.radio !== 'schedule'
    || get('.speed').textContent !== speed + '×' || get('.timetable').dataset.delivery !== 'arrived') {
    throw new Error('Expected the verified wave nine checkpoint at ' + speed + 'x')
  }

  key('r')
  key('2')
  key('-')
  key('-')
  await frame()
  await frame()
  key('n')
  const start = get('[data-play="jump"]')
  if (!start || start.disabled) throw new Error('Cannot start wave ten')
  const gl = get('#yard').getContext('webgl2')
  const clear = gl.clear
  let drawn = false
  gl.clear = function (mask) {
    if (mask & this.COLOR_BUFFER_BIT) drawn = true
    return clear.call(this, mask)
  }

  try {
    let lastFrame, lastDraw, current = 0, activeFrames = 0, peakSquads = 0
    const checked = new Set()
    const seen = new Set()
    let called = false
    const cadenceMs = []
    const intervalsMs = {}
    const deadline = performance.now() + 70000
    start.click()
    for (;;) {
      const time = await frame()
      if (document.hidden || performance.now() > deadline || hud.dataset.mode !== 'playing') {
        throw new Error('Wave ten stalled, paused or left the foreground')
      }
      if (lastFrame !== undefined) cadenceMs.push(Number((time - lastFrame).toFixed(3)))
      lastFrame = time
      if (!drawn) continue
      drawn = false
      if (!get('[data-action="time"][aria-pressed="true"][aria-busy="false"]') ||
          !get('[data-action="freeze"][aria-pressed="false"]')) {
        throw new Error('Expected dusk with snow running')
      }
      const angle = 34 + Math.floor(current / 2) * 90
      const scale = current % 2 ? 185 : 80
      const leg = angle + '-' + scale
      if (lastDraw !== undefined) {
        const times = intervalsMs[leg] ??= []
        times.push(Number((time - lastDraw).toFixed(3)))
      }
      lastDraw = time
      const count = get('#groups').childElementCount
      if (count) activeFrames++
      peakSquads = Math.max(peakSquads, count)
      if (Math.abs(needle.transform.baseVal.getItem(0).angle + angle) < .001 &&
          zoom.textContent === scale + '%') checked.add(leg)
      for (const unit of get('#groups').querySelectorAll('[data-vehicle]')) seen.add(unit.dataset.vehicle)
      if (!get('#air-warning').hidden && get('[data-coverage="exposed"]')) seen.add('raid')
      if (hud.dataset.cleared === '10') break

      // Change shot every six mission seconds. Include the turn in the
      // incoming view's timing, then verify the actual heading and zoom.
      const [minutes, seconds] = elapsed.textContent.split(':').map(Number)
      const now = minutes * 60 + seconds
      // The command arrives during the raid warning. Use the same first-group selection as K and Enter.
      if (!called && now >= 588 && !get('#support').disabled) {
        key('k')
        get('[data-launch]').click()
        called = true
      }
      if (current < 7 && now >= 570 + (current + 1) * 6) {
        current++
        if (current % 2 === 0) key('e')
        for (let i = 0; i < 6; i++) key(current % 2 ? '+' : '-')
      }
    }
    const save = JSON.parse(localStorage.getItem('feldgrau.stalingrad.checkpoint'))
    if (checked.size !== 8 || !activeFrames || save.wave !== 9 || save.tick !== expected.tick || save.version !== expected.version || !called
      || seen.size !== 4 || Number(get('#health').textContent) <= 0 || !get('[data-action="audio"][aria-pressed="true"]')) {
      throw new Error('Camera route or wave result did not match the recorded playthrough')
    }
    return {
      activeFrames, peakSquads, intervalsMs, cadenceMs, clearedAt: elapsed.textContent,
      station: Number(get('#health').textContent), seen: [...seen], support: called, audio: true,
    }
  } finally { delete gl.clear }
}

/**
 * Run one complete wave at 1× and 3× with cold and warm HTTP caches.
 * Returns browser and draw timings in milliseconds, heap usage in bytes,
 * and verified hardware metadata. Throws on cache, gameplay or graphics drift.
 * All pages, contexts and the loopback file server are temporary.
 */
export async function benchmarkWave(browser, assets, viewport, configure, checkpoint = ninthWave) {
  const session = await browser.newBrowserCDPSession()
  const { gpu } = await session.send('SystemInfo.getInfo')
  const devices = gpu.devices.map(({ vendorId, deviceId, driverVendor, driverVersion }) =>
    ({ vendorId, deviceId, driverVendor, driverVersion }))
  await session.detach()
  const server = await localBuild(assets)
  const runs = []
  let graphics
  try {
    for (const speed of [1, 3]) {
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
      try {
        const recorded = checkpoint(speed)
        await context.addInitScript(save => {
          localStorage.setItem('feldgrau.stalingrad.checkpoint', save)
        }, recorded)
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        const cdp = await context.newCDPSession(page)
        for (const cache of ['cold', 'warm']) {
          const base = 'http://127.0.0.1:' + server.address().port + '/feldgrau/'
          await page.goto(base + '?cache=' + cache)
          await page.locator('[data-entry="continue"]').click()
          await page.locator('#overlay[data-mode="paused"]').waitFor({ state: 'attached' })
          const load = await page.evaluate(async () => {
            await document.fonts.ready
            const scripts = performance.getEntriesByType('resource').filter(r => r.name.endsWith('.js'))
            return {
              loadMs: Math.round(performance.now()),
              scripts: scripts.length,
              cachedScripts: scripts.filter(r => r.transferSize === 0 && r.decodedBodySize > 0).length,
            }
          })
          verifyCache(cache, load)
          const device = await configure(page)
          if (graphics && device.renderer !== graphics.renderer) throw new Error('Renderer changed between runs')
          graphics = device
          const readyMs = await page.evaluate(() => Math.round(performance.now()))
          await page.keyboard.press('Shift+m')
          await page.locator('[data-action="audio"][aria-pressed="true"]').waitFor({ state: 'attached' })
          const heapBefore = await cdp.send('Runtime.getHeapUsage')
          const data = await page.evaluate(sample, {speed, expected: JSON.parse(recorded)})
          const heapAfter = await cdp.send('Runtime.getHeapUsage')
          if (errors.length) throw new Error(errors.join('\n'))
          const summary = summarize(Object.values(data.intervalsMs).flat())
          const byView = Object.fromEntries(Object.entries(data.intervalsMs).map(([k, v]) => [k, summarize(v)]))
          const cadence = summarize(data.cadenceMs)
          console.log(cache, speed + 'x', load, summary)
          runs.push({ speed, cache, ...load, readyMs, heapBefore, heapAfter, summary, cadence, byView, ...data })
        }
      } finally { await context.close() }
    }
  } finally {
    server.close()
    server.closeAllConnections()
  }
  return { route: checkpoint === ninthWave ? 'wave-v6' : 'wave-v9', wave: 10, startTick: 11400, graphics, devices, runs }
}
