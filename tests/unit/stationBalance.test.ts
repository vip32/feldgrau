/** @file Replays the two-roof opening and alternate station builds with fixed purchases and interventions. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { ticksPerSecond, type Difficulty, type Order } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

type Trial = {
  difficulty?: Difficulty
  legacy?: boolean
  area?: boolean
  stopAtDusk?: boolean
  ap?: 'store' | 'depot' | 'all'
  tower?: boolean
  response?: 'occasional' | 'active'
}

const responses = { occasional: [294, 532, 598], active: [294, 408, 475, 528, 597, 610] }

function play(seed: number, trial: Trial) {
  const session = new Session(null, trial.difficulty, seed)
  const run = session.run
  if (trial.legacy) run.ruleVersion = 9
  const queue: Order[] = []
  const roofs = ['store', 'depot']
  const sites = trial.tower ? ['grid3'] : ['grid2', 'grid3']
  for (const id of roofs) queue.push({ kind: 'occupy', id }, { kind: trial.area ? 'range' : 'capacity', id })
  queue.push({ kind: 'delivery' })
  for (const id of roofs) if (trial.ap === id || trial.ap === 'all') queue.push({ kind: 'ap', id })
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
  previous: { legacy: true, stopAtDusk: true },
  recruit: { difficulty: 'recruit', stopAtDusk: true },
  unattended: { stopAtDusk: true },
  earlyAP: { stopAtDusk: true, ap: 'store' },
  ordinary: {},
  one: { ap: 'store' },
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
  recruit: { scores: [60, 80, 60, 80, 60, 70], wins: 72, perfect: 0, mean: 62.2 },
  unattended: { scores: [0, 0, 0, 0, 0, 0], wins: 2, perfect: 0, mean: 0.4 },
  earlyAP: { scores: [0, 0, 0, 60, 0, 30], wins: 41, perfect: 0, mean: 18.6 },
  ordinary: { scores: [10, 0, 50, 0, 0, 0], wins: 35, perfect: 0, mean: 11.3 },
  one: { scores: [50, 60, 90, 90, 80, 60], wins: 69, perfect: 0, mean: 51.8 },
  all: { scores: [60, 30, 60, 80, 50, 50], wins: 71, perfect: 0, mean: 53.2 },
  area: { scores: [0, 40, 60, 20, 20, 30], wins: 43, perfect: 0, mean: 14.9 },
  occasional: { scores: [90, 90, 90, 100, 100, 80], wins: 72, perfect: 20, mean: 88.9 },
  tower: { scores: [10, 50, 90, 70, 40, 70], wins: 69, perfect: 4, mean: 49.3 },
  veteran: { scores: [90, 20, 90, 100, 0, 0], wins: 37, perfect: 4, mean: 37.1 },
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
