/** @file Checks station armor, per-position purchases, mixed attacks and saved orders. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { currentWave } from '../../tools/benchmark/currentWave.mjs'
import { interrupt } from '../../src/simulation/crew'
import { stationVersion } from '../../src/simulation/rules'
import { createRun, issue, tick, ticksPerSecond, type Group } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

const id = 'grid3'
const ap = { kind: 'ap', id } as const
const cost = mission.costs.ap

function field(role: 'capacity' | 'range' | 'aa' = 'capacity') {
  const run = createRun()
  issue(run, { kind: 'build', id })
  issue(run, { kind: role, id })
  return run
}

function target(vehicle?: Group['vehicle'], id = 1): Group {
  return {
    id, vehicle, variant: 'line', health: 80, maxHealth: 80, lane: 4, progress: 0,
    entered: 0, lastShot: 0, travelTicks: 300, lastHit: -1, facing: 0,
  }
}

test('only an existing specialized ground position can pay once, independently of mastery', () => {
  const run = createRun()
  expect(issue(run, ap)).toBe(false)
  expect(issue(run, { kind: 'build', id })).toBe(true)
  expect(issue(run, ap)).toBe(false)
  expect(issue(field('aa'), ap)).toBe(false)
  expect(issue(run, { kind: 'range', id })).toBe(true)
  const post = run.posts[0]
  post.lost = true
  expect(issue(run, ap)).toBe(false)
  post.lost = false
  run.rm = cost - 1
  expect(issue(run, ap)).toBe(false)
  const spent = run.spent
  run.rm = 2 * cost
  expect(issue(run, ap)).toBe(true)
  expect(issue(run, ap)).toBe(false)
  expect(run.rm).toBe(cost)
  expect(run.spent).toBe(spent + cost)
  expect(post).toMatchObject({ ap: true, upgrade: 'range', mastered: false })
  run.tick = mission.story.duskSeconds * ticksPerSecond
  run.rm = mission.costs.master + mission.costs.replace
  expect(issue(run, { kind: 'master', id })).toBe(true)
  post.lost = true
  expect(issue(run, { kind: 'replace', id })).toBe(true)
  expect(post).toMatchObject({ ap: true, mastered: true, lost: false })
})

test('queued AP reserves once, undo refunds and replay preserves that crew only', () => {
  const game = new Session()
  const roof = { ...ap, id: 'store' }
  for (const id of ['store', 'depot']) {
    game.order({ kind: 'occupy', id })
    game.order({ kind: 'capacity', id })
  }
  game.toggle()
  game.toggle()
  const cash = game.run.rm
  expect(game.order(roof)).toBe(true)
  expect(game.order(roof)).toBe(false)
  expect(game.preview.rm).toBe(cash - cost)
  expect(game.run.posts[0].ap).toBeFalsy()
  game.undo()
  expect(game.preview.rm).toBe(cash)
  expect(game.order(roof)).toBe(true)
  game.toggle()
  game.advance(60_000)
  expect(game.saved).toBeTruthy()
  const replay = new Session(game.saved)
  expect(replay.run.ruleVersion).toBe(stationVersion)
  expect(replay.run.posts[0].ap).toBe(true)
  expect(replay.run.posts[1].ap).toBeFalsy()
  expect(replay.run.rm).toBe(game.run.rm)
  replay.restart()
  expect(replay.run.posts).toHaveLength(0)
})

test('a ninth-version checkpoint keeps its damage, rejects AP and upgrades only on restart', () => {
  const game = new Session(currentWave(1))
  expect(game.run.ruleVersion).toBe(9)
  expect(game.order({ kind: 'ap', id: 'store' })).toBe(false)
  const legacy = field()
  legacy.ruleVersion = 9
  legacy.groups = [target('tank')]
  tick(legacy)
  expect(legacy.groups[0].health).toBe(79)
  expect(issue(legacy, ap)).toBe(false)
  game.restart()
  expect(game.run.ruleVersion).toBe(stationVersion)
})

test.each(['capacity', 'range'] as const)('%s switches automatically and marks only armored shots for sound', role => {
  const hit = role === 'range' ? 2 : 1
  for (const vehicle of ['tank', 'car', 'truck', undefined] as const) {
    const ordinary = field(role)
    ordinary.groups = [target(vehicle)]
    const equipped = structuredClone(ordinary)
    expect(issue(equipped, ap)).toBe(true)
    tick(ordinary)
    tick(equipped)
    const armor = vehicle === 'tank' || vehicle === 'car'
    expect(ordinary.events[0].ap).toBeUndefined()
    expect(equipped.events[0].ap).toBe(armor ? true : undefined)
    expect(80 - ordinary.groups[0].health).toBe(hit * (vehicle === 'tank' ? .25 : vehicle === 'car' ? .5 : 1))
    expect(80 - equipped.groups[0].health).toBe(hit * (armor ? 1.5 : 1))
  }
})

test('regular splash reaching a tank beside infantry still encounters armor', () => {
  const run = field('range')
  run.groups = [target(), target('tank', 2)]
  tick(run)
  expect(run.groups.map(g => g.health)).toEqual([78, 79.5])
})

test('an ordered burst uses a ready AP position in view, falling back to regular damage if interrupted', () => {
  const run = field()
  issue(run, { kind: 'occupy', id: 'store' })
  issue(run, { kind: 'capacity', id: 'store' })
  run.rm = cost
  expect(issue(run, { kind: 'ap', id: 'store' })).toBe(true)
  run.groups = [target('tank')]
  for (const post of run.posts) post.lastAction = run.tick
  const interrupted = structuredClone(run)
  interrupted.posts[1].disabledUntil = 20
  for (const sample of [run, interrupted]) {
    expect(issue(sample, { kind: 'volley', group: 1 })).toBe(true)
    tick(sample)
  }
  expect(run.groups[0].health).toBe(74)
  expect(run.events[0].ap).toBe(true)
  expect(interrupted.groups[0].health).toBe(79)
  expect(interrupted.events[0].ap).toBeUndefined()
})

test('the same AP position prefers visible armor, then resumes ordinary attacks', () => {
  const run = field()
  issue(run, ap)
  run.groups = [target(), { ...target('car', 2), health: 1, travelTicks: 320 }]
  tick(run)
  expect(run.groups.map(g => g.id)).toEqual([1])
  expect(run.events[0].ap).toBe(true)
  for (let i = 0; i < 5; i++) tick(run)
  expect(run.groups[0].health).toBe(79)
  expect(run.events.at(-1)?.ap).toBeUndefined()
})

test('the reserve uses ordinary attacks and support keeps its own damage rules', () => {
  const run = field()
  run.posts = []
  run.cleared = 3
  expect(issue(run, { kind: 'reserve', id })).toBe(true)
  run.tick = run.reserve!.arriveTick
  const tank = { ...target('tank'), entered: run.tick }
  run.groups = [tank]
  tick(run)
  expect(tank.health).toBe(79.75)
  const { to } = run.events[0]
  run.raid = { x: to.x, z: to.z, impactTick: run.tick + 1 }
  tick(run)
  expect(tank.health).toBe(65.75)
})

test('only fresh Veteran missions reach the damage threshold in four interruptions from wave six', () => {
  for (const [level, version, cleared, damaged] of [
    ['soldier', 10, 5, false], ['recruit', 10, 5, false], ['veteran', 9, 5, false],
    ['veteran', 10, 4, false], ['veteran', 10, 5, true],
  ] as const) {
    const run = field()
    run.difficulty = level
    run.ruleVersion = version
    run.cleared = cleared
    for (let i = 0; i < 4; i++) interrupt(run, run.posts[0])
    expect(run.posts[0].damaged).toBe(damaged)
  }
})
