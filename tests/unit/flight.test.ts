/** @file Checks flyover framing, engine motion and preset limits independently of Babylon.js. */

import { expect, test } from 'vitest'
import { crossing, duration, engineSources, formation } from '../../src/presentation/flight'
import { pixelRatio, presets } from '../../src/presentation/quality'
import { home, maxZoom, minZoom, project } from '../../src/presentation/view'

const size = { width: 1280, height: 720 }

test('a pass has a finite lifetime and a repeatable pose at a paused time', () => {
  const pass = { origin: home, start: 5 }
  expect(formation(pass, 4.9)).toEqual([])
  expect(formation(pass, 5)).toHaveLength(2)
  const frozen = formation(pass, 5 + crossing)
  expect(formation(pass, 5 + duration)).toEqual([])
  expect(formation(pass, 5 + crossing)).toEqual(frozen)
  expect(formation(pass, 6 + crossing)[0].spin).not.toBe(frozen[0].spin)
})

test('replaying frames both aircraft above the yard at all bearings and zoom limits', () => {
  for (const turn of [0, 1, 2, 3]) for (const zoom of [minZoom, maxZoom]) {
    const origin = { ...home, turn, zoom, x: 7, z: -13 }
    const pass = { origin, start: 0 }
    const pair = formation(pass, crossing)
    const points = pair.map(p => project(origin, size, p, p.y))
    expect(points[1].x - points[0].x).toBeGreaterThan(240)
    for (const p of points) {
      expect(Math.min(p.x, size.width - p.x)).toBeGreaterThan(240)
      expect(p.y).toBeGreaterThan(175)
      expect(p.y).toBeLessThan(310)
    }
    const before = engineSources(formation(pass, crossing - 2), origin)
    const after = engineSources(formation(pass, crossing + 2), origin)
    for (const engine of before) {
      expect(engine.pan).toBeGreaterThan(0)
      expect(engine.approach).toBeGreaterThan(0)
    }
    for (const engine of after) {
      expect(engine.pan).toBeLessThan(0)
      expect(engine.approach).toBeLessThan(0)
    }
    const reverse = engineSources(pair, { ...origin, turn: turn + 2 })
    expect(reverse[0].pan).toBeCloseTo(-engineSources(pair, origin)[0].pan)
  }
})

test('each preset caps both axes without upscaling small windows', () => {
  const large = { width: 3840, height: 2160 }
  for (const key of Object.keys(presets) as (keyof typeof presets)[]) {
    expect(pixelRatio(size, 1, key)).toEqual(1)
    expect(pixelRatio(large, 2, key) * large.height).toBeCloseTo(presets[key].height)
    expect(pixelRatio({ ...large, width: 7680 }, 1, key) * large.height).toBeCloseTo(presets[key].height / 2)
  }
})
