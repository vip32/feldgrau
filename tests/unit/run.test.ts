/** @file Exercises the ten-wave yard rules, story decisions, economy and boundaries without a renderer. */

import { expect, test } from 'vitest'
import { grid, groupPosition, routes } from '../../src/content/field'
import { mission } from '../../src/content/mission'
import {
  assign, balance, createRun, earlyStart, issue, nextWave, radius, reply, rules, tick, ticksPerSecond, workshopOpen,
  type Order, type Run,
} from '../../src/simulation/run'

const { costs, delivery, budget, station, waves, departureSeconds, story } = mission
const workshop = { kind: 'occupy', id: 'workshop' } as const
const store = { kind: 'occupy', id: 'store' } as const
const build = { kind: 'build', id: grid[0].id } as const
const booking = { kind: 'delivery' } as const
const step = 1 / ticksPerSecond

function advance(run: Run, seconds: number) {
  const end = seconds * ticksPerSecond
  while (run.tick < end && run.status === 'holding' && run.radio !== 'pending') tick(run)
}

function reject(run: Run, order: Order) {
  const original = structuredClone(run)
  expect(issue(run, order)).toBe(false)
  expect(run).toEqual(original)
}

function defended() {
  const run = createRun()
  for (const id of ['store', 'depot']) {
    expect(issue(run, { kind: 'occupy', id })).toBe(true)
    expect(issue(run, { kind: 'capacity', id })).toBe(true)
  }
  return run
}

test('only prepared cells can be built on and occupied sites can specialize exactly once', () => {
  const run = createRun()
  reject(run, { kind: 'build', id: 'tracks' })
  reject(run, { kind: 'occupy', id: build.id })
  reject(run, { kind: 'build', id: store.id })
  reject(run, { kind: 'range', id: store.id })
  reject(run, workshop)
  expect(issue(run, store)).toBe(true)
  expect(issue(run, build)).toBe(true)
  reject(run, store)
  reject(run, build)
  expect(radius(run.posts[1])).toBe(rules.baseRadius)
  expect(issue(run, { kind: 'range', id: build.id })).toBe(true)
  expect(radius(run.posts[1])).toBe(rules.extendedRadius)
  reject(run, { kind: 'capacity', id: build.id })
  expect(issue(run, { kind: 'capacity', id: store.id })).toBe(true)
  reject(run, { kind: 'range', id: store.id })
  expect(run.rm).toBe(budget.rm - costs.occupy - costs.build - costs.range - costs.capacity)
  reject(run, { kind: 'occupy', id: 'depot' })
  reject(run, booking)
})

test('entry times and breaches use exact ticks and all lanes end at the same station', () => {
  const run = createRun()
  const first = waves[0].startSeconds
  advance(run, first - step)
  expect(run.groups).toHaveLength(0)
  tick(run)
  const group = run.groups[0]
  expect(groupPosition(group)).toEqual(routes[group.lane][0])
  advance(run, first + group.travelTicks / ticksPerSecond / 2)
  expect(group.progress).toBe(.5)
  expect(run.spawned).toBe(waves[0].pack)
  advance(run, first + group.travelTicks / ticksPerSecond)
  expect(run.groups).not.toContain(group)
  expect(run.station).toBe(station.initial - station.lossPerBreach * waves[0].pack)
  for (const route of routes) expect(groupPosition(group)).toEqual(route.at(-1))
})

test('same seed reproduces lane choices and a different seed changes the approaches', () => {
  function approaches(seed: number) {
    const run = createRun(seed)
    return Array.from({ length: waves[0].count / waves[0].pack }, (_, index) => {
      advance(run, waves[0].startSeconds + waves[0].intervalSeconds * index)
      return run.groups.slice(-waves[0].pack).map(g => g.lane)
    }).flat()
  }
  expect(approaches(1942)).toEqual(approaches(1942))
  expect(approaches(1942)).not.toEqual(approaches(1943))
  expect(new Set(approaches(1942)).size).toBe(routes.length)
})

