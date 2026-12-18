/** @file Replays the two-roof opening and alternate station builds with fixed purchases and interventions. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { ticksPerSecond, type Difficulty, type Order } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

type Trial = {
  difficulty?: Difficulty
  version?: 9 | 10
  area?: boolean
  stopAtDusk?: boolean
  ap?: 'store' | 'depot' | 'both' | 'all'
  tower?: boolean
  response?: 'occasional' | 'active'
}

const responses = { occasional: [294, 532, 598], active: [294, 408, 475, 528, 597, 610] }

function play(seed: number, trial: Trial) {
  const session = new Session(null, trial.difficulty, seed)
  const run = session.run
  if (trial.version) run.ruleVersion = trial.version
  const queue: Order[] = []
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

  // Make each purchase at the first whole second it is affordable. Never grant a free order.
  while (run.status === 'holding') {
    const second = run.tick / ticksPerSecond
    if (run.radio === 'pending') session.reply('schedule')
    if (!trial.stopAtDusk || second < mission.story.duskSeconds) {
      while (queue.length && session.order(queue[0])) queue.shift()
    }
    if (session.mode === 'ready') session.toggle()
    if (trial.response === 'active') {
      if (run.air && !run.air.blackout && run.tick < run.air.impactTick) session.order({ kind: 'blackout' })
      if (second % 15 === 0) for (const p of run.posts) {
        if (p.damaged || p.lost) session.order({ kind: p.lost ? 'replace' : 'repair', id: p.id })
      }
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
  recruit: { difficulty: 'recruit', stopAtDusk: true },
  unattended: { stopAtDusk: true },
  earlyAP: { stopAtDusk: true, ap: 'store' },
  ordinary: {},
  one: { ap: 'store' },
  both: { ap: 'both' },
  all: { ap: 'all' },
  area: { ap: 'store', area: true },
  occasional: { ap: 'store', response: 'occasional' },
  tower: { ap: 'depot', tower: true, response: 'occasional' },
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
  recruit: { scores: [60, 80, 60, 80, 60, 70], wins: 72, perfect: 0, mean: 62.5 },
  unattended: { scores: [20, 0, 50, 0, 0, 0], wins: 43, perfect: 0, mean: 15.4 },
  earlyAP: { scores: [0, 0, 90, 90, 0, 30], wins: 51, perfect: 0, mean: 31 },
  ordinary: { scores: [20, 0, 50, 0, 0, 0], wins: 43, perfect: 0, mean: 15.4 },
  one: { scores: [40, 60, 90, 90, 80, 60], wins: 70, perfect: 0, mean: 51.5 },
  both: { scores: [90, 60, 90, 100, 70, 70], wins: 72, perfect: 4, mean: 71.4 },
  all: { scores: [90, 70, 90, 80, 70, 70], wins: 72, perfect: 2, mean: 70.1 },
  area: { scores: [0, 40, 60, 20, 20, 30], wins: 43, perfect: 0, mean: 14.9 },
  occasional: { scores: [90, 90, 90, 100, 100, 80], wins: 72, perfect: 21, mean: 89.2 },
  tower: { scores: [10, 50, 90, 70, 40, 50], wins: 69, perfect: 4, mean: 49.7 },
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
