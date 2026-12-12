/** @file Checks recovery, visibility windows and the draw budget of mission-time battle effects. */

import { expect, test } from 'vitest'
import { battleFrames, quadLimit, stride } from '../../src/presentation/battleFrames'
import { createRun, rules, ticksPerSecond, type BattleEvent } from '../../src/simulation/run'

const event = (kind: BattleEvent['kind'], id = 1): BattleEvent => ({
  id, kind, tick: 40, from: { x: 4, y: 1.4, z: 2 }, to: { x: -7, y: 0, z: -6 },
})

test('all battle cues expire, replay identically and leave the underlying events unchanged', () => {
  const frame = battleFrames()
  const run = createRun()
  run.events = (['gun', 'burst', 'return', 'shell', 'bomb', 'breach'] as const).map((kind, i) => event(kind, i))
  const original = structuredClone(run.events)
  run.tick = 39
  expect(frame.draw(run, false)).toBe(0)
  run.tick = 43
  const count = frame.draw(run, false)
  const data = frame.vertices.slice(0, count * stride * 4)
  expect(count).toBeGreaterThan(run.events.length)
  expect(data.every(Number.isFinite)).toBe(true)
  expect(frame.draw(run, true)).toBeLessThan(count)
  run.tick = 41 + rules.eventTicks
  expect(frame.draw(run, false)).toBe(0)
  run.tick = 43
  expect(frame.draw(run, false)).toBe(count)
  expect(frame.vertices.slice(0, data.length)).toEqual(data)
  expect(run.events).toEqual(original)
})

test('the warning stays visible without motion and the falling effect starts at the flyover', () => {
  const frame = battleFrames()
  const run = createRun()
  run.raid = { x: 4, z: -6, impactTick: rules.raidDelay * ticksPerSecond }
  const staticCount = frame.draw(run, true)
  expect(staticCount).toBeGreaterThan(0)
  const saved = frame.vertices.slice(0, staticCount * stride * 4)
  run.tick = run.raid.impactTick - ticksPerSecond
  expect(frame.draw(run, false)).toBeGreaterThan(staticCount)
  run.tick = run.raid.impactTick - 1
  expect(frame.draw(run, true)).toBe(staticCount)
  expect(frame.vertices.slice(0, saved.length)).toEqual(saved)
  run.raid = null
  expect(frame.draw(run, false)).toBe(0)
})

test('overlapping effects cannot exceed the preallocated mesh or leave an expired tail', () => {
  const frame = battleFrames()
  const run = createRun()
  const buffer = frame.vertices
  run.tick = 42
  run.events = Array.from({ length: 200 }, (_, id) => event('shell', id))
  expect(frame.draw(run, false)).toBe(quadLimit)
  expect(frame.vertices).toBe(buffer)
  expect(buffer.length).toBe(quadLimit * stride * 4)
  expect(buffer.every(Number.isFinite)).toBe(true)
  expect(frame.draw(createRun(), false)).toBe(0)
})

test('a successful crossing has no defeat explosion at the station', () => {
  const run = createRun()
  run.events = [event('breach')]
  run.tick = 41
  expect(battleFrames().draw(run, false)).toBe(0)
})
