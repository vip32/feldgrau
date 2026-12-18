/** @file Replays the two-roof opening and alternate station builds with fixed purchases and interventions. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { strikeTarget, suggestedStrike } from '../../src/simulation/combat'
import { ticksPerSecond, type Difficulty, type Order } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

type Trial = {
  difficulty?: Difficulty
  version?: 9 | 10 | 11
  area?: boolean
  stopAtDusk?: boolean
  ap?: 'store' | 'depot' | 'both' | 'all'
  tower?: 'alone' | 'backup'
  east?: 'four' | 'five'
  strike?: 'first' | 'suggested'
  response?: 'occasional' | 'active' | 'tank' | 'maintain'
}

const responses: Record<NonNullable<Trial['response']>, number[]> = { tank: [590], maintain: [], occasional: [294, 532, 598], active: [294, 408, 475, 528, 597, 610] }

function purchases(trial: Trial) {
  const queue: Order[] = []
  if (trial.east) {
    queue.push({ kind: 'occupy', id: 'store' }, { kind: 'build', id: 'grid3' }, { kind: 'build', id: 'grid4' })
    for (const id of ['store', 'grid3', 'grid4']) queue.push({ kind: 'capacity', id })
    for (const id of ['store', 'grid4']) queue.push({ kind: 'ap', id })
    queue.push({ kind: 'occupy', id: 'depot' }, { kind: 'capacity', id: 'depot' })
    if (trial.east === 'five') queue.push({ kind: 'build', id: 'grid2' })
    return queue
  }
  const roofs = ['store', 'depot']
  const sites = trial.tower ? ['grid3'] : ['grid2', 'grid3']
  for (const id of roofs) queue.push({ kind: 'occupy', id }, { kind: trial.area ? 'range' : 'capacity', id })
  queue.push({ kind: 'delivery' })
  for (const id of roofs) if (trial.ap === id || trial.ap === 'both' || trial.ap === 'all') queue.push({ kind: 'ap', id })
  for (const id of sites) queue.push({ kind: 'build', id })
  for (const id of sites) {
    queue.push({ kind: 'range', id })
    if (trial.ap === 'all') queue.push({ kind: 'ap', id })
  }
  if (trial.tower) queue.push({ kind: 'occupy', id: 'tower' }, { kind: 'aa', id: 'tower' })

  if (trial.tower === 'backup') queue.push({ kind: 'build', id: 'grid4' })
  return queue
}

function play(seed: number, trial: Trial) {
  const session = new Session(null, trial.difficulty, seed)
  const run = session.run
  if (trial.version) run.ruleVersion = trial.version
  const queue = purchases(trial)
  // Make each purchase at the first whole second it is affordable. Never grant a free order.
  while (run.status === 'holding') {
    const second = run.tick / ticksPerSecond
    if (run.radio === 'pending') session.reply('schedule')
    if (!trial.stopAtDusk || second < mission.story.duskSeconds) {
      while (queue.length && session.order(queue[0])) queue.shift()
    }
    if (session.mode === 'ready') session.toggle()
    if (trial.response === 'active' || trial.response === 'maintain') {
      if (trial.response === 'active' && run.air && !run.air.blackout && run.tick < run.air.impactTick) session.order({ kind: 'blackout' })
      if (second % 15 === 0) for (const p of run.posts) {
        if (p.damaged || p.lost) session.order({ kind: p.lost ? 'replace' : 'repair', id: p.id })
      }
    }
    if (trial.strike && second === 600 && run.groups.length) {
      const index = trial.strike === 'first' ? 0 : suggestedStrike(run)
      expect(session.order(strikeTarget(run, run.groups[index]))).toBe(true)
    }
    if (trial.response && responses[trial.response].includes(second)) session.order({ kind: 'priority' })
    session.advance(1000)
  }
  return run.station
}

const cases = {
  previous: { version: 9, stopAtDusk: true },
  preArmorFinished: { version: 9 },
  oldPrice: { version: 10, stopAtDusk: true },
  oldFinish: { version: 10 },
  previousBoth: { version: 10, ap: 'both' },
  priorSoldier: { version: 11, ap: 'both' },
  recruit: { difficulty: 'recruit', stopAtDusk: true },
  unattended: { stopAtDusk: true },
  earlyAP: { stopAtDusk: true, ap: 'store' },
  ordinary: {},
  one: { ap: 'store' },
  both: { ap: 'both' },
  all: { ap: 'all' },
  area: { ap: 'store', area: true },
  occasional: { ap: 'store', response: 'occasional' },
  tower: { ap: 'depot', tower: 'alone', response: 'occasional' },
  towerBackup: { ap: 'depot', tower: 'backup', response: 'occasional' },
  eastPrior: { version: 11, east: 'four', response: 'tank' },
  east: { east: 'four' },
  eastPriority: { east: 'four', response: 'tank' },
  eastRepairs: { east: 'four', response: 'maintain' },
  eastFirst: { east: 'four', strike: 'first' },
  eastCluster: { east: 'four', strike: 'suggested' },
  eastFive: { east: 'five' },
  veteran: { ap: 'store', difficulty: 'veteran', response: 'occasional' },
  active: { ap: 'store', difficulty: 'veteran', response: 'active' },
} as const satisfies Record<string, Trial>

// The short CI run checks every score for seeds 1942–1947. The optional sweep also
// checks departures, perfect results and mean points over all 72 schedules.
const expected = {
  previous: { scores: [20, 10, 50, 70, 50, 30], wins: 63, perfect: 0, mean: 35.4 },
  preArmorFinished: { scores: [60, 80, 90, 100, 80, 60], wins: 72, perfect: 3, mean: 74.3 },
  oldPrice: { scores: [0, 0, 0, 0, 0, 0], wins: 2, perfect: 0, mean: 0.4 },
  oldFinish: { scores: [10, 0, 50, 0, 0, 0], wins: 35, perfect: 0, mean: 11.3 },
  previousBoth: { scores: [50, 60, 90, 90, 70, 70], wins: 72, perfect: 1, mean: 68.3 },
  priorSoldier: { scores: [90, 60, 90, 100, 70, 70], wins: 72, perfect: 4, mean: 71.4 },
  recruit: { scores: [60, 80, 60, 80, 60, 70], wins: 72, perfect: 0, mean: 62.5 },
  unattended: { scores: [0, 0, 50, 10, 10, 0], wins: 26, perfect: 0, mean: 9 },
  earlyAP: { scores: [0, 0, 100, 70, 0, 0], wins: 28, perfect: 1, mean: 13.8 },
  ordinary: { scores: [0, 0, 50, 10, 10, 0], wins: 26, perfect: 0, mean: 9 },
  one: { scores: [20, 30, 100, 70, 30, 0], wins: 53, perfect: 1, mean: 25.8 },
  both: { scores: [70, 80, 100, 90, 80, 50], wins: 70, perfect: 2, mean: 62.4 },
  all: { scores: [90, 60, 100, 80, 70, 50], wins: 69, perfect: 3, mean: 62.1 },
  area: { scores: [0, 0, 20, 20, 0, 0], wins: 15, perfect: 0, mean: 4 },
  occasional: { scores: [90, 80, 100, 100, 100, 80], wins: 72, perfect: 23, mean: 86.7 },
  tower: { scores: [0, 30, 40, 0, 0, 0], wins: 16, perfect: 0, mean: 4.6 },
  towerBackup: { scores: [40, 100, 100, 100, 100, 60], wins: 71, perfect: 21, mean: 73.3 },
  eastPrior: { scores: [100, 100, 100, 100, 100, 100], wins: 72, perfect: 72, mean: 100 },
  east: { scores: [0, 0, 50, 10, 50, 30], wins: 37, perfect: 0, mean: 13.9 },
  eastPriority: { scores: [30, 100, 50, 10, 100, 20], wins: 56, perfect: 7, mean: 35.1 },
  eastRepairs: { scores: [80, 60, 100, 20, 100, 80], wins: 72, perfect: 19, mean: 71.4 },
  eastFirst: { scores: [40, 0, 50, 50, 90, 50], wins: 53, perfect: 7, mean: 42.5 },
  eastCluster: { scores: [60, 70, 100, 60, 100, 50], wins: 68, perfect: 22, mean: 68.1 },
  eastFive: { scores: [100, 100, 100, 80, 100, 70], wins: 72, perfect: 45, mean: 91.3 },
  veteran: { scores: [90, 20, 90, 100, 0, 20], wins: 47, perfect: 8, mean: 50.1 },
  active: { scores: [100, 100, 100, 100, 100, 100], wins: 72, perfect: 71, mean: 99.9 },
}

const extended = process.env.FELDGRAU_PLAYTEST === '1'
const seeds = Array.from({ length: extended ? 72 : 6 }, (_, i) => i < 24 ? 1942 + i : 34001 + i - 24)

test.each(Object.entries(cases))('station balance with training disabled — %s', (name, trial) => {
  const scores = seeds.map(seed => play(seed, trial))
  const reference = expected[name as keyof typeof cases]
  expect(scores.slice(0, 6)).toEqual(reference.scores)
  if (!extended) return
  const wins = scores.filter(score => score > 0).length
  const perfect = scores.filter(score => score === mission.station.initial).length
  const mean = Number((scores.reduce((sum, score) => sum + score, 0) / seeds.length).toFixed(1))
  console.log({ name, wins, perfect, mean })
  expect({ wins, perfect, mean }).toEqual({ wins: reference.wins, perfect: reference.perfect, mean: reference.mean })
}, 60_000)
