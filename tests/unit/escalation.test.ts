/** @file Checks mixed waves, promotions, vehicle outcomes, exposed crews and optional campaign continuity. */

import { expect, test } from 'vitest'
import { flights, formations, preview, slots } from '../../src/content/escalation'
import { mission } from '../../src/content/mission'
import { endurance, volleyTarget } from '../../src/simulation/combat'
import { createRun, issue, rules, tick, ticksPerSecond as hz, type Run } from '../../src/simulation/run'
import { stationVersion } from '../../src/simulation/rules'
import { Session } from '../../src/simulation/session'

function opening(version: Run['ruleVersion'] = stationVersion) {
  const game = new Session()
  game.run.ruleVersion = version
  for (const id of ['store', 'depot']) {
    game.order({ kind: 'occupy', id })
    game.order({ kind: 'capacity', id })
  }
  game.order({ kind: 'delivery' })
  game.toggle()
  return game
}

function dusk(priority = false, version?: Run['ruleVersion']) {
  const game = opening(version)
  const openingCash = game.run.rm
  game.advance(215000)
  game.reply('schedule')
  if (priority) {
    game.advance(79000)
    expect(game.order({ kind: 'priority' })).toBe(true)
  }
  game.advance(330000 - game.run.tick * 1000 / hz)
  expect(game.run).toMatchObject({ tick: 330 * hz, rm: openingCash + 5 * rules.waveReward + rules.deliveryReward, cleared: 5 })
  game.order({ kind: 'build', id: 'grid3' })
  game.order({ kind: 'range', id: 'grid3' })
  return game
}

function steps(run: Run, count: number) {
  for (let i = 0; i < count; i++) tick(run)
}

test('forecasts conserve slots, distinct roads and time for each vehicle to finish before the next wave', () => {
  mission.waves.forEach((wave, i) => {
    const mix = preview(i + 1)
    expect(mix.infantry).toBeGreaterThan(0)
    expect(mix.infantry + mix.truck * slots.truck + mix.car * slots.car + mix.tank * slots.tank).toBe(wave.count)
    expect(mix.passengers).toBe(2 * mix.truck)
    for (const [pack, vehicle] of Object.entries(formations[i + 1] ?? {})) {
      expect(slots[vehicle]).toBeLessThanOrEqual(wave.pack)
      expect(Number(pack)).toBeLessThan(wave.count / wave.pack)
      const seconds = wave.startSeconds + Number(pack) * wave.intervalSeconds
      const end = mission.waves[i + 1]?.startSeconds ?? mission.departureSeconds
      expect(seconds + (vehicle === 'tank' ? 17 + rules.captureSeconds : 16) + rules.slowSeconds / 2).toBeLessThan(end)
    }
  })
  expect(flights.map(f => [f.wave, f.count])).toEqual([[6, 1], [9, 2], [10, 2]])
})

test('in daylight a truck shares a pack with infantry and dismounts twice unless stopped early', () => {
  const game = opening()
  game.advance(160000)
  const { run } = game
  const pack = run.groups.filter(group => group.entered === run.tick)
  expect(pack.map(group => group.vehicle ?? group.variant)).toEqual(['truck', 'line', 'line'])
  expect(new Set(pack.map(group => group.lane)).size).toBe(3)
  const truck = pack[0]
  expect(truck.lane).toBeLessThan(2)
  const early = structuredClone(run)
  const stopped = early.groups.find(group => group.vehicle)!
  expect(issue(early, { kind: 'raid', lane: stopped.lane, progress: .15 })).toBe(true)
  const total = run.totalEnemies
  steps(early, rules.raidDelay * hz)
  expect(early.totalEnemies - total).toBe(1)
  expect(early.wrecks[0].id).toBe(truck.id)
  expect(early.fallen.some(g => g.vehicle)).toBe(false)
  expect(early.departedTrucks).toHaveLength(0)
  expect(early.groups.at(-1)?.progress).toBeCloseTo(stopped.progress, 2)
  game.advance(5600)
  expect(run.totalEnemies - total).toBe(2)
  expect(run.departedTrucks).toHaveLength(1)
  expect(run.groups.slice(-2).every(g => g.lane === truck.lane)).toBe(true)
  expect(run.groups.at(-1)?.progress).toBeLessThan(run.groups.at(-2)!.progress)
  expect(run.cleared).toBe(2)
  game.advance(7000)
  expect(run.departedTrucks).toHaveLength(0)
  game.advance(50000)
  expect(run.radio).toBe('pending')
  expect(run.groups.some(g => g.variant === 'guard')).toBe(false)
  game.reply('schedule')
  game.advance(7750)
  expect(run.groups.some(g => g.variant === 'guard')).toBe(false)
  game.advance(50)
  expect(run.groups.some(g => g.variant === 'guard')).toBe(true)
})

