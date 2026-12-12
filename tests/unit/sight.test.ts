/** @file Checks station cover, shared visibility, player orders and replay through the rule change. */

import { expect, test } from 'vitest'
import { grid, groupPosition, positions } from '../../src/content/field'
import { postOrigin } from '../../src/content/post'
import { fight, volleyChoice, volleyTarget } from '../../src/simulation/combat'
import { createRun, earlyStart, issue, radius, tick, type Group } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { clearView } from '../../src/simulation/sight'

function approach(lane: number, elapsed: number, id = 1): Group {
  return {
    id, variant: 'line', lane, entered: 1000 - elapsed, progress: elapsed / 300, travelTicks: 300,
    facing: 0, health: 10, maxHealth: 10, lastShot: -100, lastHit: -100,
  }
}

function yard() {
  const run = createRun()
  expect(issue(run, { kind: 'build', id: 'grid3' })).toBe(true)
  run.tick = 1000
  run.groups = [approach(1, 220)]
  return run
}

test('the workshop hides the north road from C in both directions until the group emerges', () => {
  const run = yard()
  const post = run.posts[0], group = run.groups[0]
  const at = groupPosition(group)
  expect(Math.hypot(at.x - grid[2].x, at.z - grid[2].z)).toBeLessThan(radius(post))
  expect(volleyChoice(run, group.id)).toBe('blocked')
  expect(issue(run, { kind: 'volley', group: group.id })).toBe(false)
  expect(run.volleyReady).toBe(0)
  const before = post.lastAction
  fight(run)
  expect(post).toMatchObject({ lastAction: before, pressure: 0 })
  expect(group.health).toBe(10)
  expect(run.events.every(e => e.kind === 'return' && e.to.z !== grid[2].z)).toBe(true)

  run.groups = [approach(1, 260)]
  expect(volleyTarget(run)).toEqual({ group: group.id, post: post.id })
  fight(run)
  expect(run.groups[0].health).toBe(9)
  expect(post.pressure).toBe(1)
})

test('obstructed groups do not monopolize automatic fire, the reserve or the manual shortcut', () => {
  const run = yard()
  run.cleared = 3
  expect(issue(run, { kind: 'reserve', id: 'grid3' })).toBe(true)
  run.reserve!.arriveTick = run.tick
  fight(run)
  expect(run.groups[0].health).toBe(10)
  run.groups.push(approach(4, 90, 2))
  expect(volleyTarget(run)).toMatchObject({ group: 2 })
  fight(run)
  expect(run.groups.map(g => g.health)).toEqual([10, 8])
  expect(run.reserve!.lastAction).toBe(run.tick)
})

test('an area upgrade still needs a visible group and a queued order rechecks the corner before spending its cooldown', () => {
  const run = yard()
  expect(issue(run, { kind: 'range', id: 'grid3' })).toBe(true)
  fight(run)
  expect(run.groups[0].health).toBe(10)
  expect(run.events.some(e => e.kind === 'shell')).toBe(false)
  run.groups = [approach(1, 265)]
  expect(issue(run, { kind: 'volley', group: 1 })).toBe(true)
  run.groups[0].entered = run.tick - 220
  tick(run)
  expect(run.groups[0].health).toBe(10)
  expect(run.volley).toBeNull()
  expect(run.volleyReady).toBeLessThanOrEqual(run.tick)
})

test('a close group emerging from the factory does not expose a neighbour behind its wall', () => {
  const run = createRun()
  expect(issue(run, { kind: 'build', id: 'grid4' })).toBe(true)
  expect(issue(run, { kind: 'range', id: 'grid4' })).toBe(true)
  run.tick = 1000
  run.groups = [approach(1, 30), approach(1, 0, 2)]
  fight(run)
  expect(run.groups.map(g => g.health)).toEqual([8, 10])
})

test('supporting roofs are exempt, high views clear lower roofs and corner contact still counts', () => {
  const workshop = positions.find(site => site.id === 'workshop')!
  const roof = postOrigin(workshop, null)
  const north = { x: 10, z: -9 }
  expect(clearView(roof, north, workshop.id)).toBe(true)
  expect(clearView({ x: 10, z: -21, y: 1.8 }, north)).toBe(false)
  expect(clearView({ x: 4, z: -21, y: 1.8 }, north)).toBe(false)
  expect(clearView({ x: 4, z: -21, y: 1.8 }, { x: 4, z: -9 })).toBe(false)
  expect(clearView({ x: 3.99, z: -21, y: 1.8 }, { x: 3.99, z: -9 })).toBe(true)
  const tower = positions.find(site => site.id === 'tower')!
  const high = postOrigin(tower, null)
  expect(clearView(high, { x: -17, z: 4 }, tower.id)).toBe(false)
  expect(clearView(high, { x: -17, z: -9 }, tower.id)).toBe(true)
  const east = postOrigin(grid[3], null)
  expect(clearView(east, { x: 33, z: -8 })).toBe(false)
  expect(clearView(east, { x: 31, z: -8 })).toBe(true)
})

test('a version 5 checkpoint keeps its original orders and subsequent checkpoints remember the cutover', () => {
  const fresh = createRun()
  issue(fresh, { kind: 'build', id: 'grid2' })
  issue(fresh, { kind: 'occupy', id: 'depot' })
  earlyStart(fresh)
  expect(volleyChoice(fresh, 1)).toBe('blocked')
  const saved = JSON.stringify({
    version: 5, seed: 1942, difficulty: 'soldier', training: false, instructor: null, wave: 1, tick: 1070, speed: 1,
    commands: [
      { tick: 0, order: { kind: 'build', id: 'grid2' } }, { tick: 0, order: { kind: 'occupy', id: 'depot' } },
      { tick: 0, order: { kind: 'early' } }, { tick: 600, order: { kind: 'volley', group: 1 } },
    ],
  })
  const game = new Session(saved)
  expect(game.run).toMatchObject({ tick: 1070, repelled: 8, station: 100 })
  game.toggle()
  game.advance(88000)
  expect(JSON.parse(game.saved!)).toMatchObject({ version: 7, packedWaves: 1, legacyThrough: 1070, wave: 2 })
  const next = new Session(game.saved)
  expect(next.run.tick).toBe(2773)
  expect(next.run.replayingUntil).toBeUndefined()
  const forged = { ...JSON.parse(game.saved!), legacyThrough: 1071 }
  expect(new Session(JSON.stringify(forged)).saved).toBeNull()
  next.restart()
  next.toggle()
  next.advance(60000)
  expect(JSON.parse(next.saved!)).not.toHaveProperty('legacyThrough')
})