test('a range upgrade trades cadence for area damage while capacity doubles the number of bursts', () => {
  const basic = createRun()
  expect(issue(basic, store)).toBe(true)
  const range = structuredClone(basic)
  const capacity = structuredClone(basic)
  expect(issue(range, { kind: 'range', id: store.id })).toBe(true)
  expect(issue(capacity, { kind: 'capacity', id: store.id })).toBe(true)
  expect(radius(range.posts[0])).toBeGreaterThan(radius(basic.posts[0]))
  for (const run of [range, capacity, basic]) advance(run, waves[0].startSeconds + 1 - step)
  expect(range.events.filter(e => e.kind === 'shell')).toHaveLength(1)
  expect(basic.events.filter(e => e.kind === 'gun')).toHaveLength(2)
  expect(capacity.events.filter(e => e.kind === 'burst')).toHaveLength(4)
  const boosted = createRun()
  issue(boosted, store)
  issue(boosted, { kind: 'capacity', id: store.id })
  advance(boosted, waves[0].startSeconds - step)
  issue(boosted, { kind: 'priority' })
  advance(boosted, waves[0].startSeconds + 1 - step)
  expect(boosted.events.filter(e => e.kind === 'burst')).toHaveLength(8)
})

test('priority doubles post cadence, cannot stack or overdraw and recharges to the limit', () => {
  const run = createRun()
  expect(issue(run, store)).toBe(true)
  advance(run, waves[0].startSeconds)
  const ordinary = structuredClone(run)
  const priority = { kind: 'priority' } as const
  expect(issue(run, priority)).toBe(true)
  reject(run, priority)
  expect(run.rm).toBe(ordinary.rm)
  expect(run.commandPoints).toBe(budget.commandPoints - costs.priorityPoints)
  const firstAction = waves[0].startSeconds + 1
  advance(run, firstAction)
  advance(ordinary, firstAction)
  const shots = (state: Run) => state.events.filter(event => event.kind === 'gun').length
  expect(shots(run) - 1).toBe((shots(ordinary) - 1) * 2)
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
  const run = defended()
  advance(run, delivery.bookingClosesSeconds - step)
  const tooLate = structuredClone(run)
  tick(tooLate)
  expect(tooLate.delivery).toBe('missed')
  reject(tooLate, booking)
  expect(issue(run, booking)).toBe(true)
  reject(run, booking)
  for (const state of [run, tooLate]) {
    advance(state, story.radioSeconds)
    expect(reply(state, 'hold')).toBe(true)
    advance(state, state.arrivalSeconds - step)
    const balance = state.rm
    tick(state)
    expect(state.rm).toBe(balance + (state === run ? rules.deliveryReward : 0))
    tick(state)
    expect(state.rm).toBe(balance + (state === run ? rules.deliveryReward : 0))
    expect(state.delivery).toBe(state === run ? 'arrived' : 'missed')
    reject(state, booking)
    expect(workshopOpen(state)).toBe(false)
    reject(state, workshop)
    advance(state, story.duskSeconds - step)
    reject(state, workshop)
    tick(state)
    expect(workshopOpen(state)).toBe(true)
    expect(issue(state, workshop)).toBe(true)
    reject(state, workshop)
  }
})

test('an early start charges neither extra time nor duplicate bonuses and settles the booking cutoff', () => {
  const run = defended()
  expect(nextWave(run)).toBe(waves[0].startSeconds)
  const before = run.rm
  expect(earlyStart(run)).toBe(true)
  expect(run.tick).toBe(waves[0].startSeconds * ticksPerSecond)
  expect(run.spawned).toBe(waves[0].pack)
  expect(nextWave(run)).toBeNull()
  expect(earlyStart(run)).toBe(false)
  expect(run.rm).toBe(before + balance(run).earlyReward)
  advance(run, delivery.bookingClosesSeconds - 1)
  expect(nextWave(run)).toBe(waves[3].startSeconds)
  const booked = structuredClone(run)
  expect(issue(booked, booking)).toBe(true)
  for (const gap of [run, booked]) {
    const regular = structuredClone(gap)
    advance(regular, waves[3].startSeconds)
    expect(earlyStart(gap)).toBe(true)
    expect(gap).toEqual({ ...regular, rm: regular.rm + balance(regular).earlyReward })
    advance(gap, departureSeconds)
    expect(gap.radio).toBe('pending')
    expect(earlyStart(gap)).toBe(false)
    tick(gap)
    expect(gap.tick).toBe(story.radioSeconds * ticksPerSecond)
  }
  expect(run.delivery).toBe('missed')
  expect(booked.delivery).toBe('booked')
})