test('a command car backs its own escort only, and the link ends on the same step the car falls', () => {
  const game = opening()
  game.advance(215000)
  game.reply('hold')
  game.advance(59000)
  const { run } = game
  const car = run.groups.find(g => g.vehicle === 'car')!
  const escort = run.groups.find(g => g.escort === car.id)!
  expect(escort.linked).toBe(true)
  expect(run.groups.filter(g => g.linked)).toHaveLength(1)
  run.groups = [car, escort]
  car.lastShot = run.tick
  // Move both versions of this escort beside the same unobstructed roof crew.
  escort.lane = 2
  escort.entered = run.tick - 190
  run.posts.forEach(p => { p.lastAction = run.tick; p.pressure = 0 })
  const unlinked = structuredClone(run)
  unlinked.groups[0].health = 0
  tick(run)
  tick(unlinked)
  expect(unlinked.groups[0].linked).toBe(false)
  expect(Math.max(...run.posts.map(p => p.pressure))).toBe(2)
  expect(Math.max(...unlinked.posts.map(p => p.pressure))).toBe(1)
})

test('an uninterrupted capture costs 20 once, but buying AP during the countdown lets a burst prevent the loss', () => {
  const game = dusk()
  game.advance(75000)
  const { run } = game
  const tank = run.groups.find(g => g.vehicle === 'tank')!
  tank.entered = run.tick - tank.travelTicks + 1
  tank.health = 4
  run.groups = [tank]
  for (const post of run.posts) post.disabledUntil = run.tick + 20 * hz
  const before = run.station
  tick(run)
  expect(tank.captureUntil).toBe(run.tick + rules.captureSeconds * hz)
  const rescued = structuredClone(run)
  rescued.posts[1].disabledUntil = 0
  expect(issue(rescued, { kind: 'ap', id: rescued.posts[1].id })).toBe(true)
  expect(issue(rescued, { kind: 'volley', group: tank.id })).toBe(true)
  tick(rescued)
  expect(rescued.wrecks.at(-1)?.id).toBe(tank.id)
  expect(rescued.station).toBe(before)
  steps(run, rules.captureSeconds * hz - 1)
  expect(run.station).toBe(before)
  tick(run)
  expect(run.station).toBe(before - 20)
  tick(run)
  expect(run.station).toBe(before - 20)
})

test('tower and ground AA both sacrifice ground fire, and can cover another flight during a warning', () => {
  const fresh = createRun()
  issue(fresh, { kind: 'occupy', id: 'store' })
  expect(issue(fresh, { kind: 'aa', id: 'store' })).toBe(false)
  for (const id of ['tower', 'grid1']) {
    const game = opening()
    game.advance(215000)
    game.reply('schedule')
    game.advance(117000)
    const { run } = game
    expect(run.air?.covered).toEqual([])
    expect(game.order({ kind: id === 'tower' ? 'occupy' : 'build', id })).toBe(true)
    expect(game.order({ kind: 'aa', id })).toBe(true)
    const post = run.posts.at(-1)!
    expect(volleyTarget({ ...run, posts: [post] })).toBeNull()
    expect(run.air?.covered).toEqual(run.air?.targets)
    expect(game.order({ kind: 'blackout' })).toBe(false)
    const initial = post.lastAction
    game.advance(18000)
    expect(post.lastAction).toBe(initial)
    expect(run).toMatchObject({ intercepted: 1, disrupted: 0 })
    game.order({ kind: 'build', id: 'grid3' })
    game.advance(40000)
    game.order({ kind: 'range', id: 'grid3' })
    game.advance(128000)
    expect(run.air?.targets).toEqual(['store', 'depot'])
    expect(run.air?.covered).toEqual(['store'])
    expect(game.order({ kind: 'master', id })).toBe(true)
    expect(game.order({ kind: 'master', id })).toBe(false)
    expect(run.air?.covered).toEqual(run.air?.targets)
    game.order({ kind: 'priority' })
    game.advance(17000)
    expect(post.veteran).toBe(true)
    expect(run).toMatchObject({ intercepted: 3, disrupted: 0, commandPoints: 3 })
  }
})

