/** @file Checks station losses against their actual approach, wave and checkpoint replay. */

import { expect, test, vi } from 'vitest'
import { routes } from '../../src/content/field'
import { refinement } from '../../src/content/refinement'
import { mission } from '../../src/content/mission'
import { createRun, rules, tick, ticksPerSecond } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { historyPanel } from '../../src/ui/refinement'

test('simultaneous breaches retain their individual routes and wave across replay', () => {
  const game = new Session()
  game.toggle()
  game.advance(mission.waves[0].startSeconds * 1000)
  const firstPack = game.run.groups.map(group => group.lane)
  expect(new Set(firstPack).size).toBe(mission.waves[0].pack)
  game.advance((mission.waves[1].startSeconds - mission.waves[0].startSeconds) * 1000)
  const log = game.run.moments
  expect(log).toHaveLength(mission.waves[0].count)
  firstPack.forEach((lane, i) => expect(log[i]).toMatchObject({ kind: 'breach', wave: 1, lane }))
  expect(new Session(game.saved).run.moments).toEqual(log)
  expect(refinement.approaches).toHaveLength(routes.length)
  expect(new Set(refinement.approaches).size).toBe(routes.length)
})

test('a completed capture records its original lane and only the points left to lose', ({ onTestFinished }) => {
  const run = createRun()
  run.cleared = 6
  run.station = mission.station.lossPerBreach
  run.groups.push({
    id: 1, lane: 0, progress: 0, health: 1, maxHealth: 1, vehicle: 'tank', variant: 'line',
    facing: 0, lastShot: 0, lastHit: 0, entered: 0, travelTicks: 1,
  })
  for (let i = 0; i < rules.captureSeconds * ticksPerSecond; i++) tick(run)
  expect(run.moments).toHaveLength(0)
  tick(run)
  expect(run.moments).toEqual([{
    tick: run.tick, kind: 'capture', wave: 7, lane: 0, amount: mission.station.lossPerBreach,
  }])
  vi.stubGlobal('localStorage', undefined)
  onTestFinished(() => { vi.unstubAllGlobals() })
  const panel = historyPanel(run, id => id)
  expect(panel).toContain(refinement.moments.capture)
  expect(panel).toContain(refinement.approaches[0])
})