test('an unattended station loses on the tenth breach and all further input stops', () => {
  const run = createRun()
  advance(run, departureSeconds)
  expect(run.status).toBe('stationLost')
  expect(run.station).toBe(0)
  expect(run.tick).toBe((waves[1].startSeconds + 15) * ticksPerSecond)
  expect(run.rm).toBe(budget.rm + rules.waveReward)
  const lost = structuredClone(run)
  tick(run)
  expect(earlyStart(run)).toBe(false)
  reject(run, store)
  expect(assign(run, 'archive')).toBe(false)
  expect(reply(run, 'schedule')).toBe(false)
  expect(run).toEqual(lost)
})

test('only a decision during waves eight or nine can displace the passenger default', () => {
  const run = defended()
  advance(run, story.radioSeconds)
  expect(reply(run, 'schedule')).toBe(true)
  advance(run, story.duskSeconds)
  expect(issue(run, { kind: 'build', id: 'grid3' })).toBe(true)
  expect(issue(run, { kind: 'range', id: 'grid3' })).toBe(true)
  expect(issue(run, { kind: 'ap', id: 'depot' })).toBe(true)
  expect(issue(run, { kind: 'build', id: 'grid4' })).toBe(true)
  advance(run, story.choiceSeconds - step)
  expect(assign(run, 'archive')).toBe(false)
  tick(run)
  const first = structuredClone(run)
  expect(assign(first, 'archive')).toBe(true)
  for (const state of [first, run]) {
    advance(state, 523)
    expect(issue(state, { kind: 'blackout' })).toBe(true)
    advance(state, 528)
    expect(issue(state, { kind: 'priority' })).toBe(true)
  }
  advance(run, story.defaultSeconds - step)
  const last = structuredClone(run)
  expect(assign(last, 'archive')).toBe(true)
  for (const state of [first, last, run]) {
    advance(state, story.defaultSeconds)
    expect(assign(state, 'passengers')).toBe(false)
    expect(assign(state, 'archive')).toBe(false)
    expect(state.defaulted).toBe(state === run)
    expect(state.carriage).toBe(state === run ? 'passengers' : 'archive')
  }
})

test.each(['store', 'depot'])('a specialized %s with two outposts and the mobile reserve can hold through departure without electricians', id => {
  const run = createRun()
  expect(issue(run, { kind: 'occupy', id })).toBe(true)
  expect(issue(run, { kind: 'capacity', id })).toBe(true)
  // Preparing the first outpost before the escort wave protects the single rooftop.
  expect(issue(run, { kind: 'build', id: 'grid2' })).toBe(true)
  expect(issue(run, { kind: 'range', id: 'grid2' })).toBe(true)
  advance(run, story.radioSeconds)
  expect(reply(run, 'schedule')).toBe(true)
  advance(run, story.duskSeconds)
  expect(workshopOpen(run)).toBe(false)
  reject(run, workshop)
  expect(issue(run, { kind: 'build', id: 'grid3' })).toBe(true)
  expect(issue(run, { kind: 'capacity', id: 'grid3' })).toBe(true)
  for (const wave of waves.slice(5)) {
    for (const crew of run.posts) if (crew.damaged) expect(issue(run, { kind: 'repair', id: crew.id })).toBe(true)
    if (wave === waves[6]) {
      advance(run, wave.startSeconds)
      expect(issue(run, { kind: 'ap', id })).toBe(true)
    }
    if (wave.startSeconds === story.choiceSeconds) {
      expect(issue(run, { kind: 'reserve', id: 'grid4' })).toBe(true)
    }
    if (wave.startSeconds >= 510) {
      advance(run, wave.startSeconds + 10)
      expect(issue(run, { kind: 'blackout' })).toBe(true)
    }
    advance(run, wave.startSeconds + 25)
    expect(issue(run, { kind: 'priority' })).toBe(true)
  }
  advance(run, 610)
  expect(issue(run, { kind: 'priority' })).toBe(true)
  advance(run, departureSeconds - step)
  expect(run.cleared).toBe(waves.length)
  expect(nextWave(run)).toBeNull()
  expect(run.status).toBe('holding')
  expect(run.station).toBeGreaterThan(station.failureAt)
  tick(run)
  expect(run.status).toBe('departed')
  const result = structuredClone(run)
  tick(run)
  reject(run, { kind: 'priority' })
  expect(run).toEqual(result)
})