test('blackout is a single undoable point for all exposed crews, lasting two instead of six seconds', () => {
  const game = dusk()
  expect(game.order({ kind: 'blackout' })).toBe(false)
  game.advance(187000)
  const { run } = game
  expect(run.air?.targets).toHaveLength(2)
  expect(issue({ ...run, commandPoints: 0 }, { kind: 'blackout' })).toBe(false)
  game.toggle()
  expect(game.order({ kind: 'blackout' })).toBe(true)
  expect(game.order({ kind: 'blackout' })).toBe(false)
  expect(game.preview.commandPoints).toBe(run.commandPoints - 1)
  expect(run.air?.blackout).toBe(false)
  game.undo()
  expect(game.preview).toBe(run)
  const exposed = structuredClone(run)
  game.order({ kind: 'blackout' })
  game.toggle()
  steps(exposed, 18 * hz)
  game.advance(18000)
  expect(run.station).toBe(exposed.station)
  expect(run.blackouts).toBe(1)
  for (const i of [0, 1]) {
    expect(exposed.posts[i].disabledUntil - run.tick).toBe(6 * hz)
    expect(run.posts[i].disabledUntil - run.tick).toBe(2 * hz)
  }
  expect(run.scars.filter(s => s.site && s.tick === run.tick)).toHaveLength(2)
  expect(exposed.events.filter(e => e.cause === 'raid')).toHaveLength(2)
  expect(issue(exposed, { kind: 'blackout' })).toBe(false)
  game.advance(3000)
  expect(run.air).toBeNull()
})

test('relief resets between waves and area mastery delays each moving vehicle only once', () => {
  const game = opening()
  game.advance(215000)
  game.reply('hold')
  expect(game.order({ kind: 'master', id: 'store' })).toBe(false)
  game.advance(115000)
  expect(game.order({ kind: 'master', id: 'store' })).toBe(true)
  const { run } = game
  const post = run.posts[0]
  expect(post.veteran).toBe(true)
  expect(endurance(run, post)).toBe(endurance(run, { ...post, veteran: false }) + 1)
  // The workshop now hides this road from C. Use the clear eastern approach at D.
  game.order({ kind: 'build', id: 'grid4' })
  game.order({ kind: 'range', id: 'grid4' })
  let relieved = false
  while (run.cleared < 6 && run.status === 'holding') {
    game.advance(50)
    if (!relieved && post.reliefUsed) {
      expect(post.disabledUntil).toBeLessThanOrEqual(run.tick)
      relieved = true
    }
  }
  expect(relieved).toBe(true)
  expect(post.reliefUsed).toBe(false)
  expect(game.order({ kind: 'master', id: 'grid4' })).toBe(true)
  game.advance((405 * hz - run.tick) * 50)
  const tank = run.groups.find(g => g.vehicle === 'tank')!
  const start = tank.entered
  const until = new Set<number>()
  for (let i = 0; i < 15 * hz; i++) {
    game.advance(50)
    if (tank.slowUntil) until.add(tank.slowUntil)
  }
  expect(until.size).toBe(1)
  expect(tank.entered - start).toBe(rules.slowSeconds * hz / 2)
})

