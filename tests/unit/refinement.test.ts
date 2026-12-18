/** @file Replays the station's three difficulty rules, timed relief delivery and varied approaches. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { enter, incomingLanes, lastPack } from '../../src/simulation/column'
import { volleyTarget } from '../../src/simulation/combat'
import { balance, createRun, issue, rules, startingFunds, tick, ticksPerSecond as hz, type Difficulty, type Run } from '../../src/simulation/run'
import { stationVersion } from '../../src/simulation/rules'
import { Session } from '../../src/simulation/session'

const repair = { kind: 'repair', id: 'store' } as const
const replace = { kind: 'replace', id: 'store' } as const
const { costs, story } = mission

function advanceTo(game: Session, second: number) {
  game.advance((second - game.run.tick / hz) * 1000 / game.speed)
  expect(game.run.tick).toBe(second * hz)
}

function start(difficulty: Difficulty = 'soldier', seed = 1942, version: Run['ruleVersion'] = stationVersion) {
  const game = new Session(null, difficulty, seed)
  game.run.ruleVersion = version
  for (const id of ['store', 'depot']) {
    expect(game.order({ kind: 'occupy', id })).toBe(true)
    expect(game.order({ kind: 'capacity', id })).toBe(true)
  }
  game.toggle()
  // Even the smallest initial budget allows a booking after the first reward.
  advanceTo(game, 60)
  expect(game.order({ kind: 'delivery' })).toBe(true)
  advanceTo(game, story.radioSeconds)
  expect(game.reply('schedule')).toBe(true)
  return game
}

function reinforce(game: Session, id = 'grid3') {
  advanceTo(game, story.duskSeconds)
  expect(game.order({ kind: 'build', id })).toBe(true)
  expect(game.order({ kind: 'range', id })).toBe(true)
  if (game.run.ruleVersion >= 10) expect(game.order({ kind: 'ap', id: 'depot' })).toBe(true)
}

test('setup locks difficulty and route seed after the first order, preserving both across retries and restart', () => {
  const game = new Session()
  expect(game.configure('veteran', -1)).toBe(false)
  expect(game.configure('veteran', 2 ** 32)).toBe(false)
  expect(game.configure('veteran', 5.5)).toBe(false)
  expect(game.configure('recruit', 1943)).toBe(true)
  expect(game.run).toMatchObject({ difficulty: 'recruit', seed: 1943, rm: startingFunds.recruit })
  expect(game.order({ kind: 'occupy', id: 'store' })).toBe(true)
  expect(game.configure('soldier', 99)).toBe(false)
  game.toggle()
  advanceTo(game, 60)
  expect(game.configure('soldier', 99)).toBe(false)
  const restored = new Session(game.saved)
  expect(restored.mode).toBe('paused')
  expect(restored.run).toMatchObject({ difficulty: 'recruit', seed: 1943 })
  restored.restart()
  expect(restored.run).toEqual(createRun(1943, false, null, 'recruit'))
  expect(restored.configure('veteran', 0)).toBe(true)
  expect(restored.run.rm).toBe(startingFunds.veteran)
})

test('the first pack matches the advance warning and seed changes give bounded, repeatable timetables', () => {
  function timetable(seed: number) {
    const run = createRun(seed)
    const arrivals = []
    for (const [index, wave] of mission.waves.entries()) {
      run.cleared = index
      const start = wave.startSeconds * hz
      const warning = incomingLanes(run)
      expect(warning.length).toBeGreaterThan(0)
      for (let pack = 0; pack < wave.count / wave.pack; pack++) {
        const compression = index === 9 ? Math.max(0, pack - 4) * .5 : 0
        const planned = start + (pack * wave.intervalSeconds - compression) * hz
        const target = run.spawned + wave.pack
        const deadline = planned + (wave.intervalSeconds - 1) * hz
        while (run.spawned < target && run.tick < deadline) {
          run.tick++
          enter(run)
        }
        expect(run.spawned).toBe(target)
        expect(run.groups[0].entered).toBeGreaterThanOrEqual(planned - (index ? 1 : 1.2) * hz)
        expect(run.groups[0].entered).toBeLessThanOrEqual(planned + hz)
        if (!pack) expect(run.groups.map(g => g.lane)).toEqual(warning)
        expect(incomingLanes(run)).toEqual([])
        expect(new Set(run.groups.map(g => g.lane)).size).toBe(run.groups.length)
        arrivals.push({
          tick: run.groups.map(g => g.entered), lanes: run.groups.map(g => g.lane),
          roles: run.groups.map(g => g.vehicle ?? g.variant),
        })
        run.groups = []
      }
      expect(lastPack(run)).toBe(true)
    }
    run.cleared = mission.waves.length
    expect(incomingLanes(run)).toEqual([])
    return arrivals
  }
  const route = timetable(1948) // Same initial road as 1942.
  expect(timetable(1948)).toEqual(route)
  const original = timetable(1942)
  for (const key of ['tick', 'lanes', 'roles'] as const) {
    expect(route.map(a => a[key])).not.toEqual(original.map(a => a[key]))
  }
})

test('Recruit recovers automatically while Soldier can preview, undo and replay a single paid repair', () => {
  const recruit = start('recruit')
  const game = start()
  for (const current of [recruit, game]) advanceTo(current, 320)
  expect(recruit.run.posts[0]).toMatchObject({ damaged: false, lost: false })
  expect(recruit.order(repair)).toBe(false)
  const { run } = game
  const post = run.posts[0]
  expect(post).toMatchObject({ damaged: true, lost: false, veteran: true })
  expect(run.station).toBe(80)
  expect(run.moments.filter(m => m.kind === 'breach').map(m => m.amount)).toEqual([10, 10])
  expect(game.order(replace)).toBe(false)
  const broke = structuredClone(run)
  broke.rm = costs.repair - 1
  expect(issue(broke, repair)).toBe(false)
  expect(broke.spent).toBe(run.spent)
  const { rm, spent } = run
  const xp = post.experience
  game.toggle()
  expect(game.order(repair)).toBe(true)
  expect(game.order(repair)).toBe(false)
  expect(game.preview.rm).toBe(rm - costs.repair)
  expect(post.damaged).toBe(true)
  game.undo()
  expect(game.preview).toBe(run)
  expect(game.order(repair)).toBe(true)
  game.toggle()
  expect(post).toMatchObject({ repairedAt: run.tick, damaged: false, veteran: true, experience: xp })
  expect(run).toMatchObject({ repairs: 1, spent: spent + costs.repair, rm: rm - costs.repair })
  advanceTo(game, 389)
  const restored = new Session(game.saved)
  expect(restored.run.repairs).toBe(1)
  expect(restored.run.moments.filter(m => m.kind === 'repair')).toEqual([{ tick: 320 * hz, kind: 'repair', id: 'store', amount: costs.repair }])
  expect(restored.run.spent).toBe(run.spent)
})

test('a Veteran crew lost after a second hard wave leaves an inactive position until a new crew takes over', () => {
  const game = start('veteran')
  reinforce(game)
  const { run } = game
  const post = run.posts[0]
  expect(post).toMatchObject({ damaged: true, veteran: true })
  advanceTo(game, 389)
  expect(post).toMatchObject({ lost: true, damaged: false, veteran: false, experience: 0 })
  expect(run.losses).toBe(1)
  const restored = new Session(game.saved)
  expect(restored.run.posts[0]).toEqual(post)
  const unattended = structuredClone(run)
  unattended.posts = [unattended.posts[0]]
  while (unattended.tick < 395 * hz) tick(unattended)
  expect(volleyTarget(unattended)).toBeNull()
  unattended.posts[0].lost = false
  expect(volleyTarget(unattended)).not.toBeNull()
  expect(game.order(repair)).toBe(false)
  expect(game.order({ kind: 'master', id: post.id })).toBe(false)
  const { rm, spent } = run
  expect(game.order(replace)).toBe(true)
  expect(game.order(replace)).toBe(false)
  expect(post).toMatchObject({ lost: false, damaged: false, veteran: false, experience: 0, upgrade: 'capacity' })
  expect(run).toMatchObject({ repairs: 0, losses: 1, rm: rm - costs.replace, spent: spent + costs.replace })
  advanceTo(game, story.choiceSeconds)
  expect(game.assign('archive')).toBe(true)
  expect(new Session(game.saved).run).toEqual(run)
})

test.each(['repair', 'replace'])('a Veteran %s is vulnerable again in the following waves', kind => {
  const game = start('veteran')
  if (kind === 'repair') {
    advanceTo(game, 300)
    expect(game.order(repair)).toBe(true)
  }
  reinforce(game)
  advanceTo(game, 389)
  if (kind === 'replace') expect(game.order(replace)).toBe(true)
  // The earlier repair now faces wave six as well. A replacement arrives after it.
  expect(game.run.posts[0]).toMatchObject({ damaged: kind === 'repair', lost: false })
  if (kind === 'replace') {
    advanceTo(game, 449)
    expect(game.run.posts[0]).toMatchObject({ damaged: true, lost: false })
  }
  advanceTo(game, kind === 'repair' ? 449 : 500)
  expect(game.run.posts[0]).toMatchObject({ damaged: false, lost: true })
  const history = game.run.moments.filter(m => m.id === 'store').map(m => m.kind)
  expect(history).toEqual(kind === 'repair'
    ? ['damage', 'repair', 'damage', 'loss']
    : ['damage', 'loss', 'replacement', 'damage', 'loss'])
})

test('a bonus is awarded only once, and a breach instead cancels that wave’s extra payment', () => {
  for (const difficulty of ['veteran', 'soldier'] as const) {
    const game = start(difficulty)
    reinforce(game)
    const { run } = game
    advanceTo(game, 389)
    const before = run.rm
    expect(run).toMatchObject({ bonus: 'upcoming', bonusWave: 7 })
    advanceTo(game, 390)
    expect(run.bonus).toBe('active')
    // Keep an understaffed Veteran attempt alive long enough to settle the missed bonus.
    if (difficulty === 'veteran') {
      advanceTo(game, 408)
      expect(game.order({ kind: 'priority' })).toBe(true)
    }
    advanceTo(game, 449)
    const earned = difficulty === 'soldier'
    expect(run.bonus).toBe(earned ? 'earned' : 'missed')
    expect(run.moments.filter(m => m.kind === (earned ? 'bonus' : 'missed'))).toHaveLength(1)
    expect(run.rm).toBe(before + rules.waveReward + (earned ? rules.bonusReward : 0))
    const { rm } = run
    expect(game.retry()).toBe(true)
    expect(game.early()).toBe(true)
    expect(game.run.rm).toBe(rm + balance(game.run).earlyReward)
  }
})

// Keep the build fixed across all four sites. A defeat may end the attempt before a later order.
function stationTrial(seed: number, site: string, orders: number[]) {
  const game = start('soldier', seed, 9)
  const { run } = game
  function at(second: number) {
    game.advance((second - run.tick / hz) * 1000)
    return run.status === 'holding'
  }
  function priorityUntil(end: number) {
    for (const second of orders) {
      if (second > run.tick / hz && second < end && at(second)) expect(game.order({ kind: 'priority' })).toBe(true)
    }
  }
  priorityUntil(story.duskSeconds)
  reinforce(game, site)
  expect(game.order({ kind: 'occupy', id: 'tower' })).toBe(true)
  expect(game.order({ kind: 'aa', id: 'tower' })).toBe(true)
  priorityUntil(story.choiceSeconds)
  advanceTo(game, story.choiceSeconds)
  expect(game.order({ kind: 'master', id: 'tower' })).toBe(true)
  priorityUntil(story.defaultSeconds)
  if (at(story.defaultSeconds)) expect(game.order({ kind: 'reserve', id: 'grid3' })).toBe(true)
  priorityUntil(mission.departureSeconds)
  at(mission.departureSeconds)
  if (run.status === 'departed') expect(run.spent).toBe(2100)
  return run.station
}

test.each([
  { orders: [], departures: 4, perfect: 0 },
  { orders: [600], departures: 18, perfect: 3 },
  { orders: [294, 532, 598], departures: 24, perfect: 10 },
  { orders: [294, 408, 528, 597, 610], departures: 24, perfect: 20 },
])('version 9 Soldier across four sites and six seeds with priority at $orders seconds', ({ orders, departures, perfect }) => {
  const scores = ['grid1', 'grid2', 'grid3', 'grid4'].flatMap(site =>
    Array.from({ length: 6 }, (_, index) => stationTrial(1942 + index, site, orders)))
  expect(scores.filter(score => score > 0)).toHaveLength(departures)
  expect(scores.filter(score => score === 100)).toHaveLength(perfect)
})

test('version 9 four-area opening reproduces the recorded Soldier results', () => {
  const scores = Array.from({ length: 24 }, (_, i) => {
    const game = new Session(null, 'soldier', 1942 + i)
    game.run.ruleVersion = 9
    for (const id of ['store', 'depot']) {
      expect(game.order({ kind: 'occupy', id })).toBe(true)
      expect(game.order({ kind: 'range', id })).toBe(true)
    }
    game.toggle()
    // Spend each reward at the first whole second when the next purchase is affordable.
    const queue = [
      { kind: 'delivery' }, { kind: 'build', id: 'grid3' }, { kind: 'range', id: 'grid3' },
      { kind: 'build', id: 'grid2' }, { kind: 'range', id: 'grid2' },
    ] as const
    let next = 0
    for (let second = 0; second < mission.departureSeconds && game.run.status === 'holding'; second++) {
      if (game.run.radio === 'pending') expect(game.reply('schedule')).toBe(true)
      while (next < queue.length && game.order(queue[next])) next++
      game.advance(1000)
    }
    expect(next).toBe(queue.length)
    return game.run.station
  })
  expect(scores.filter(score => score > 0)).toHaveLength(23)
  expect(Math.max(...scores)).toBeLessThan(100)
})

test('a version 7 area build keeps its original rewards and area damage until restart', () => {
  // Recorded before the rebalance. The ninth wave clears at a different tick on the fresh curve.
  const saved = JSON.stringify({
    version: 7, seed: 1942, difficulty: 'soldier', training: false, instructor: null, wave: 9, tick: 11097, speed: 1,
    commands: [
      { tick: 0, order: { kind: 'occupy', id: 'store' } }, { tick: 0, order: { kind: 'range', id: 'store' } },
      { tick: 0, order: { kind: 'occupy', id: 'depot' } }, { tick: 0, order: { kind: 'range', id: 'depot' } },
      { tick: 940, order: { kind: 'delivery' } }, { tick: 4300, order: { kind: 'reply', choice: 'schedule' } },
      { tick: 5080, order: { kind: 'build', id: 'grid3' } }, { tick: 5900, order: { kind: 'range', id: 'grid3' } },
      { tick: 6120, order: { kind: 'build', id: 'grid2' } }, { tick: 8600, order: { kind: 'range', id: 'grid2' } },
    ],
  })
  const game = new Session(saved)
  expect(game.saved).toBe(saved)
  expect(balance(game.run)).toEqual({ earlyReward: 50, areaDamage: 3, reinforced: false })
  expect(balance(new Session(null, 'recruit').run)).toEqual(balance(game.run))
  expect(game.early()).toBe(true)
  const resumed = new Session(game.saved)
  expect(resumed.run).toEqual(game.run)
  resumed.toggle()
  advanceTo(resumed, mission.departureSeconds)
  expect(resumed.run).toMatchObject({ station: 100, status: 'departed' })
  resumed.restart()
  expect(balance(resumed.run)).toEqual({ earlyReward: 20, areaDamage: 2, reinforced: true })
  resumed.toggle()
  advanceTo(resumed, 60)
  expect(JSON.parse(resumed.saved!).version).toBe(stationVersion)
})

test('depot AP, timely orders and repairs bring a Veteran crew and its train through the final wave', () => {
  const game = start('veteran')
  for (let second: number = story.radioSeconds; second < mission.departureSeconds; second++) {
    if (second === story.duskSeconds) reinforce(game)
    if ([294, 412, 474, 532, 595, 609].includes(second)) expect(game.order({ kind: 'priority' })).toBe(true)
    if (second % 15 === 0) {
      for (const post of game.run.posts) {
        if (post.damaged) expect(game.order({ kind: 'repair', id: post.id })).toBe(true)
      }
    }
    game.advance(1000)
  }
  expect(game.run).toMatchObject({ status: 'departed', station: 40, losses: 0, repairs: 8, bonus: 'earned' })
})
