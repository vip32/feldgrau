/** @file Verifies outpost D, the tower's short pressure pause and the previous station rules on replay. */

import { expect, test } from 'vitest'
import { flights } from '../../src/content/escalation'
import { endurance, fight } from '../../src/simulation/combat'
import { airStep } from '../../src/simulation/crew'
import { stationVersion } from '../../src/simulation/rules'
import { createRun, issue, rules, ticksPerSecond as hz, type Run } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

function warning() {
  const run = createRun()
  run.rm = 2000
  for (const id of ['grid4', 'grid2', 'grid1']) expect(issue(run, { kind: 'build', id })).toBe(true)
  expect(issue(run, { kind: 'aa', id: 'grid1' })).toBe(true)
  expect(issue(run, { kind: 'occupy', id: 'tower' })).toBe(true)
  // The crews with the most credited hits lead the late warning.
  run.posts[0].credited = 2
  run.posts[1].credited = 1
  run.tick = (flights[1].seconds - rules.airWarningSeconds) * hz
  airStep(run)
  return run
}

function pressure(run: Run) {
  // Use one isolated group on the east approach, with time for a single response.
  run.groups = [{
    id: 1, lane: 1, variant: 'line', entered: run.tick - 70, progress: 0, travelTicks: 300,
    facing: 0, health: 10, maxHealth: 10, lastShot: -100, lastHit: -100,
  }]
  fight(run)
  expect(run.events.at(-1)?.kind).toBe('return')
}

test('D withstands extra pressure while normal ground posts and crew experience keep their values', () => {
  const run = warning()
  const [east, other] = run.posts
  expect(endurance(run, east)).toBe(10)
  expect(endurance(run, other)).toBe(7)
  expect(endurance(run, { ...east, veteran: true })).toBe(11)
  east.pressure = 8
  pressure(run)
  expect(east.pressure).toBe(9)
  pressure(run)
  expect(east.disabledUntil).toBe(run.tick + rules.rallySeconds * hz)
})

test('the tower takes the first slot even when bought last and pauses only new pressure through the relief window', () => {
  const run = warning()
  const [east] = run.posts
  expect(run.air?.covered).toEqual(['grid4'])
  expect(run.air?.towerCover).toEqual([])
  expect(issue(run, { kind: 'aa', id: 'tower' })).toBe(true)
  expect(run.air?.covered).toEqual(['grid4', 'grid2'])
  expect(run.air?.towerCover).toEqual(['grid4'])
  east.damaged = true
  pressure(run)
  expect(east.pressure).toBe(1)
  run.tick = run.air!.impactTick
  airStep(run)
  expect(run.intercepted).toBe(2)
  pressure(run)
  expect(east.pressure).toBe(1)
  run.tick += rules.towerReliefSeconds * hz - 1
  airStep(run)
  pressure(run)
  expect(east).toMatchObject({ damaged: true, pressure: 1 })
  run.tick++
  airStep(run)
  pressure(run)
  expect(east.pressure).toBe(2)
})

test('a late upgrade previews both covered crews, while an ordinary site gives no pressure pause', () => {
  const run = warning()
  const ordinary = structuredClone(run)
  ordinary.tick = ordinary.air!.impactTick
  airStep(ordinary)
  pressure(ordinary)
  expect(ordinary.posts[0].pressure).toBe(1)
  expect(issue(run, { kind: 'aa', id: 'tower' })).toBe(true)
  expect(issue(run, { kind: 'master', id: 'tower' })).toBe(true)
  expect(run.air?.towerCover).toEqual(['grid4', 'grid2'])
  run.tick = run.air!.impactTick
  airStep(run)
  expect(run.posts.map(post => post.credited)).toEqual([2, 1, 0, 2])
})

test('a version 8 checkpoint keeps the original D and tower rules through later saves', () => {
  const game = new Session()
  game.run.ruleVersion = 8
  for (const id of ['store', 'depot']) {
    expect(game.order({ kind: 'occupy', id })).toBe(true)
    expect(game.order({ kind: 'capacity', id })).toBe(true)
  }
  game.toggle()
  game.advance(60_000)
  expect(game.order({ kind: 'delivery' })).toBe(true)
  game.advance(155_000)
  expect(game.reply('schedule')).toBe(true)
  game.advance(79_000)
  expect(game.order({ kind: 'priority' })).toBe(true)
  game.advance(36_000)
  expect(game.order({ kind: 'build', id: 'grid4' })).toBe(true)
  expect(game.order({ kind: 'range', id: 'grid4' })).toBe(true)
  expect(game.order({ kind: 'occupy', id: 'tower' })).toBe(true)
  expect(game.order({ kind: 'aa', id: 'tower' })).toBe(true)
  game.advance(120_000)
  expect(game.order({ kind: 'master', id: 'tower' })).toBe(true)
  game.advance(60_000)
  const restored = new Session(game.saved)
  expect(restored.run).toMatchObject({ ruleVersion: 8, tick: 10085 })
  expect(endurance(restored.run, { id: 'grid4', veteran: false })).toBe(7)
  restored.toggle()
  restored.advance(535_000 - restored.run.tick * 1000 / hz)
  expect(restored.run.air?.covered).toHaveLength(2)
  expect(restored.run.air?.towerCover).toBeUndefined()
  restored.restart()
  expect(restored.run.ruleVersion).toBe(stationVersion)
})
