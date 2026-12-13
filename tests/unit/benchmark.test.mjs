/** @file Checks frame timing, build identity and rejection of unusable hardware samples. */

import { expect, test } from 'vitest'
import { validateViewer } from '../../tools/benchmark/archive.mjs'
import { currentWave } from '../../tools/benchmark/currentWave.mjs'
import { buildLocation, verifyCache, verifyGraphics } from '../../tools/benchmark/guards.mjs'
import { summarize, summarizeBearings } from '../../tools/benchmark/stats.mjs'

test('computes FPS over elapsed time and leaves frame order intact', () => {
  const intervals = Object.freeze([50, 20, 10, 80])
  expect(summarize(intervals)).toEqual({
    frames: 4, durationMs: 160, fps: 25, medianMs: 35, p95Ms: 80, worstMs: 80, over50ms: 1,
  })
})

test('uses nearest rank even when the slowest frame is an outlier', () => {
  const samples = Array.from({ length: 19 }, (_, i) => i + 1)
  expect(summarize([200, ...samples])).toMatchObject({ p95Ms: 19, worstMs: 200 })
  expect(summarize([200, ...samples, 20])).toMatchObject({ medianMs: 11, p95Ms: 20 })
})

test('rounds a single frame only after computing the rate', () => {
  expect(summarize([1000 / 60])).toEqual({
    frames: 1, durationMs: 16.67, fps: 60, medianMs: 16.67, p95Ms: 16.67, worstMs: 16.67, over50ms: 0,
  })
})

test('counts stalls before rounding and excludes exactly 50 ms', () => {
  expect(summarize([50, 50.004, 49.996])).toMatchObject({ fps: 20, worstMs: 50, over50ms: 1 })
})

test('rejects empty or invalid samples and numerical overflow', () => {
  for (const invalid of [null, 16, [], [0], [-1], [1, NaN], [Infinity], ['16'], Array(1),
    [Number.MAX_VALUE, Number.MAX_VALUE], [Number.MIN_VALUE]]) {
    expect(() => summarize(invalid)).toThrow()
  }
})

function lap() {
  const intervalsMs = {}
  for (const angle of [34, 124, 214, 304]) {
    for (const motion of ['in', 'out', 'turn']) intervalsMs[angle + '-' + motion] = [10]
  }
  return { intervalsMs }
}

test('pools individual intervals and charges a slow turn to its starting bearing', () => {
  const second = lap()
  second.intervalsMs['124-turn'] = [60, 30]
  const { byBearing, slowestBearings } = summarizeBearings([lap(), second])
  expect(byBearing[124]).toEqual(summarize([10, 10, 10, 10, 10, 60, 30]))
  expect(byBearing[214]).toMatchObject({ fps: 100, frames: 6 })
  expect(slowestBearings).toEqual([124])
})

test('preserves reported ties and rejects incomplete laps', () => {
  const second = lap()
  second.intervalsMs['34-in'] = [10.001]
  expect(summarizeBearings([lap(), second]).slowestBearings).toEqual([34, 124, 214, 304])
  second.intervalsMs['304-out'] = []
  expect(() => summarizeBearings([lap(), second])).toThrow('304-out')
})

test.each([1, 3])('the standalone %ix fixture records the last priority order before wave ten', speed => {
  const record = JSON.parse(currentWave(speed))
  expect(record).toMatchObject({ version: 9, tick: 11188, speed })
  expect(record.commands.at(-1)).toEqual({ tick: 10560, order: { kind: 'priority' } })
})

test('requires a full source revision for archived builds and refuses to relabel local builds', () => {
  const head = 'a'.repeat(40)
  const revision = 'b'.repeat(40)
  expect(buildLocation(undefined, undefined, head)).toEqual({ directory: 'dist', revision: head })
  expect(buildLocation('snapshot', revision, head)).toEqual({ directory: 'snapshot', revision })
  expect(buildLocation(undefined, revision, undefined)).toEqual({ directory: 'dist', revision })
  expect(() => buildLocation('snapshot', undefined, head)).toThrow()
  expect(() => buildLocation('snapshot', 'invalid', head)).toThrow()
  expect(() => buildLocation(undefined, revision, head)).toThrow()
  expect(() => buildLocation(undefined, undefined, undefined)).toThrow()
})

test('rejects empty or mislabeled cache passes and impossible script counts', () => {
  verifyCache('cold', { scripts: 2, cachedScripts: 0 })
  verifyCache('warm', { scripts: 2, cachedScripts: 2 })
  for (const [cache, scripts, cachedScripts] of [
    ['cold', 1, 1], ['warm', 1, 0], ['warm', 0, 0], ['cold', 0, 0],
    ['warm', 1, 2], ['warm', 1, -1], ['cold', 1, undefined], ['unknown', 1, 1],
  ]) {
    expect(() => verifyCache(cache, { scripts, cachedScripts })).toThrow()
  }
})

