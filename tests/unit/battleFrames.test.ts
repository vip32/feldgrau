/** @file Checks recovery, visibility windows and the draw budget of mission-time battle effects. */

import { expect, test } from 'vitest'
import { impactPocket } from '../../src/presentation/aftermath'
import { hostilePose } from '../../src/presentation/airRaid'
import { supportFlight } from '../../src/presentation/flight'
import { combatView, project } from '../../src/presentation/view'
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

// Read the centre and direction of each falling silhouette from the live vertex range.
function drops(frame: ReturnType<typeof battleFrames>, run: ReturnType<typeof createRun>, reduced = false, low = false) {
  const count = frame.draw(run, reduced, low)
  const result = []
  for (let i = 0; i < count * 4 * stride; i += 4 * stride) {
    if (frame.vertices[i + 11] !== 5) continue
    const [x, y, z, , , dy] = frame.vertices.subarray(i, i + 6)
    result.push({ x, y, z, dy })
  }
  return result
}

test('the two support drops separate from their own aircraft and converge on the fixed marker', () => {
  const frame = battleFrames(), run = createRun()
  run.raid = { x: 4, z: -6, impactTick: 40 }
  expect(drops(frame, run)).toHaveLength(0)
  run.tick = 14
  const release = drops(frame, run)
  expect(release).toHaveLength(1)
  const lead = supportFlight(run.raid, -1.3)[0]
  expect(release[0].x).toBeCloseTo(lead.x)
  expect(release[0].z).toBeCloseTo(lead.z)
  expect(release[0].y).toBeLessThan(lead.y)
  run.tick = 21
  const pair = drops(frame, run)
  expect(pair).toHaveLength(2)
  const wing = supportFlight(run.raid, -.95)[1]
  expect(pair[1].x).toBeCloseTo(wing.x)
  expect(pair[1].z).toBeCloseTo(wing.z)
  expect(pair[0].y).toBeLessThan(release[0].y)
  expect(pair[1].y).toBeLessThan(wing.y)
  expect(drops(frame, run, true)).toHaveLength(0)
  expect(drops(frame, run, false, true)).toEqual(pair)
  run.tick = 39
  const last = drops(frame, run)
  expect(last).toHaveLength(2)
  for (const drop of last) {
    expect(Math.hypot(drop.x - 4, drop.z + 6)).toBeLessThan(1)
    expect(drop.y).toBeLessThan(2)
    expect(drop.dy).toBeLessThan(pair[0].dy)
  }
  run.tick = 40
  expect(drops(frame, run)).toHaveLength(0)
})

test('a hostile drop lands on the visible roof scar and disappears immediately if cover changes', () => {
  const frame = battleFrames(), run = createRun()
  run.air = { impactTick: 200, targets: ['store', 'depot'], covered: ['store'], blackout: false }
  run.tick = 175
  expect(drops(frame, run)).toHaveLength(0)
  run.tick++
  const released = drops(frame, run)
  expect(released).toHaveLength(1)
  const plane = hostilePose(run, 1, false)!
  expect(released[0].x).toBeCloseTo(plane.x)
  expect(released[0].z).toBeCloseTo(plane.z)
  expect(released[0].y).toBeLessThan(plane.y)
  run.tick = 190
  run.air.blackout = true
  const midway = drops(frame, run, false, true)
  expect(midway).toHaveLength(1)
  expect(drops(frame, run, true)).toHaveLength(0)
  run.air.covered.push('depot')
  expect(drops(frame, run)).toHaveLength(0)
  run.air.covered = []
  expect(drops(frame, run)).toHaveLength(2)
  run.tick = 199
  const last = drops(frame, run)[1]
  const roof = impactPocket({ x: -5, z: 7.8, site: 'depot', tick: 200 })
  expect(Math.hypot(last.x - roof.x, last.z - roof.z, last.y - roof.y)).toBeLessThan(1.2)
  run.tick++
  expect(drops(frame, run)).toHaveLength(0)
  run.tick = 190
  run.air.covered = ['store']
  expect(drops(frame, run)).toEqual(midway)
  expect(drops(frame, createRun())).toHaveLength(0)
})

test('overlapping passes keep all four drops even when the effect batch fills up', () => {
  const frame = battleFrames(), run = createRun()
  run.tick = 100
  run.raid = { x: -10, z: -8, impactTick: 114 }
  run.air = { impactTick: 116, targets: ['tower', 'grid1'], covered: [], blackout: false }
  run.events = Array.from({ length: 150 }, (_, id) => ({ ...event('shell', id), tick: 96 }))
  expect(drops(frame, run)).toHaveLength(4)
  expect(frame.draw(run, false)).toBe(quadLimit)
})

test('both hostile silhouettes clear their aircraft in the starting station view before the last half second', () => {
  const frame = battleFrames(), run = createRun()
  run.air = { impactTick: 200, targets: ['store', 'depot'], covered: [], blackout: false }
  run.tick = 188
  const screen = { width: 1280, height: 720 }
  const pair = drops(frame, run)
  expect(pair).toHaveLength(2)
  for (const [i, drop] of pair.entries()) {
    const plane = hostilePose(run, i, false)!
    const start = project(combatView, screen, plane, plane.y)
    const point = project(combatView, screen, drop, drop.y)
    expect(point.y).toBeGreaterThan(135)
    expect(Math.hypot(start.x - point.x, start.y - point.y)).toBeGreaterThan(70)
  }
})
