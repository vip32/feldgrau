/** @file Exercise the whole short mission, including purchases, clock boundaries and repeatable outcomes. */

import { expect, test } from 'vitest'
import { grid, groupPosition, routes } from '../../src/content/field'
import { mission } from '../../src/content/mission'
import {
  createRun, earlyStart, issue, nextWave, radius, rules, tick, ticksPerSecond,
  type Order, type Run,
} from '../../src/simulation/run'

const { costs, delivery, budget, station, waves, departureSeconds } = mission
const workshop = { kind: 'occupy', id: 'workshop' } as const
const build = { kind: 'build', id: grid[0].id } as const

function advance(run: Run, seconds: number) {
  const end = seconds * ticksPerSecond
  while (run.tick < end && run.status === 'holding') tick(run)
}

function reject(run: Run, order: Order) {
  const original = structuredClone(run)
  expect(issue(run, order)).toBe(false)
  expect(run).toEqual(original)
}

function defended() {
  const run = createRun()
  for (const id of ['workshop', 'store']) {
    expect(issue(run, { kind: 'occupy', id })).toBe(true)
    expect(issue(run, { kind: 'capacity', id })).toBe(true)
  }
  expect(issue(run, { kind: 'delivery' })).toBe(true)
  return run
}

test('only prepared cells can be built on and occupied sites can specialize exactly once', () => {
  const run = createRun()
  reject(run, { kind: 'build', id: 'tracks' })
  reject(run, { kind: 'occupy', id: build.id })
  reject(run, { kind: 'build', id: workshop.id })
  reject(run, { kind: 'range', id: workshop.id })
  expect(issue(run, workshop)).toBe(true)
  expect(issue(run, build)).toBe(true)
  reject(run, workshop)
  reject(run, build)
  expect(radius(run.posts[0])).toBe(rules.baseRadius)
  expect(issue(run, { kind: 'range', id: workshop.id })).toBe(true)
  expect(radius(run.posts[0])).toBe(rules.extendedRadius)
  reject(run, { kind: 'capacity', id: workshop.id })
  expect(issue(run, { kind: 'capacity', id: build.id })).toBe(true)
  reject(run, { kind: 'range', id: build.id })
  expect(run.rm).toBe(budget.rm - costs.occupy - costs.build - costs.range - costs.capacity)
  reject(run, { kind: 'occupy', id: 'store' })
  reject(run, { kind: 'delivery' })
})

test('entry times and breaches use exact ticks and all lanes end at the same station', () => {
  const run = createRun()
  const first = waves[0].startSeconds
  advance(run, first - 1 / ticksPerSecond)
  expect(run.groups).toHaveLength(0)
  tick(run)
  const group = run.groups[0]
  expect(groupPosition(group)).toEqual(routes[group.lane][0])
  advance(run, first + rules.travelSeconds / 2)
  expect(group.progress).toBe(.5)
  expect(run.spawned).toBe(2)
  advance(run, first + rules.travelSeconds)
  expect(run.groups).not.toContain(group)
  expect(run.station).toBe(station.initial - station.lossPerBreach)
  for (const route of routes) expect(groupPosition(group)).toEqual(route.at(-1))
})

test('same seed reproduces lane choices and a different seed changes the approaches', () => {
  function approaches(seed: number) {
    const run = createRun(seed)
    return Array.from({ length: waves[0].count }, (_, index) => {
      advance(run, waves[0].startSeconds + waves[0].intervalSeconds * index)
      return run.groups.at(-1)!.lane
    })
  }
  expect(approaches(1942)).toEqual(approaches(1942))
  expect(approaches(1942)).not.toEqual(approaches(1943))
  expect(new Set(approaches(1942)).size).toBe(routes.length)
})

test('range reaches the first group sooner while capacity shortens the action interval', () => {
  const basic = createRun()
  expect(issue(basic, workshop)).toBe(true)
  const range = structuredClone(basic)
  const capacity = structuredClone(basic)
  expect(issue(range, { kind: 'range', id: workshop.id })).toBe(true)
  expect(issue(capacity, { kind: 'capacity', id: workshop.id })).toBe(true)
  for (const run of [range, capacity, basic]) advance(run, waves[0].startSeconds)
  expect(range.groups[0].health).toBeLessThan(basic.groups[0].health)
  expect(capacity.groups[0].health).toBe(basic.groups[0].health)
  for (const run of [capacity, basic]) advance(run, waves[0].startSeconds + 3.5)
  expect(capacity.groups[0].health).toBeLessThan(basic.groups[0].health)
})

