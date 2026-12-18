/** @file Checks the late Soldier timetable, targeting, repairs and original checkpoint rules. */

import { expect, test } from 'vitest'
import { flights } from '../../src/content/escalation'
import { mission } from '../../src/content/mission'
import { approaching } from '../../src/simulation/column'
import { fight } from '../../src/simulation/combat'
import { airStep } from '../../src/simulation/crew'
import { createRun, issue, rules, ticksPerSecond as hz, type Run } from '../../src/simulation/run'

test('only Soldier compresses the four arrivals after the last tank, including their fog previews', () => {
  const run = createRun()
  const arrivals = (state: Run) => approaching(state, mission.departureSeconds * hz)
  const before = arrivals({ ...run, ruleVersion: 11 })
  const after = arrivals(run)
  expect(after.map(g => ({ ...g, entered: 0, progress: 0 }))).toEqual(before.map(g => ({ ...g, entered: 0, progress: 0 })))
  expect(after.filter(g => g.entered <= 590 * hz)).toEqual(before.filter(g => g.entered <= 590 * hz))
  expect([...new Set(after.map(g => g.entered / hz))].slice(-5)).toEqual([590, 594.5, 599, 603.5, 608])
  for (const difficulty of ['veteran', 'recruit'] as const) {
    expect(arrivals({ ...run, difficulty }).map(g => g.entered)).toEqual(before.map(g => g.entered))
  }
})

test('the first warning teaches the raid and later pairs mark productive posts before the tower responds', () => {
  function warning(seed: number, flight = flights[2], legacy = false) {
    const run = createRun(seed)
    if (legacy) run.ruleVersion = 11
    for (const id of ['depot', 'store', 'grid4', 'grid3']) {
      expect(issue(run, { kind: id.startsWith('grid') ? 'build' : 'occupy', id })).toBe(true)
    }
    run.posts.forEach((post, i) => { post.credited = [2, 60, 90, 40][i] })
    run.tick = (flight.seconds - rules.airWarningSeconds) * hz
    airStep(run)
    return run
  }
  expect(warning(1942, flights[0]).air?.targets).toEqual(['depot'])
  expect(warning(1942, flights[2], true).air?.targets).toEqual(['depot', 'store'])
  const run = warning(1942)
  expect(run.air?.targets[0]).toBe('grid4')
  expect(run.air?.impactTick).toBe(run.tick + 18 * hz)
  expect(run.air).toEqual(warning(1942).air)
  expect(new Set([1942, 1943, 1944].map(s => warning(s).air!.targets[1]))).toEqual(new Set(['store', 'grid3']))
  run.rm = 350
  expect(issue(run, { kind: 'occupy', id: 'tower' })).toBe(true)
  expect(issue(run, { kind: 'aa', id: 'tower' })).toBe(true)
  expect(run.air?.towerCover).toEqual(['grid4'])
  expect(issue(run, { kind: 'blackout' })).toBe(true)
})

test('damaged rapid crews need seven ticks after dusk, six before and five after repair', () => {
  const run = createRun()
  issue(run, { kind: 'build', id: 'grid4' })
  issue(run, { kind: 'capacity', id: 'grid4' })
  const post = run.posts[0]
  post.damaged = true
  function fires(second: number, since: number) {
    run.tick = second * hz
    post.lastAction = run.tick - since
    run.groups = [{ id: 1, lane: 1, entered: run.tick - 70, travelTicks: 300, progress: 70 / 300,
      vehicle: 'tank', variant: 'line', health: 50, maxHealth: 50, lastShot: run.tick, lastHit: -100, facing: 0 }]
    fight(run)
    return post.lastAction === run.tick
  }
  expect(fires(300, 6)).toBe(true)
  expect(fires(331, 6)).toBe(false)
  expect(fires(332, 7)).toBe(true)
  expect(issue(run, { kind: 'repair', id: post.id })).toBe(true)
  expect(fires(333, 5)).toBe(true)
})

test('only a tower interception extends Soldier relief beyond the three-second flyout', () => {
  for (const [site, legacy, seconds] of [['tower', false, 9], ['tower', true, 3], ['grid2', false, 3]] as const) {
    const run = createRun()
    if (legacy) run.ruleVersion = 11
    issue(run, { kind: 'occupy', id: 'store' })
    issue(run, { kind: site === 'tower' ? 'occupy' : 'build', id: site })
    issue(run, { kind: 'aa', id: site })
    run.tick = (flights[2].seconds - rules.airWarningSeconds) * hz
    airStep(run)
    run.tick = run.air!.impactTick
    airStep(run)
    expect(run.intercepted).toBe(1)
    run.tick += seconds * hz - 1
    airStep(run)
    expect(run.air).not.toBeNull()
    run.tick++
    airStep(run)
    expect(run.air).toBeNull()
  }
})
