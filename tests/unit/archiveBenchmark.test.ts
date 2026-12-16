/** @file Reconstruct the public benchmark fixture from accepted Soldier orders. */
import { test, expect } from 'vitest'
import { Session } from '../../src/simulation/session'
import { currentWave } from '../../tools/benchmark/currentWave.mjs'

test.each([1, 3] as const)('the version 9 mixed-wave benchmark replays exactly at %ix', speed => {
  const saved = currentWave(speed)
  const session = new Session(saved)
  expect(session.saved).toBe(saved)
  expect(session.run).toMatchObject({ ruleVersion: 9, tick: 11188, cleared: 9, station: 100, training: false })
  expect(session.speed).toBe(speed)
  const fresh = new Session(null, 'soldier', 1942)
  fresh.run.ruleVersion = 9
  fresh.speed = speed
  let time = 0
  function at(second: number) {
    fresh.advance((second - time) * 1000 / speed)
    time = second
  }
  for (const id of ['store', 'depot']) {
    expect(fresh.order({ kind: 'occupy', id })).toBe(true)
    expect(fresh.order({ kind: 'capacity', id })).toBe(true)
  }
  expect(fresh.order({ kind: 'delivery' })).toBe(true)
  fresh.toggle()
  at(215)
  expect(fresh.reply('schedule')).toBe(true)
  at(294)
  expect(fresh.order({ kind: 'priority' })).toBe(true)
  at(330)
  expect(fresh.order({ kind: 'build', id: 'grid3' })).toBe(true)
  expect(fresh.order({ kind: 'range', id: 'grid3' })).toBe(true)
  expect(fresh.order({ kind: 'build', id: 'grid4' })).toBe(true)
  at(408)
  expect(fresh.order({ kind: 'priority' })).toBe(true)
  at(450)
  expect(fresh.assign('passengers')).toBe(true)
  expect(fresh.order({ kind: 'range', id: 'grid4' })).toBe(true)
  at(520)
  expect(fresh.order({ kind: 'reserve', id: 'grid3' })).toBe(true)
  at(528)
  expect(fresh.order({ kind: 'priority' })).toBe(true)
  at(569)
  expect(fresh.saved).toBe(saved)
})