test('paid priority doubles post cadence, cannot stack or overdraw and recharges to the limit', () => {
  const run = createRun()
  expect(issue(run, workshop)).toBe(true)
  advance(run, waves[0].startSeconds)
  const ordinary = structuredClone(run)
  const priority = { kind: 'priority' } as const
  expect(issue(run, priority)).toBe(true)
  reject(run, priority)
  expect(run.rm).toBe(ordinary.rm)
  expect(run.commandPoints).toBe(budget.commandPoints - costs.priorityPoints)
  const firstAction = waves[0].startSeconds + rules.travelSeconds / 4
  advance(run, firstAction)
  advance(ordinary, firstAction)
  expect(run.groups[0].health).toBeLessThan(ordinary.groups[0].health)
  const exhausted = createRun()
  for (let i = 0; i < budget.commandPoints; i++) {
    expect(issue(exhausted, priority)).toBe(true)
    advance(exhausted, exhausted.priorityUntil / ticksPerSecond)
  }
  expect(exhausted.commandPoints).toBe(0)
  reject(exhausted, priority)
  advance(exhausted, rules.rechargeSeconds)
  expect(exhausted.commandPoints).toBe(1)
  advance(ordinary, rules.rechargeSeconds)
  expect(ordinary.commandPoints).toBe(budget.commandPoints)
})

test('the last tick before closing accepts one booking and the arrival pays only once', () => {
  const run = createRun()
  advance(run, delivery.bookingClosesSeconds - 1 / ticksPerSecond)
  const tooLate = structuredClone(run)
  tick(tooLate)
  expect(tooLate.delivery).toBe('missed')
  reject(tooLate, { kind: 'delivery' })
  expect(issue(run, { kind: 'delivery' })).toBe(true)
  reject(run, { kind: 'delivery' })
  const balance = budget.rm + rules.waveReward - costs.delivery
  advance(run, delivery.arrivalSeconds - 1 / ticksPerSecond)
  expect(run.delivery).toBe('booked')
  expect(run.rm).toBe(balance)
  tick(run)
  expect(run.delivery).toBe('arrived')
  reject(run, { kind: 'delivery' })
  advance(run, waves[1].startSeconds)
  advance(tooLate, waves[1].startSeconds)
  expect(run.rm).toBe(balance + rules.deliveryReward)
  expect(tooLate.rm).toBe(budget.rm + rules.waveReward)
})

test('early starts settle bookings, deadlines and one bonus through the same simulation steps', () => {
  const run = createRun()
  expect(nextWave(run)).toBe(waves[0].startSeconds)
  expect(earlyStart(run)).toBe(true)
  expect(run.tick).toBe(waves[0].startSeconds * ticksPerSecond)
  expect(run.spawned).toBe(1)
  expect(nextWave(run)).toBeNull()
  expect(earlyStart(run)).toBe(false)
  expect(run.rm).toBe(budget.rm + rules.earlyReward)
  advance(run, 59)
  expect(nextWave(run)).toBe(waves[1].startSeconds)
  const booked = structuredClone(run)
  expect(issue(booked, { kind: 'delivery' })).toBe(true)
  for (const gap of [run, booked]) {
    const regular = structuredClone(gap)
    advance(regular, waves[1].startSeconds)
    expect(earlyStart(gap)).toBe(true)
    expect(gap).toEqual({ ...regular, rm: regular.rm + rules.earlyReward })
  }
  expect(run.delivery).toBe('missed')
  expect(booked.delivery).toBe('arrived')
})

test('an unattended station loses on the tenth breach and all further input stops', () => {
  const run = createRun()
  advance(run, departureSeconds)
  expect(run.status).toBe('stationLost')
  expect(run.station).toBe(0)
  expect(run.tick).toBe(129 * ticksPerSecond)
  expect(run.rm).toBe(budget.rm + rules.waveReward)
  const lost = structuredClone(run)
  tick(run)
  expect(earlyStart(run)).toBe(false)
  reject(run, workshop)
  expect(run).toEqual(lost)
})

test('a defended station survives reloading before delivery without duplicate rewards', () => {
  const run = defended()
  expect(run.rm).toBe(0)
  advance(run, 59)
  expect(run.cleared).toBe(1)
  expect(run.delivery).toBe('booked')
  expect(run.rm).toBe(rules.waveReward)
  const before = JSON.parse(JSON.stringify(run)) as Run
  advance(run, waves[2].startSeconds - 1)
  expect(run.cleared).toBe(2)
  expect(run.rm).toBe(2 * rules.waveReward + rules.deliveryReward)
  const after = JSON.parse(JSON.stringify(run)) as Run
  for (const replay of [run, before, after]) {
    advance(replay, departureSeconds - 1 / ticksPerSecond)
    expect(replay.status).toBe('holding')
    expect(replay.cleared).toBe(waves.length)
    expect(nextWave(replay)).toBeNull()
    tick(replay)
    expect(replay.status).toBe('departed')
    expect(replay.station).toBeGreaterThan(station.failureAt)
    expect(replay.rm).toBe(waves.length * rules.waveReward + rules.deliveryReward)
    expect(replay).toEqual(run)
  }
  tick(run)
  reject(run, { kind: 'priority' })
  expect(run).toEqual(before)
})
