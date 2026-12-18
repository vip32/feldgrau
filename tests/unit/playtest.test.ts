/** @file Check development recordings against live orders, checkpoint replay and both station outcomes. */

import { expect, test, vi } from 'vitest'
import { Session } from '../../src/simulation/session'
import { stationVersion, ticksPerSecond as hz } from '../../src/simulation/rules'
import { recordPlaytest, type Playtest } from '../../src/development/playtest'

function watch(game: Session) {
  const samples: Playtest[] = []
  recordPlaytest(game, sample => samples.push(sample))
  return samples
}

function open(game: Session) {
  for (const id of ['store', 'depot']) {
    for (const kind of ['occupy', 'capacity', 'ap'] as const) expect(game.order({ kind, id })).toBe(true)
  }
  expect(game.order({ kind: 'delivery' })).toBe(true)
  game.toggle()
}

test('the first live frame includes setup, only accepted orders and a stable attempt ID', () => {
  const game = new Session()
  const samples = watch(game)
  game.configure('recruit', 501)
  game.setTraining(true, 'store')
  game.order({ kind: 'occupy', id: 'store' })
  expect(game.order({ kind: 'occupy', id: 'store' })).toBe(false)
  expect(samples).toEqual([])
  game.toggle()
  expect(samples[0]).toMatchObject({
    format: 1, ruleVersion: stationVersion, difficulty: 'recruit', seed: 501, training: true, instructor: 'store',
    fromTick: 0, inheritedCommands: 0, outcome: 'partial', ticksPerSecond: hz,
    commands: [{ tick: 0, order: { kind: 'occupy', id: 'store' } }],
  })
  game.advance(15000)
  expect(samples.at(-1)?.state.tick).toBe(15 * hz)
  game.toggle()
  game.order({ kind: 'capacity', id: 'store' })
  game.undo()
  game.order({ kind: 'range', id: 'store' })
  expect(samples.at(-1)?.commands).toHaveLength(1)
  game.toggle()
  expect(samples.at(-1)?.commands.map(c => c.order.kind)).toEqual(['occupy', 'range'])
  expect(samples[0].commands).toHaveLength(1)
  expect(new Set(samples.map(s => s.id)).size).toBe(1)
  expect(game.early()).toBe(true)
  expect(samples.at(-1)?.commands.at(-1)).toEqual({ tick: 15 * hz, order: { kind: 'early' } })
  game.restart()
  expect(samples.at(-1)?.outcome).toBe('restarted')
  game.toggle()
  expect(samples.at(-1)?.id).not.toBe(samples[0].id)
})

test('crossed waves, the last command and departure survive large frames without changing saves or combat', () => {
  const game = new Session()
  const other = new Session()
  const samples = watch(game)
  for (const session of [game, other]) {
    open(session)
    session.advance(202000)
    session.order({ kind: 'build', id: 'grid2' })
    session.advance(13000)
    session.reply('schedule')
    session.advance(80000)
    session.order({ kind: 'build', id: 'grid3' })
    session.order({ kind: 'range', id: 'grid2' })
    session.advance(140000)
    session.order({ kind: 'range', id: 'grid3' })
    session.advance(20000)
    session.assign('passengers')
    session.advance(150000)
    expect(session.order({ kind: 'priority' })).toBe(true)
    session.advance(25000)
  }
  expect(game.saved).toBe(other.saved)
  expect(game.run).toEqual(other.run)
  const final = samples.at(-1)!
  expect(final.outcome).toBe('departed')
  expect(final.waves.map(w => w.cleared)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  expect(final.waves[0].posts).toHaveLength(2)
  expect(final.state).toMatchObject({ tick: 630 * hz, station: game.run.station, rm: game.run.rm, spent: game.run.spent })
  expect(final.state.posts).toHaveLength(4)
  expect(final.moments).toEqual(game.run.moments)
  expect(final.commands.at(-1)).toEqual({ tick: 605 * hz, order: { kind: 'priority' } })
  expect(final.commands.map(c => c.order.kind)).toEqual(expect.arrayContaining(['reply', 'assign']))
  game.restart()
  expect(samples.filter(s => s.outcome !== 'partial')).toEqual([final])
})

test('retry and continue distinguish inherited commands and never record the hidden replay', () => {
  const game = new Session()
  const samples = watch(game)
  open(game)
  game.advance(60000)
  const save = game.saved!
  const boundary = JSON.parse(save)
  expect(game.retry()).toBe(true)
  expect(samples.at(-1)?.outcome).toBe('retried')
  const first = samples[0].id
  for (const session of [game, new Session(save)]) {
    const records = session === game ? samples : watch(session)
    const length = records.length
    session.order({ kind: 'priority' })
    expect(records).toHaveLength(length)
    session.toggle()
    const sample = records.at(-1)!
    expect(sample.id).not.toBe(first)
    expect(sample).toMatchObject({ fromTick: boundary.tick, inheritedCommands: 7, waves: [] })
    expect(sample.commands.slice(7)).toEqual([{ tick: boundary.tick, order: { kind: 'priority' } }])
  }
})

test('a continued radio reply starts a record at the original decision without counting the reply twice', () => {
  const game = new Session()
  open(game)
  game.advance(215000)
  const resumed = new Session(game.saved)
  const samples = watch(resumed)
  expect(resumed.reply('schedule')).toBe(true)
  expect(samples.at(-1)).toMatchObject({ fromTick: 215 * hz, inheritedCommands: 7 })
  expect(samples.at(-1)?.commands).toHaveLength(8)
})

test('a failed sample never blocks a subsequent loss or changes its cause', () => {
  const game = new Session()
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
  const send = vi.fn<(sample: Playtest) => void>().mockImplementationOnce(() => { throw new Error('offline') })
  try {
    recordPlaytest(game, send)
    game.toggle()
    game.advance(180000)
    const result = send.mock.calls.at(-1)![0]
    expect(result.outcome).toBe('stationLost')
    expect(result.state.station).toBe(0)
    expect(result.moments.some(m => m.kind === 'breach')).toBe(true)
    expect(warn).toHaveBeenCalledOnce()
  } finally { warn.mockRestore() }
})
