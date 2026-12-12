/** @file Checks live wave endings, blocked sightlines and reversible elevated framing. */

import { expect, test } from 'vitest'
import { groupPosition } from '../../src/content/field'
import { finalDefeat, waveRate, waveShot } from '../../src/presentation/waveShot'
import { home, limit, maxZoom, pitch, project } from '../../src/presentation/view'
import { createRun, type Group } from '../../src/simulation/run'

const group: Group = {
  id: 3, lane: 3, progress: .76, variant: 'line', health: 0, maxHealth: 4, facing: 0,
  lastShot: -100, lastHit: 20, entered: 0, travelTicks: 210,
}

test('only a new clear close to an actual defeat starts the shot', () => {
  const run = createRun()
  run.tick = 20
  run.cleared = 1
  expect(finalDefeat(run, 0)).toBeUndefined()
  run.fallen.push({ ...group, fellAt: 20 })
  expect(finalDefeat(run, 0)).toEqual({ ...groupPosition(group), kind: 'infantry' })
  expect(finalDefeat(run, 1)).toBeUndefined()
  run.tick += 7
  expect(finalDefeat(run, 0)).toBeUndefined()
  const wreck = { ...group, lane: 1, fellAt: run.tick, vehicle: 'tank' as const }
  run.wrecks.push(wreck)
  expect(finalDefeat(run, 0)).toEqual({ ...groupPosition(wreck), kind: 'vehicle' })
  run.groups.push({ ...group, health: 2 })
  expect(finalDefeat(run, 0)).toBeUndefined()
  run.groups = []
  const at = { x: 0, y: 0, z: 0 }
  run.events.push({ id: 1, kind: 'breach', tick: run.tick, from: at, to: at })
  expect(finalDefeat(run, 0)).toBeUndefined()
})

test('the elevated shot looks over a blocking roof, keeps the bearing and releases the exact view', () => {
  const base = { ...home, turn: 2, zoom: 1.6 }
  const point = groupPosition(group)
  const size = { width: 1280, height: 720 }
  const focus = waveShot(base, point, 1650, true)
  expect(focus.turn).toBe(base.turn)
  expect(focus.zoom).toBe(maxZoom)
  expect(focus.elevation).toBeGreaterThan(pitch)
  expect(waveShot(base, point, 1650).elevation).toBe(pitch)
  expect(project(focus, size, point).y).not.toBe(project({ ...focus, elevation: pitch }, size, point).y)
  expect(Math.abs(focus.x - point.x)).toBeLessThan(Math.abs(base.x - point.x))
  expect(Math.abs(waveShot(home, { x: 34, z: 0 }, 400).x)).toBeLessThanOrEqual(limit)
  expect(waveShot(base, point, 0)).toBe(base)
  expect(waveShot(base, point, 3850)).toBe(base)
})

test('the push takes over a second, holds the fall in slow motion and releases to every chosen speed', () => {
  const point = groupPosition(group)
  const zoom = (ms: number) => waveShot(home, point, ms).zoom
  expect(zoom(350)).toBeLessThan(1.2)
  expect(zoom(1100)).toBeLessThan(zoom(1350))
  expect(zoom(2450)).toBe(zoom(1350))
  expect(zoom(3150)).toBeCloseTo((home.zoom + maxZoom) / 2)
  for (const speed of [.5, 1, 2, 3]) {
    expect(speed * waveRate(0, speed)).toBeCloseTo(.22)
    expect(speed * waveRate(2450, speed)).toBeCloseTo(.22)
    expect(speed * waveRate(3150, speed)).toBeCloseTo((speed + .22) / 2)
    expect(waveRate(3850, speed)).toBe(1)
  }
})
