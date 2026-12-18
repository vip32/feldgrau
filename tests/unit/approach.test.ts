/** @file Checks the fog preview, staggered timetable, squad continuity and pre-stagger saves. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { emergence, forecastColumn, roadPoint } from '../../src/presentation/roadMotion'
import { march, squadSize, walker } from '../../src/presentation/squadMotion'
import { enter, lastPack } from '../../src/simulation/column'
import { createRun, ticksPerSecond as hz } from '../../src/simulation/run'
import { stationVersion } from '../../src/simulation/rules'
import { Session } from '../../src/simulation/session'

test('five seconds of distant movement consume no slots and lead smoothly into live squads', () => {
  const run = createRun()
  const start = mission.waves[0].startSeconds * hz
  run.tick = start - 5 * hz - 1
  expect(forecastColumn(run)).toEqual([])
  run.tick++
  const before = structuredClone(run)
  const distant = forecastColumn(run)
  expect(distant).toHaveLength(4)
  expect(distant.every(g => g.id === 0 && emergence(g) === 0)).toBe(true)
  expect(run).toEqual(before)
  run.tick = start - 3 * hz
  const faint = forecastColumn(run)[0]
  expect(emergence(faint, 0)).toBeGreaterThan(0)
  expect(emergence(faint, 1)).toBeGreaterThan(emergence(faint, 0))
  run.tick = start - 1
  const close = forecastColumn(run)
  expect(emergence(close[0])).toBeGreaterThan(.99)
  run.tick++
  enter(run)
  expect(forecastColumn(run)).toEqual([])
  expect(run.totalEnemies).toBe(4)
  expect(squadSize).toBe(5)
  for (const [i, group] of run.groups.entries()) {
    const near = march(close[i], start - 1, false)
    const live = march(group, start, false)
    for (let member = 0; member < squadSize; member++) {
      const a = walker(near, member), b = walker(live, member)
      expect(a.variation).toBe(b.variation)
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(.25)
      expect(Math.abs(a.phase - b.phase)).toBeLessThan(.65)
    }
  }
})

test.each([1942, 1948])('every forecast matches its real admission, including escorts and vehicles on seed %i', seed => {
  const run = createRun(seed)
  for (let t = 1; t < mission.departureSeconds * hz; t++) {
    const imminent = forecastColumn(run).filter(g => g.entered === t)
    run.tick = t
    enter(run)
    if (!imminent.length && !run.groups.length) continue
    expect(imminent.length).toBe(run.groups.length)
    for (const [i, group] of run.groups.entries()) {
      const { lane, variant, vehicle, travelTicks, maxHealth } = group
      const preview = imminent[i]
      expect([preview.lane, preview.variant, preview.vehicle, preview.travelTicks, preview.maxHealth])
        .toEqual([lane, variant, vehicle, travelTicks, maxHealth])
      const a = roadPoint(preview), b = roadPoint(group)
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(.2)
    }
    run.groups = []
  }
  expect(run.spawned).toBe(mission.waves.reduce((total, wave) => total + wave.count, 0))
})

function opening(version: 7 | typeof stationVersion = stationVersion) {
  const game = new Session()
  game.run.ruleVersion = version
  for (const id of ['store', 'depot']) {
    game.order({ kind: 'occupy', id })
    game.order({ kind: 'capacity', id })
  }
  game.toggle()
  return game
}

test('the Soldier opening keeps the second-wave road busy and preserves its closing surge and repair break', () => {
  const game = opening()
  const { run } = game
  game.advance(60_000)
  game.order({ kind: 'delivery' })
  const times = []
  let empty = 0, longest = 0, gap = 0
  while (run.tick < mission.waves[2].startSeconds * hz - 1) {
    const slots = run.spawned
    game.advance(1000 / hz)
    if (run.spawned !== slots) times.push(run.tick / hz)
    if (!run.groups.length && !lastPack(run)) {
      // Even at the quietest point the next formation is well into the fog.
      expect(forecastColumn(run).some(group => emergence(group) > .3)).toBe(true)
      empty++
      longest = Math.max(longest, ++gap)
    } else gap = 0
  }
  expect(times.slice(0, 5)).toEqual([70, 71, 74, 79, 84])
  expect(times.at(-1)).toBe(126)
  expect(run.spawned).toBe(28)
  expect(empty / hz).toBeLessThan(4)
  expect(longest / hz).toBeLessThanOrEqual(2)
  expect(run.cleared).toBe(2)
  expect(JSON.parse(game.saved!).tick / hz).toBeLessThanOrEqual(140)
})

test('an old mid-wave radio save keeps its active pack clock and adopts staggering on subsequent waves', () => {
  const old = opening(7)
  old.run.packedWaves = 4
  old.advance(215_000)
  const save = JSON.parse(old.saved!)
  delete save.packedWaves
  save.version = 6
  const game = new Session(JSON.stringify(save))
  expect(game.run).toEqual(old.run)
  expect(game.reply('schedule')).toBe(true)
  game.advance(1000)
  expect(game.run.groups.filter(g => g.entered === game.run.tick)).toHaveLength(3)
  expect(JSON.parse(game.saved!)).toMatchObject({ version: 7, packedWaves: 4 })
  const restored = new Session(game.saved)
  expect(restored.run.radio).toBe('schedule')
  restored.toggle()
  restored.advance(121_000)
  expect(restored.run.groups.filter(g => g.entered === 336 * hz)).toHaveLength(1)
  const invalid = { ...JSON.parse(game.saved!), packedWaves: 5 }
  expect(new Session(JSON.stringify(invalid)).saved).toBeNull()
  game.restart()
  expect(game.run.packedWaves).toBeUndefined()
})
