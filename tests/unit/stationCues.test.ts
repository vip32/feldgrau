/** @file Verifies visual-only storm timing, departure staging and station wear on replay. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { departureDuration, departureView } from '../../src/presentation/departureShot'
import { platformActivity, snowFront, stationCues } from '../../src/presentation/stationCues'
import { home, limit, maxZoom, pitch } from '../../src/presentation/view'
import { createRun, ticksPerSecond } from '../../src/simulation/run'

const finish = mission.departureSeconds
const loading = mission.story.defaultSeconds

test('two snow fronts peak before departure while night and roof cover persist', () => {
  for (let t = 0; t <= finish; t += 1) {
    expect(snowFront(t)).toBeGreaterThanOrEqual(0)
    expect(snowFront(t)).toBeLessThanOrEqual(1)
    expect(Math.abs(snowFront(t + 1) - snowFront(t))).toBeLessThan(.05)
  }
  expect(snowFront(150)).toBeGreaterThan(snowFront(0))
  expect(snowFront(453)).toBeGreaterThan(snowFront(515))
  expect(snowFront(575)).toBeGreaterThan(snowFront(453))
  expect(snowFront(finish)).toBeLessThan(snowFront(0))
  const run = createRun()
  expect(stationCues(run, 40, false)).toMatchObject({ night: 0, cover: 0 })
  run.tick = finish * ticksPerSecond
  expect(stationCues(run, 40, false)).toMatchObject({ night: 1, cover: 1 })
})

test('the station sheds circuits by condition and clears every damage cue on retry', () => {
  const run = createRun()
  const pristine = stationCues(run, 0, false)
  const points = [100, 76, 75, 51, 50, 26, 25, 1, 0]
  expect(points.map(station => stationCues({ ...run, station }, 0, false).wear))
    .toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4])
  run.station = 20
  expect(stationCues(run, 10, true)).toMatchObject({ abandoned: true, emergency: true })
  run.station = 0
  run.tick = finish * ticksPerSecond
  expect(stationCues(run, 10, false)).toMatchObject({ emergency: false, signal: 0, pressure: 0, staff: false })
  expect(stationCues(createRun(), 0, false)).toEqual(pristine)
})

test('only the committed load boards and inspectors withdraw before the signal', () => {
  const run = createRun()
  const activity = () => {
    const data = platformActivity(run, false)
    expect(data).toHaveLength(20)
    return data.filter((_, n) => n % 4 === 1).map(z => z > 0)
  }
  run.carriage = 'passengers'
  expect(activity()).toEqual([true, true, false, false, false])
  run.tick = (loading + 9) * ticksPerSecond
  expect(activity()).toEqual([true, false, true, true, false])
  run.carriage = 'archive'
  expect(activity()).toEqual([true, false, false, false, true])
  run.station = 25
  expect(activity()).toEqual([false, false, false, false, true])
  run.station = 100
  run.tick = (finish - 34) * ticksPerSecond
  expect(activity()).toEqual([false, false, false, false, false])
})

test('venting, the semaphore and sliding doors follow mission time without changing any orders', () => {
  const run = createRun()
  run.carriage = 'passengers'
  const sample = (remaining: number, reduced = false) => {
    run.tick = (finish - remaining) * ticksPerSecond
    const saved = structuredClone(run)
    const result = stationCues(run, 21, reduced)
    expect(run).toEqual(saved)
    return result
  }
  expect(sample(60)).toMatchObject({ signal: 0, door: 1, pressure: 0 })
  expect(sample(43).pressure).toBeGreaterThan(0)
  expect(sample(29)).toMatchObject({ signal: 1 })
  expect(sample(28).door).toBeGreaterThan(0)
  expect(sample(27).door).toBe(0)
  expect(sample(1).pressure).toBe(1)
  expect(sample(1, true)).toMatchObject({ flash: 0, pressure: 0, signal: 1, door: 0 })
  expect(sample(60).door).toBe(1)
})

test('both ending shots remain elevated and restore the original camera at either boundary', () => {
  for (const cargo of ['passengers', 'archive'] as const) {
    expect(departureView(home, 0, cargo)).toBe(home)
    expect(departureView(home, departureDuration, cargo)).toBe(home)
    for (let i = 1; i < departureDuration * 30; i++) {
      const view = departureView(home, i / 30, cargo)
      expect(view.elevation).toBeGreaterThanOrEqual(pitch)
      expect(view.zoom).toBeLessThanOrEqual(maxZoom)
      expect(Math.abs(view.x)).toBeLessThanOrEqual(limit)
    }
  }
  expect(departureView(home, 2, 'archive').x).toBeLessThan(0)
  expect(departureView(home, 2, 'passengers').x).toBeGreaterThan(0)
})