test('reserve moves are free after arrival, fire automatically and replay with optional veteran training', () => {
  const game = new Session()
  const send = { kind: 'reserve', id: 'grid3' } as const
  expect(game.order(send)).toBe(false)
  for (const id of ['store', 'depot']) {
    game.order({ kind: 'occupy', id })
    game.order({ kind: 'capacity', id })
  }
  expect(game.setTraining(true, 'store')).toBe(true)
  expect(game.run.posts[0].veteran).toBe(true)
  expect(game.run.posts[1].experience).toBe(rules.trainingExperience)
  game.toggle()
  expect(game.setTraining(false)).toBe(false)
  game.advance(204000)
  const { run } = game
  const cash = run.rm
  expect(game.order(send)).toBe(true)
  expect(run.rm).toBe(cash - mission.costs.reserve)
  expect(game.order({ kind: 'reserve', id: 'grid1' })).toBe(false)
  game.advance(4000)
  expect(game.order(send)).toBe(false)
  expect(game.order({ kind: 'reserve', id: 'store' })).toBe(false)
  expect(game.order({ kind: 'reserve', id: 'grid1' })).toBe(true)
  expect(run.rm).toBe(cash - mission.costs.reserve)
  game.advance(7000)
  expect(new Session(game.saved).run).toEqual(run)
  game.reply('hold')
  game.advance(30000)
  expect(run.reserve!.lastAction).toBeGreaterThanOrEqual(run.reserve!.arriveTick)
  game.restart()
  expect(game.run.training).toBe(false)
})

test('version 9 reproduces all four mixed finale outcomes with and without air cover', () => {
  for (const defense of ['none', 'blackout', 'tower', 'double'] as const) {
    const game = dusk(true, 9)
    if (defense === 'tower' || defense === 'double') {
      game.order({ kind: 'occupy', id: 'tower' })
      game.order({ kind: 'aa', id: 'tower' })
    }
    game.advance(2000)
    if (defense === 'blackout') game.order({ kind: 'blackout' })
    game.advance(185000)
    if (defense === 'blackout') game.order({ kind: 'blackout' })
    if (defense === 'double') game.order({ kind: 'master', id: 'tower' })
    game.advance(11000)
    expect(game.order({ kind: 'priority' })).toBe(true)
    game.advance(42000)
    expect(new Session(game.saved).run).toEqual(game.run)
    game.advance(2000)
    if (defense === 'blackout') game.order({ kind: 'blackout' })
    game.advance(23000)
    const { run } = game
    const vehicles = run.groups.filter(g => g.vehicle)
    expect(vehicles.map(g => g.vehicle)).toEqual(['tank', 'truck'])
    expect(new Set(vehicles.map(g => g.lane)).size).toBe(2)
    expect(run.groups.length).toBeGreaterThan(vehicles.length)
    expect(game.order({ kind: 'priority' })).toBe(true)
    game.advance(14000)
    expect(game.order({ kind: 'priority' })).toBe(true)
    game.advance(21000)
    expect(run.status).toBe('departed')
    expect(run.cleared).toBe(10)
    expect(run.repelled + run.escaped + run.withdrawn).toBe(run.totalEnemies)
    expect(run.intercepted + run.disrupted).toBe(5)
    expect(run.station).toBe({ none: 20, blackout: 70, tower: 50, double: 90 }[defense])
    expect(run.wrecks.length).toBeLessThanOrEqual(6)
    expect(run.scars.length).toBeLessThanOrEqual(18)
  }
})

test('version 9 reproduces the tower and late reserve scores on the first six timetables', () => {
  const conditions = []
  for (let seed = 1942; seed < 1948; seed++) {
    const game = new Session()
    game.run = createRun(seed)
    game.run.ruleVersion = 9
    for (const id of ['store', 'depot']) {
      game.order({ kind: 'occupy', id })
      game.order({ kind: 'capacity', id })
    }
    game.order({ kind: 'delivery' })
    game.toggle()
    game.advance(215000)
    game.reply('schedule')
    game.advance(115000)
    game.order({ kind: 'build', id: 'grid3' })
    game.order({ kind: 'range', id: 'grid3' })
    game.order({ kind: 'occupy', id: 'tower' })
    game.order({ kind: 'aa', id: 'tower' })
    game.advance(120000)
    expect(game.order({ kind: 'master', id: 'tower' })).toBe(true)
    game.assign('passengers')
    game.advance(78000)
    expect(game.order({ kind: 'priority' })).toBe(true)
    game.advance(42000)
    expect(game.order({ kind: 'reserve', id: 'grid3' })).toBe(true)
    game.advance(25000)
    expect(game.order({ kind: 'priority' })).toBe(true)
    game.advance(14000)
    expect(game.order({ kind: 'priority' })).toBe(true)
    game.advance(21000)
    expect(game.run.status).toBe('departed')
    conditions.push(game.run.station)
  }
  expect(conditions).toEqual([80, 100, 100, 90, 100, 100])
})
