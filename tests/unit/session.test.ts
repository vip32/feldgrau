/** @file Exercises mission timing, queued orders and save recovery without a browser or renderer. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { createRun, rules, ticksPerSecond, type Order } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

const { budget, costs, delivery, waves, departureSeconds } = mission
const workshop = { kind: 'occupy', id: 'workshop' } as const
const capacity = { kind: 'capacity', id: 'workshop' } as const
const booking = { kind: 'delivery' } as const

test('identical timed orders at 30 and 60 fps produce the same victory, checkpoints and balances', () => {
  const orders = new Map<number, Order>([
    [0, workshop], [1, capacity], [5, { kind: 'occupy', id: 'store' }],
    [15, { kind: 'capacity', id: 'store' }], [32, { kind: 'priority' }], [50, booking],
    [91, { kind: 'priority' }], [151, { kind: 'priority' }],
  ])
  function play(fps: number) {
    const game = new Session()
    game.toggle()
    const saves = new Set<string>()
    for (let second = 0; second < departureSeconds; second++) {
      expect(game.run.tick).toBe(second * ticksPerSecond)
      const order = orders.get(second)
      if (order) expect(game.order(order)).toBe(true)
      for (let frame = 0; frame < fps; frame++) game.advance(1000 / fps)
      if (game.saved) saves.add(game.saved)
    }
    return { run: game.run, saves: [...saves] }
  }
  const result = play(30)
  expect(result).toEqual(play(60))
  expect(result.saves).toHaveLength(waves.length - 1)
  expect(result.run.status).toBe('departed')
  expect(result.run.tick).toBe(departureSeconds * ticksPerSecond)
  expect(result.run.rm).toBe(budget.rm - 2 * (costs.occupy + costs.capacity)
    - costs.delivery + waves.length * rules.waveReward + rules.deliveryReward)
})

test('setup and pause stop the clock, preserving fractions across speeds and invalid elapsed times', () => {
  const game = new Session()
  game.advance(5000)
  game.toggle()
  for (const ms of [NaN, Infinity, -200, 0, 49]) game.advance(ms)
  game.toggle()
  game.advance(5000)
  expect(game.run.tick).toBe(0)
  game.toggle()
  game.advance(1)
  expect(game.run.tick).toBe(1)
  let ticks = 1
  for (const speed of [0.5, 1, 2, 3] as const) {
    game.speed = speed
    game.advance(1000)
    ticks += speed * ticksPerSecond
    expect(game.run.tick).toBe(ticks)
  }
})

test('pause reserves resources in order and undo releases only the latest reservation', () => {
  const game = new Session()
  game.toggle()
  game.toggle()
  expect(game.order(capacity)).toBe(false)
  expect(game.preview).toBe(game.run)
  for (const order of [workshop, capacity, booking, { kind: 'build', id: 'grid1' }] as const) {
    expect(game.order(order)).toBe(true)
    expect(game.order(order)).toBe(false)
  }
  expect(game.order({ kind: 'occupy', id: 'store' })).toBe(false)
  expect(game.queue).toHaveLength(4)
  expect(game.run).toEqual(createRun())
  expect(game.preview.posts).toHaveLength(2)
  game.undo()
  expect(game.preview.posts).toHaveLength(1)
  expect(game.preview.rm).toBe(budget.rm - costs.occupy - costs.capacity - costs.delivery)
  expect(game.order({ kind: 'priority' })).toBe(true)
  expect(game.order({ kind: 'priority' })).toBe(false)
  expect(game.preview.commandPoints).toBe(budget.commandPoints - costs.priorityPoints)
  const projected = structuredClone(game.preview)
  game.toggle()
  expect(game.queue).toHaveLength(0)
  expect(game.run).toEqual(projected)
  game.undo()
  expect(game.run).toEqual(projected)
})

test('an early start flushes the queue before the deadline and cannot repeat during the wave', () => {
  const game = new Session()
  expect(game.early()).toBe(true)
  expect(game.run.tick).toBe(waves[0].startSeconds * ticksPerSecond)
  game.toggle()
  expect(game.order(workshop)).toBe(true)
  expect(game.early()).toBe(false)
  expect(game.mode).toBe('paused')
  expect(game.queue).toEqual([workshop])
  game.toggle()
  game.advance((delivery.bookingClosesSeconds - 1 - waves[0].startSeconds) * 1000)
  expect(game.saved).toBeTruthy()
  game.toggle()
  expect(game.order(booking)).toBe(true)
  expect(game.early()).toBe(true)
  expect(game.mode).toBe('playing')
  expect(game.run.tick).toBe(waves[1].startSeconds * ticksPerSecond)
  expect(game.run.delivery).toBe('arrived')
  expect(game.run.rm).toBe(budget.rm - costs.occupy - costs.delivery + rules.waveReward
    + 2 * rules.earlyReward + rules.deliveryReward)
})

test('reloading either side of the delivery recreates the same run and pays exactly once', () => {
  const game = new Session()
  game.run = createRun(123456)
  game.speed = 3
  game.order(booking)
  game.order(workshop)
  game.order(capacity)
  game.early()
  game.advance(10000)
  const first = game.saved
  expect(first).toBeTruthy()
  const resumed = new Session(first)
  expect(resumed.mode).toBe('ready')
  expect(resumed.retry()).toBe(true)
  expect(resumed.mode).toBe('paused')
  expect(resumed.speed).toBe(3)
  expect(resumed.run.seed).toBe(game.run.seed)
  expect(resumed.run.tick).toBeLessThan(delivery.arrivalSeconds * ticksPerSecond)
  expect(resumed.run.delivery).toBe('booked')
  expect(resumed.order(booking)).toBe(false)
  const before = resumed.run.rm
  resumed.toggle()
  resumed.advance((game.run.tick - resumed.run.tick) * 1000 / ticksPerSecond / resumed.speed)
  for (const session of [resumed, game]) {
    session.early()
    expect(session.run.rm).toBe(before + rules.deliveryReward + rules.earlyReward)
    session.advance(14000)
    expect(session.run.cleared).toBe(2)
    expect(session.saved).not.toBe(first)
  }
  expect(resumed.run).toEqual(game.run)
  expect(resumed.saved).toBe(game.saved)
  const after = new Session(resumed.saved)
  expect(after.retry()).toBe(true)
  expect(after.run.delivery).toBe('arrived')
  expect(after.run.rm).toBe(before + rules.deliveryReward + rules.earlyReward + rules.waveReward)
  after.toggle()
  for (const session of [after, game]) session.advance(90000)
  expect(after.run).toEqual(game.run)
  expect(after.saved).toEqual(game.saved)
})

test('a deliberate loss freezes the run, permits retry and resets cleanly on restart', () => {
  const game = new Session()
  expect(game.retry()).toBe(false)
  game.speed = 2
  game.toggle()
  game.advance(departureSeconds * 1000)
  expect(game.run.status).toBe('stationLost')
  const end = structuredClone(game.run)
  expect(game.order(workshop)).toBe(false)
  expect(game.early()).toBe(false)
  game.advance(1000)
  expect(game.run).toEqual(end)
  expect(game.retry()).toBe(true)
  expect(game.run.cleared).toBe(1)
  expect(game.run.status).toBe('holding')
  game.order(booking)
  expect(game.retry()).toBe(true)
  expect(game.queue).toHaveLength(0)
  expect(game.preview.delivery).toBe('open')
  game.early()
  expect(game.run.delivery).toBe('missed')
  game.restart()
  expect(game.mode).toBe('ready')
  expect(game.run).toEqual(createRun())
  expect(game.speed).toBe(1)
  expect(game.saved).toBeNull()
  expect(game.retry()).toBe(false)
})

test('invalid, incompatible or impossible checkpoint histories are discarded safely', () => {
  const game = new Session()
  game.order(booking)
  game.toggle()
  game.advance(60000)
  const valid = JSON.parse(game.saved!)
  const change = (fields: object) => JSON.stringify({ ...valid, ...fields })
  for (const value of [
    '', '{', 'null', '[]', 'x'.repeat(10000), change({ version: 0 }), change({ seed: -1 }),
    change({ tick: valid.tick + 1 }), change({ tick: 1e15 }), change({ wave: 3 }), change({ speed: 0 }),
    change({ commands: null }), change({ commands: [null] }), change({ commands: Array(65).fill(null) }),
    change({ commands: [...valid.commands, ...valid.commands] }), change({ commands: [{ tick: -1, order: booking }] }),
    change({ commands: [{ tick: 1, order: { kind: 'unknown' } }] }),
  ]) {
    const fresh = new Session(value)
    expect(fresh.saved).toBeNull()
    expect(fresh.retry()).toBe(false)
    expect(fresh.run).toEqual(createRun())
  }
})
