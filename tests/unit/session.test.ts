/** @file Exercises mission timing, decision pauses and replayable save boundaries without a renderer. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { balance, createRun, rules, ticksPerSecond, workshopOpen, type Order, type Reply } from '../../src/simulation/run'
import { stationVersion } from '../../src/simulation/rules'
import { Session } from '../../src/simulation/session'

const { budget, costs, delivery, waves, departureSeconds, story } = mission
const store = { kind: 'occupy', id: 'store' } as const
const capacity = { kind: 'capacity', id: 'store' } as const
const booking = { kind: 'delivery' } as const
const priority = { kind: 'priority' } as const
const openingCash = budget.rm - 2 * (costs.occupy + costs.capacity) - costs.delivery
const reinforcementCost = 2 * costs.build + costs.range + costs.ap

function reinforce(session: Session) {
  expect(session.order({ kind: 'build', id: 'grid3' })).toBe(true)
  expect(session.order({ kind: 'range', id: 'grid3' })).toBe(true)
  expect(session.order({ kind: 'ap', id: 'depot' })).toBe(true)
  expect(session.order({ kind: 'build', id: 'grid4' })).toBe(true)
}

function prepared(seed = 1942) {
  const game = new Session()
  game.run = createRun(seed)
  for (const id of ['store', 'depot']) {
    expect(game.order({ kind: 'occupy', id })).toBe(true)
    expect(game.order({ kind: 'capacity', id })).toBe(true)
  }
  expect(game.order(booking)).toBe(true)
  game.toggle()
  return game
}

function advanceTo(session: Session, seconds: number) {
  session.advance((seconds - session.run.tick / ticksPerSecond) * 1000 / session.speed)
  expect(session.run.tick).toBe(seconds * ticksPerSecond)
}

function priorities(session: Session, ...seconds: number[]) {
  for (const second of seconds) {
    advanceTo(session, second)
    expect(session.order(priority)).toBe(true)
  }
}

function reload(session: Session) {
  const restored = new Session(session.saved)
  expect(restored.saved).toBeTruthy()
  expect(restored.mode).toBe('paused')
  expect(restored.run).toEqual(session.run)
  expect(restored.speed).toBe(session.speed)
  return restored
}

test.each(['recruit', 'soldier', 'veteran'] as const)('rapid fire costs exactly 100 RM on a fresh %s attempt', difficulty => {
  const game = new Session(null, difficulty)
  expect(game.order(store)).toBe(true)
  game.run.rm = 99
  expect(game.order(capacity)).toBe(false)
  game.run.rm = 100
  expect(game.order(capacity)).toBe(true)
  expect(game.run).toMatchObject({ rm: 0, spent: costs.occupy + 100 })
})

test('a version 10 save keeps both rapid-fire prices through the next save, then restart uses the new price', () => {
  const game = new Session()
  game.run.ruleVersion = 10
  expect(game.order(store)).toBe(true)
  expect(game.order(capacity)).toBe(true)
  expect(game.order({ kind: 'occupy', id: 'depot' })).toBe(true)
  game.toggle()
  advanceTo(game, 60)
  const restored = new Session(game.saved)
  expect(restored.run).toMatchObject({ ruleVersion: 10, spent: 500 })
  expect(restored.order({ kind: 'capacity', id: 'depot' })).toBe(true)
  expect(restored.preview.rm).toBe(restored.run.rm - 200)
  restored.toggle()
  advanceTo(restored, 140)
  const next = new Session(restored.saved)
  expect(next.run).toMatchObject({ ruleVersion: 10, spent: 700 })
  next.restart()
  expect(next.order(store)).toBe(true)
  expect(next.order(capacity)).toBe(true)
  expect(next.run).toMatchObject({ ruleVersion: stationVersion, spent: 250 })
})

test('identical timed orders at 30 and 60 fps produce the same victory, checkpoints and balances', () => {
  const orders = new Map<number, Order>([
    [0, store], [1, capacity], [5, { kind: 'occupy', id: 'depot' }],
    [15, { kind: 'capacity', id: 'depot' }], [32, priority], [50, booking], [91, priority], [151, priority],
    [294, priority], [408, priority], [528, priority], [595, priority], [609, priority],
  ])
  function play(fps: number) {
    const game = new Session()
    game.toggle()
    const saves = new Set<string>()
    for (let second = 0; second < departureSeconds; second++) {
      expect(game.run.tick).toBe(second * ticksPerSecond)
      const order = orders.get(second)
      if (order) expect(game.order(order)).toBe(true)
      if (second === story.duskSeconds) reinforce(game)
      if (second === story.radioSeconds) {
        expect(game.reply('hold')).toBe(true)
        saves.add(game.saved!)
      }
      for (let frame = 0; frame < fps; frame++) game.advance(1000 / fps)
      if (game.saved) saves.add(game.saved)
    }
    return { run: game.run, saves: [...saves] }
  }
  const result = play(30)
  expect(result).toEqual(play(60))
  // Nine between-wave checkpoints, question, reply and automatic carriage assignment.
  expect(result.saves).toHaveLength(waves.length - 1 + 3)
  expect(result.run.status).toBe('departed')
  expect(result.run.tick).toBe(departureSeconds * ticksPerSecond)
  expect(result.run.rm).toBe(openingCash - reinforcementCost + waves.length * rules.waveReward + rules.deliveryReward + rules.bonusReward)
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
  for (const order of [store, capacity, booking, { kind: 'build', id: 'grid1' }] as const) {
    expect(game.order(order)).toBe(true)
    expect(game.order(order)).toBe(false)
  }
  expect(game.preview.rm).toBe(200)
  expect(game.order({ kind: 'build', id: 'grid2' })).toBe(false)
  expect(game.queue).toHaveLength(4)
  expect(game.run).toEqual(createRun())
  expect(game.preview.posts).toHaveLength(2)
  game.undo()
  expect(game.preview.posts).toHaveLength(1)
  expect(game.preview.rm).toBe(budget.rm - costs.occupy - costs.capacity - costs.delivery)
  expect(game.order(priority)).toBe(true)
  expect(game.order(priority)).toBe(false)
  expect(game.preview.commandPoints).toBe(budget.commandPoints - costs.priorityPoints)
  const projected = structuredClone(game.preview)
  game.toggle()
  expect(game.queue).toHaveLength(0)
  expect(game.run).toEqual(projected)
  game.undo()
  expect(game.run).toEqual(projected)
})

test('a queued raid can be undone and a confirmed raid crosses the radio checkpoint exactly once', () => {
  // This route seed keeps a squad on screen until the radio call.
  const game = prepared(1943)
  advanceTo(game, story.radioSeconds - 1)
  game.toggle()
  const { lane, progress } = game.run.groups[0]
  const raid = { kind: 'raid', lane, progress } as const
  expect(game.order(raid)).toBe(true)
  expect(game.order(raid)).toBe(false)
  expect(game.run.raid).toBeNull()
  expect(game.preview.commandPoints).toBe(budget.commandPoints - rules.raidPoints)
  game.undo()
  expect(game.preview).toBe(game.run)
  expect(game.run.commandPoints).toBe(budget.commandPoints)
  expect(game.order(raid)).toBe(true)
  const projected = structuredClone(game.preview)
  game.toggle()
  expect(game.run).toEqual(projected)
  advanceTo(game, story.radioSeconds)
  const restored = reload(game)
  const impact = story.radioSeconds - 1 + rules.raidDelay
  for (const session of [game, restored]) {
    expect(session.run.raid?.impactTick).toBe(impact * ticksPerSecond)
    expect(session.reply('schedule')).toBe(true)
    advanceTo(session, impact)
    expect(session.run.events.filter(event => event.kind === 'bomb')).toHaveLength(1)
    expect(session.run.raid).toBeNull()
    expect(session.run.strikes).toBe(1)
    expect(session.run.commandPoints).toBe(budget.commandPoints - rules.raidPoints)
    expect(session.order(raid)).toBe(false)
  }
  expect(restored.run).toEqual(game.run)
})

test('an early start flushes the queue before the booking cutoff and stops at the wave-four radio', () => {
  const game = prepared()
  expect(game.early()).toBe(true)
  expect(game.run.tick).toBe(waves[0].startSeconds * ticksPerSecond)
  advanceTo(game, delivery.bookingClosesSeconds - 1)
  game.toggle()
  expect(game.order(priority)).toBe(true)
  expect(game.early()).toBe(true)
  expect(game.mode).toBe('playing')
  expect(game.queue).toHaveLength(0)
  expect(game.run.delivery).toBe('booked')
  expect(game.run.rm).toBe(openingCash + 3 * rules.waveReward + 2 * balance(game.run).earlyReward)
  expect(game.early()).toBe(false)
  game.advance(departureSeconds * 1000)
  expect(game.run.tick).toBe(story.radioSeconds * ticksPerSecond)
  expect(game.run.radio).toBe('pending')
  expect(game.run.commandPoints).toBe(budget.commandPoints - costs.priorityPoints)
  expect(game.early()).toBe(false)
  reload(game)
})

test('radio holds the exact tick at 3× with zero points, even across a reload', () => {
  const game = prepared()
  game.speed = 3
  for (const second of [180, 193, 206]) {
    advanceTo(game, second)
    expect(game.order(priority)).toBe(true)
  }
  game.advance(100_000)
  const restored = reload(game)
  expect(restored.run.commandPoints).toBe(0)
  expect(restored.run.arrivalSeconds - restored.run.tick / ticksPerSecond).toBe(80)
  expect(restored.reply('hold')).toBe(false)
  expect(restored.order({ kind: 'build', id: 'grid1' })).toBe(false)
  restored.toggle()
  restored.advance(100_000)
  expect(restored.run).toEqual(game.run)
  expect(restored.saved).toBe(game.saved)
  expect(restored.reply('schedule')).toBe(true)
  expect(restored.mode).toBe('playing')
  expect(restored.speed).toBe(3)
  restored.advance(1000)
  expect(restored.run.tick).toBe((story.radioSeconds + 3) * ticksPerSecond)
})

function throughDusk(choice: Reply) {
  const first = prepared(123456)
  first.speed = 3
  advanceTo(first, story.radioSeconds - 1)
  const retry = new Session(first.saved)
  expect(retry.mode).toBe('paused')
  expect(retry.run.radio).toBe('waiting')
  retry.toggle()
  for (const game of [first, retry]) {
    game.advance(1e6)
    expect(game.run.tick).toBe(story.radioSeconds * ticksPerSecond)
    expect(game.run.commandPoints).toBe(3)
    expect(game.mode).toBe('paused')
    expect(game.run.radio).toBe('pending')
  }
  expect(retry.run).toEqual(first.run)
  const resumed = reload(retry)
  expect(resumed.reply(choice)).toBe(true)
  expect(resumed.mode).toBe('playing')
  expect(resumed.speed).toBe(3)
  expect(resumed.run.arrivalSeconds - resumed.run.tick / ticksPerSecond).toBe(choice === 'hold' ? 110 : 80)
  expect(resumed.run.commandPoints).toBe(choice === 'hold' ? 2 : 3)
  expect(resumed.reply('hold')).toBe(false)
  const after = reload(resumed)
  expect(after.reply('schedule')).toBe(false)
  after.toggle()
  for (const game of [resumed, after]) {
    game.advance(1000 / (game.speed * ticksPerSecond))
    expect(game.run.tick).toBe(story.radioSeconds * ticksPerSecond + 1)
    advanceTo(game, game.run.arrivalSeconds - 1 / ticksPerSecond)
    const before = game.run.rm
    expect(game.run.delivery).toBe('booked')
    advanceTo(game, game.run.arrivalSeconds)
    expect(game.run.delivery).toBe('arrived')
    expect(game.run.rm).toBe(before + rules.deliveryReward)
    advanceTo(game, story.duskSeconds)
    expect(workshopOpen(game.run)).toBe(choice === 'hold')
  }
  expect(resumed.run).toEqual(after.run)
  return resumed
}

for (const reply of ['schedule', 'hold'] as const) {
  for (const cargo of ['passengers', 'archive'] as const) {
    test('replay through departure with ' + reply + ' and ' + cargo + ' preserves every outcome and reward', () => {
      const session = throughDusk(reply)
      reinforce(session)
      expect(session.order({ kind: 'reserve', id: 'grid2' })).toBe(true)
      priorities(session, 408)
      advanceTo(session, story.choiceSeconds)
      session.toggle()
      expect(session.order(priority)).toBe(true)
      expect(session.assign(cargo)).toBe(true)
      expect(session.preview.carriage).toBe(cargo)
      expect(session.queue).toHaveLength(1)
      session.undo()
      const after = reload(session)
      for (const run of [session, after]) {
        expect(run.assign('archive')).toBe(false)
        expect(run.assign('passengers')).toBe(false)
        run.toggle()
        priorities(run, 528, 595, 609)
        advanceTo(run, departureSeconds)
        expect(run.run).toMatchObject({
          status: 'departed', radio: reply, carriage: cargo, defaulted: false,
          delivery: 'arrived', rm: openingCash + rules.deliveryReward + rules.bonusReward + waves.length * rules.waveReward - reinforcementCost - costs.reserve,
        })
      }
      expect(after.run).toEqual(session.run)
      expect(after.retry()).toBe(true)
      expect(after.run.cleared).toBe(9)
      after.toggle()
      priorities(after, 595, 609)
      advanceTo(after, departureSeconds)
      expect(after.run).toEqual(session.run)
    })
  }
}

test('the automatic choice and an early jump to wave ten both leave a recoverable passenger manifest', () => {
  for (const skip of [false, true]) {
    const game = prepared()
    advanceTo(game, story.radioSeconds)
    expect(game.reply('schedule')).toBe(true)
    priorities(game, 294)
    advanceTo(game, story.duskSeconds)
    reinforce(game)
    priorities(game, 408, 528)
    advanceTo(game, story.defaultSeconds - 1)
    expect(game.run.carriage).toBe('open')
    if (skip) expect(game.early()).toBe(true)
    else advanceTo(game, story.defaultSeconds)
    const after = reload(game)
    expect(after.run.defaulted).toBe(true)
    expect(after.run.carriage).toBe('passengers')
    expect(after.assign('archive')).toBe(false)
    after.toggle()
    priorities(after, 595, 609)
    advanceTo(after, departureSeconds)
    expect(after.run.status).toBe('departed')
    expect(after.run.rm).toBe(openingCash + rules.deliveryReward + rules.bonusReward + waves.length * rules.waveReward - reinforcementCost + (skip ? balance(after.run).earlyReward : 0))
  }
})

test('a deliberate loss freezes the run, permits retry and resets cleanly on restart', () => {
  const game = new Session()
  expect(game.retry()).toBe(false)
  game.speed = 2
  game.toggle()
  game.advance(departureSeconds * 1000)
  expect(game.run.status).toBe('stationLost')
  const end = structuredClone(game.run)
  expect(game.order(store)).toBe(false)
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
  expect(game.run.delivery).toBe('open')
  game.restart()
  expect(game.mode).toBe('ready')
  expect(game.run).toEqual(createRun())
  expect(game.speed).toBe(1)
  expect(game.saved).toBeNull()
  expect(game.retry()).toBe(false)
})

test('invalid, incompatible or impossible checkpoint histories are discarded safely', () => {
  const game = prepared()
  advanceTo(game, story.radioSeconds)
  expect(game.reply('hold')).toBe(true)
  const valid = JSON.parse(game.saved!)
  const change = (fields: object) => JSON.stringify({ ...valid, ...fields })
  const commands = valid.commands.slice(0, -1)
  const fakeReply = (tick: number, choice: string) => change({
    commands: [...commands, { tick, order: { kind: 'reply', choice } }],
  })
  for (const value of [
    '', '{', 'null', '[]', 'x'.repeat(32769), change({ version: 1 }), change({ version: 2 }), change({ version: 3 }),
    change({ version: 4 }), change({ version: stationVersion + 1 }), change({ packedWaves: 1 }), change({ legacyThrough: valid.tick }),
    change({ difficulty: 'invalid' }), change({ difficulty: ['recruit'] }), change({ difficulty: '__proto__' }),
    change({ training: 'yes' }), change({ seed: -1 }),
    change({ tick: valid.tick + 1 }), change({ tick: 1e15 }), change({ wave: 4 }), change({ speed: 0 }),
    change({ commands: null }), change({ commands: [null] }), change({ commands: Array(321).fill(null) }),
    change({ commands: [...valid.commands, valid.commands.at(-1)] }), change({ commands: [{ tick: -1, order: booking }] }),
    change({ commands: [{ tick: 1, order: { kind: 'unknown' } }] }),
    fakeReply(valid.tick - 1, 'hold'), fakeReply(valid.tick, 'unknown'), fakeReply(valid.tick + 1, 'schedule'),
    change({ commands: [...commands, { tick: valid.tick, order: { kind: 'assign', cargo: 'archive' } }] }),
  ]) {
    const fresh = new Session(value)
    expect(fresh.saved).toBeNull()
    expect(fresh.retry()).toBe(false)
    expect(fresh.run).toEqual(createRun())
  }
})

test('the fractional presentation clock moves between fixed steps without changing the saved speed', () => {
  const game = new Session()
  game.speed = 3
  game.toggle()
  game.advance(7)
  expect(game.run.tick).toBe(0)
  expect(game.presentationTick).toBeCloseTo(.42)
  game.advance(10)
  expect(game.run.tick).toBe(1)
  expect(game.presentationTick).toBeCloseTo(1.02)
  game.toggle()
  game.advance(1000)
  expect(game.presentationTick).toBeCloseTo(1.02)
  expect(game.speed).toBe(3)
})