test('checks preset, physical drawing buffer and hardware adapter before timing', () => {
  const viewport = { width: 1280, height: 720 }
  const graphics = { ...viewport, preset: 'low', renderer: 'Mesa Intel' }
  verifyGraphics(graphics, 'low', viewport, 'intel')
  expect(() => verifyGraphics(graphics, 'low', viewport, 'Radeon')).toThrow()
  for (const change of [{ preset: 'medium' }, { width: 1279 }, { height: 719 }]) {
    expect(() => verifyGraphics({ ...graphics, ...change }, 'low', viewport)).toThrow()
  }
  for (const renderer of ['SwiftShader', 'Mesa llvmpipe', 'WARP', 'Microsoft Basic Render Driver', '', '  ']) {
    expect(() => verifyGraphics({ ...graphics, renderer }, 'low', viewport)).toThrow()
  }
})

function visit() {
  const line = {
    id: 'line', durationMs: 4000, draws: 201, intervalsMs: Array(200).fill(20),
    width: 644, height: 375, clientWidth: 644, clientHeight: 375,
  }
  return {
    cache: 'warm', load: { scripts: 4, cachedScripts: 4 }, viewerLoad: { scripts: 3, cachedScripts: 3 },
    firstMs: 88, switchesMs: Array(8).fill(51), platesMs: Array(4).fill(75),
    line, stuka: { ...line, id: 'stuka' },
    film: {
      id: 'line', durationMs: 9000, draws: 451, intervalsMs: Array(450).fill(20), voiceSeconds: 8.9,
      width: 1193, height: 359, clientWidth: 1193, clientHeight: 359,
    },
    idle: { ...line, id: 'truck', durationMs: 2000, draws: 0, intervalsMs: [] },
  }
}

test('a warm yard cannot hide missing or cold lazy viewer scripts', () => {
  const sample = visit()
  validateViewer(sample)
  for (const viewerLoad of [
    { scripts: 0, cachedScripts: 0 }, { scripts: 3, cachedScripts: 0 }, { scripts: 3, cachedScripts: 2 },
  ]) expect(() => validateViewer({ ...sample, viewerLoad })).toThrow(/cache/)
  const cold = { ...sample, cache: 'cold', load: { scripts: 4, cachedScripts: 0 } }
  validateViewer({ ...cold, viewerLoad: { scripts: 3, cachedScripts: 0 } })
  expect(() => validateViewer(cold)).toThrow(/cache/)
})

test('requires both active subjects, valid drawing buffers and a separate static truck sample', () => {
  const sample = visit()
  validateViewer(sample)
  for (const change of [
    { stuka: sample.line }, { line: { ...sample.line, width: 0 } }, { line: { ...sample.line, height: -1 } },
    { stuka: { ...sample.stuka, durationMs: 2000 } }, { stuka: { ...sample.stuka, durationMs: NaN } },
    { line: { ...sample.line, draws: 1, intervalsMs: [] } }, { line: { ...sample.line, draws: 80 } },
    { idle: { ...sample.idle, id: 'line' } }, { idle: { ...sample.idle, durationMs: 250 } },
    { idle: { ...sample.idle, draws: 1 } },
  ]) {
    expect(() => validateViewer({ ...sample, ...change })).toThrow()
  }
})

test('rejects a desk buffer left in place after the film canvas resizes', () => {
  const sample = visit()
  for (const change of [{ width: 644, height: 375 }, { width: 1192 }, { height: 358 }]) {
    expect(() => validateViewer({ ...sample, film: { ...sample.film, ...change } })).toThrow()
  }
})

test('rejects an orbit that freezes after two draws 16 ms apart', () => {
  const sample = visit()
  expect(() => validateViewer({ ...sample, line: { ...sample.line, draws: 2, intervalsMs: [16] } })).toThrow()
})

test('allows at most 100 ms outside the measured intervals', () => {
  const sample = visit()
  const line = { ...sample.line, draws: 196, intervalsMs: Array(195).fill(20) }
  expect(validateViewer({ ...sample, line }).line.fps).toBe(50)
  expect(() => validateViewer({ ...sample, line: { ...line, durationMs: 4001 } })).toThrow()
})

test('rejects incomplete or invalid first frame, file switch and manual timings', () => {
  const sample = visit()
  for (const change of [{ firstMs: 0 }, { switchesMs: [] }, { platesMs: [42] }, { platesMs: [5, 6, 7, NaN] }]) {
    expect(() => validateViewer({ ...sample, ...change })).toThrow()
  }
})

test('rejects short films or narration that did not advance through eight seconds', () => {
  const sample = visit()
  for (const change of [{ durationMs: 2999 }, { voiceSeconds: 0 }, { voiceSeconds: 8 }, { voiceSeconds: Infinity }]) {
    expect(() => validateViewer({ ...sample, film: { ...sample.film, ...change } })).toThrow()
  }
})
