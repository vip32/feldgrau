/** @file Checks fixed strike predictions, blast results, suppression and priority across station versions. */

import { expect, test } from 'vitest'
import { groupPosition } from '../../src/content/field'
import { mission } from '../../src/content/mission'
import { fight, strikeTarget, suggestedStrike } from '../../src/simulation/combat'
import { createRun, earlyStart, issue, rules, tick, ticksPerSecond as hz, type Run } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

test('a confirmed pass locks the predicted ground point across pause, undo and replay', () => {
  const game = new Session()
  game.early()
  game.toggle()
  const run = game.run
  const group = run.groups[0]
  const order = strikeTarget(run, group)
  expect(order).toEqual({ kind: 'raid', lane: group.lane, progress: rules.raidDelay * hz / group.travelTicks })
  expect(game.order(order)).toBe(true)
  expect(run.raid).toBeNull()
  expect(game.preview.raid).toMatchObject(groupPosition(order))
  game.undo()
  expect(game.preview.raid).toBeNull()
  game.order(order)
  game.toggle()
  game.advance(rules.raidDelay * 1000)
  expect(run.events.find(e => e.cause === 'support')?.strike).toMatchObject({ kills: 1 })
  game.advance(30_000)
  const restored = new Session(game.saved)
  expect(restored.run.repelled).toBe(run.repelled)
  expect(restored.run.strikes).toBe(1)
})

test('prediction respects speed, the even ticks of an existing slow, unloading and the gate', () => {
  const run = createRun()
  earlyStart(run)
  const group = run.groups[0]
  group.slowUntil = run.tick + 15
  const target = strikeTarget(run, group)
  for (let i = 0; i < rules.raidDelay * hz; i++) tick(run)
  expect(target.progress).toBe(group.progress)
  expect(strikeTarget(run, { ...group, vehicle: 'tank', progress: .99 }).progress).toBe(1)
  expect(strikeTarget(run, { ...group, vehicle: 'truck', progress: .4 }).progress).toBe(rules.truckStop)
  run.ruleVersion = 11
  expect(strikeTarget(run, group).progress).toBe(group.progress)
})

test('an outer blast survivor stops firing for three seconds but keeps moving, unlike a legacy miss', () => {
  const run = createRun()
  earlyStart(run)
  const tank = run.groups[0]
  Object.assign(tank, { health: 60, maxHealth: 60, vehicle: 'tank', entered: run.tick - 200 })
  const at = groupPosition({ lane: tank.lane, progress: 200 / tank.travelTicks })
  run.groups = [tank, { ...tank, id: 2, vehicle: undefined, health: 4 }]
  run.raid = { x: at.x + 9.9, z: at.z, impactTick: run.tick }
  const old = structuredClone(run)
  old.ruleVersion = 11
  fight(old)
  expect(old.groups[0].health).toBe(60)
  fight(run)
  expect(run.events.find(e => e.cause === 'support')?.strike).toEqual({ hits: 2, kills: 1, suppressed: 1 })
  expect(tank.health).toBe(46)
  const start = tank.progress
  for (let i = 1; i < 3 * hz; i++) tick(run)
  expect(tank.lastShot).toBe(-100)
  expect(tank.progress).toBeGreaterThan(start)
  tick(run)
  expect(tank.lastShot).toBe(run.tick)
})

test('priority shortens at dusk only on current Soldier, and cannot be stacked', () => {
  function duration(difficulty: Run['difficulty'], second: number, version?: Run['ruleVersion']) {
    const run = createRun(1942, false, null, difficulty)
    if (version) run.ruleVersion = version
    run.tick = second * hz
    expect(issue(run, { kind: 'priority' })).toBe(true)
    expect(issue(run, { kind: 'priority' })).toBe(false)
    return (run.priorityUntil - run.tick) / hz
  }
  expect(duration('soldier', mission.story.duskSeconds - 1)).toBe(12)
  expect(duration('soldier', mission.story.duskSeconds)).toBe(8)
  expect(duration('soldier', 590, 11)).toBe(12)
  expect(duration('veteran', 590)).toBe(12)
  expect(duration('recruit', 590)).toBe(12)
})

test('the opening sight favors a cluster at impact, keeps the earliest tie and preserves old selections', () => {
  const run = createRun()
  earlyStart(run)
  const first = run.groups[0]
  const pair = { ...first, lane: (first.lane + 1) % 6 }
  run.groups = [first, pair, { ...pair, progress: .01 }]
  expect(suggestedStrike(run)).toBe(1)
  run.ruleVersion = 11
  expect(suggestedStrike(run)).toBe(0)
})
