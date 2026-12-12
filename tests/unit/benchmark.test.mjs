/** @file Checks frame-time aggregation, rounding and rejection of unusable benchmark samples. */

import { expect, test } from 'vitest'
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
