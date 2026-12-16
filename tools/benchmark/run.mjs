/** @file Runs the production camera, wave and archive benchmarks on a hardware-backed Chromium browser. */

import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { cpus, platform, release, totalmem } from 'node:os'
import { resolve, relative } from 'node:path'
import { buildLocation, verifyGraphics } from './guards.mjs'
import { currentWave } from './currentWave.mjs'
import { chromium } from '@playwright/test'
import { replay } from './camera.mjs'
import { benchmarkArchive } from './archive.mjs'
import { benchmarkWave } from './wave.mjs'
import { summarize, summarizeBearings } from './stats.mjs'

const profile = process.argv[2]
const routeName = process.argv[3] ?? 'flyover'
const archive = routeName === 'archive'
const wave = routeName === 'wave' || routeName === 'current-wave'
const resolutions = {
  low: { width: 1280, height: 720 },
  medium: { width: 1920, height: 1080 },
  high: { width: 2560, height: 1440 },
  ultra: { width: 3840, height: 2160 },
}
if (!Object.hasOwn(resolutions, profile) || (!archive && !wave && routeName !== 'flyover')) {
  throw new Error('Usage: npm run benchmark -- low|medium|high|ultra [wave|current-wave|archive]')
}
const viewport = resolutions[profile]
const output = 'benchmark-results/' + routeName + '/' + profile
let head
if (!process.env.BENCHMARK_DIST) {
  try { head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() }
  catch { /* A standalone bundle must identify its source explicitly. */ }
}
const { directory, revision } = buildLocation(process.env.BENCHMARK_DIST, process.env.BENCHMARK_REVISION, head)

// Hash the same production files on each machine before choosing a route.
const origin = 'http://127.0.0.1/feldgrau/'
const assets = new Map()
const hash = createHash('sha256')
const entries = await readdir(resolve(directory), { recursive: true, withFileTypes: true })
const paths = entries.filter(e => e.isFile()).map(e => e.parentPath.replaceAll('\\', '/') + '/' + e.name)
for (const path of paths.sort()) {
  const file = relative(directory, path).replaceAll('\\', '/')
  const url = new URL(file === 'index.html' ? '' : file, origin)
  assets.set(url.href, path)
  hash.update(file).update('\0').update(await readFile(path))
}
if (!assets.has(origin)) throw new Error('Build the production site with npm run build first')

const windows = platform() === 'win32'
const executablePath = process.env.CHROMIUM_PATH ?? (windows ? undefined : '/usr/bin/chromium')
const channel = executablePath ? undefined : 'msedge'
const args = ['--enable-gpu', windows ? '--use-angle=d3d11' : '--use-angle=gl']
// A Windows browser can default to an integrated GPU even on a desktop.
// Select an adapter for this process only and verify the actual WebGL device.
const adapter = process.env.BENCHMARK_ADAPTER_LUID
const expectedRenderer = process.env.BENCHMARK_RENDERER
if (adapter) {
  if (!windows || !/^-?\d+,\d+$/.test(adapter) || !expectedRenderer?.trim()) {
    throw new Error('Windows adapter selection needs a decimal high,low LUID and BENCHMARK_RENDERER')
  }
  args.push('--use-adapter-luid=' + adapter)
}
async function configure(page) {
  // Apply the real preset through the settings control, even with its panel closed.
  // Wait for dusk and any preset resize before checking the drawing buffer.
  await page.locator('#quality').selectOption(profile, { force: true })
  await page.locator('[data-action="time"][aria-pressed="true"][aria-busy="false"]').waitFor({ state: 'attached' })
  const graphics = await page.evaluate(async () => {
    await document.fonts.ready
    const gl = document.querySelector('#yard').getContext('webgl2')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    if (!info) throw new Error('Cannot verify the WebGL 2 renderer')
    return {
      preset: document.querySelector('#quality').value,
      renderer: gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
      width: gl.drawingBufferWidth, height: gl.drawingBufferHeight,
    }
  })
  console.log(profile, graphics)
  verifyGraphics(graphics, profile, viewport, expectedRenderer)
  return graphics
}

