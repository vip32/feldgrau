/** @file Checks frame-time aggregation, rounding and rejection of unusable benchmark samples. */

import { expect, test } from 'vitest'
import { summarize } from '../../tools/benchmark/stats.mjs'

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
