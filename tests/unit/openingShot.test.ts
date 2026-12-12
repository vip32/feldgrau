/** @file Checks the opening train's braking, final placement and two-aircraft framing. */

import { expect, test } from 'vitest'
import { crossing } from '../../src/presentation/flight'
import { openingDuration, openingShot } from '../../src/presentation/openingShot'
import { home, limit, maxZoom, project } from '../../src/presentation/view'

test('the approach brakes smoothly to the parked train and normal yard framing', () => {
  let previous = openingShot(0)
  expect(openingShot(-1)).toEqual(previous)
  expect(previous.offset).toBeGreaterThan(0)
  for (let frame = 1; frame <= openingDuration * 30; frame++) {
    const shot = openingShot(frame / 30)
    expect(shot.speed).toBeLessThanOrEqual(previous.speed)
    expect(shot.speed).toBeGreaterThanOrEqual(0)
    expect(previous.offset - shot.offset).toBeCloseTo((previous.speed + shot.speed) / 60, 6)
    expect(shot.view.zoom).toBeLessThanOrEqual(maxZoom)
    expect(Math.abs(shot.view.x)).toBeLessThanOrEqual(limit)
    expect(Math.abs(shot.view.z)).toBeLessThanOrEqual(limit)
    previous = shot
  }
  expect(previous).toMatchObject({ offset: 0, speed: 0, view: home })
  expect(openingShot(openingDuration + 1)).toEqual(previous)
})

test('the formation crosses above the headlamp and clear of the captions', () => {
  const { planes, view, offset } = openingShot(crossing)
  expect(planes).toHaveLength(2)
  for (const size of [{ width: 1280, height: 720 }, { width: 1024, height: 640 }, { width: 640, height: 360 }]) {
    const lamp = project(view, size, { x: offset - 5.4, z: 0 }, 2.47)
    const pair = planes.map(p => project(view, size, p, p.y))
    expect(pair[0].x).toBeLessThan(lamp.x)
    expect(pair[1].x).toBeGreaterThan(lamp.x)
    expect(lamp.y).toBeLessThan(size.height * .64)
    for (const p of pair) {
      expect(p.y).toBeGreaterThan(size.height * .18)
      expect(p.y).toBeLessThan(lamp.y)
      expect(Math.min(p.x, size.width - p.x)).toBeGreaterThan(size.width * .2)
    }
  }
})