const visible = process.env.BENCHMARK_VISIBLE === '1'
const browser = await chromium.launch({ executablePath, channel, args, headless: !visible })
// A minimized browser may suspend the callbacks used by both sampling loops.
const watchdog = setTimeout(() => {
  console.error('Benchmark timed out. Keep the desktop unlocked and the test window visible.')
  void browser.close()
}, wave ? 330_000 : 120_000)
try {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: 'no-preference' })
  // Compare the browser's own callback cadence with a moving camera. Sample
  // the empty page before loading the game so weather cannot affect the control.
  const emptyPage = visible ? summarize(await page.evaluate(async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    for (let i = 0; i < 10; i++) await frame()
    const times = []
    for (let i = 0; i <= 120; i++) times.push(await frame())
    return times.slice(1).map((time, i) => time - times[i])
  })) : undefined
  if (emptyPage) console.log('Empty page', emptyPage)
  const metadata = {
    revision, buildSha256: hash.digest('hex'), profile, visible, emptyPage,
    os: platform() + ' ' + release(), cpu: cpus()[0].model, memoryGiB: Number((totalmem() / 2 ** 30).toFixed(1)),
    browser: (channel === 'msedge' ? 'Edge ' : 'Chromium ') + browser.version(),
    args: args.map(arg => arg.startsWith('--use-adapter-luid=') ? '--use-adapter-luid=<selected>' : arg),
    lighting: 'dusk',
  }
  if (archive) {
    await page.close()
    const result = await benchmarkArchive(browser, assets, viewport, configure)
    await mkdir(output, { recursive: true })
    await writeFile(output + '/archive.json', JSON.stringify({ ...metadata, ...result }) + '\n')
  } else if (wave) {
    await page.close()
    const record = await benchmarkWave(browser, assets, viewport, configure, routeName === 'current-wave' ? currentWave : undefined)
    await mkdir(output, { recursive: true })
    await writeFile(output + '/waves.json', JSON.stringify({ ...metadata, ...record }) + '\n')
  } else await camera(page, metadata)
} finally {
  clearTimeout(watchdog)
  await browser.close()
}

async function camera(page, metadata) {
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('crash', () => errors.push('Browser page crashed'))
  await page.route('**/*', route => {
    const path = assets.get(route.request().url())
    return path ? route.fulfill({ path }) : route.abort()
  })
  await page.goto(origin)
  await page.locator('[data-entry="direct"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await page.locator('#selected').waitFor({ state: 'visible' })
  const graphics = await configure(page)
  await page.evaluate(replay, 'lap')
  const runs = []
  for (let i = 0; i < 3; i++) {
    const { intervalsMs, flyoverFrames } = await page.evaluate(replay, 'lap')
    const summary = summarize(Object.values(intervalsMs).flat())
    console.log('Pass', i + 1, { ...summary, flyoverFrames })
    runs.push({ summary, flyoverFrames, intervalsMs })
  }
  const summary = summarize(runs.flatMap(run => Object.values(run.intervalsMs).flat()))
  const { byBearing, slowestBearings } = summarizeBearings(runs)
  const result = {
    ...metadata, route: 'yard-v1', graphics, warmupLaps: 1, summary, byBearing, slowestBearings, runs,
  }
  await mkdir(output, { recursive: true })
  for (const stop of ['wide', 'close']) {
    await page.evaluate(replay, stop)
    await page.screenshot({ path: output + '/' + stop + '.jpg', quality: 94 })
  }
  if (errors.length) throw new Error(errors.join('\n'))
  await writeFile(output + '/frames.json', JSON.stringify(result, null, 2) + '\n')
  console.log('All passes', summary)
  console.table(byBearing)
  console.log('Slowest starting bearings in degrees', slowestBearings)
}
