/** @file Exercises squad roles, counterfire, manual orders, their lifetime and long combat replays. */

import { expect, test } from 'vitest'
import { groupPosition, routes } from '../../src/content/field'
import { mission } from '../../src/content/mission'
import { endurance, volleyTarget } from '../../src/simulation/combat'
import { createRun, earlyStart, issue, rules, tick, ticksPerSecond, type Run } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

function step(run: Run, count: number) {
  for (let i = 0; i < count; i++) tick(run)
}

test('the first pack comes from four directions and a ground post can fire a directed burst', () => {
  const run = createRun()
  expect(issue(run, { kind: 'build', id: 'grid2' })).toBe(true)
  earlyStart(run)
  const { groups, tick: start, commandPoints } = run
  expect(new Set(groups.map(g => g.lane)).size).toBe(mission.waves[0].pack)
  expect(issue(run, { kind: 'volley', group: groups[1].id })).toBe(false)
  // B cannot see the first squad behind the warehouse. C can.
  expect(volleyTarget(run)).toBeNull()
  expect(issue(run, { kind: 'build', id: 'grid3' })).toBe(true)
  const { rm } = run
  const choice = volleyTarget(run)!
  expect(choice).toEqual({ group: groups[0].id, post: 'grid3' })
  expect(issue(run, { kind: 'volley', group: choice.group })).toBe(true)
  expect(volleyTarget(run)).toBeNull()
  expect(run.repelled).toBe(0)
  tick(run)
  expect(run.events.at(-1)?.kind).toBe('burst')
  expect(run.groups).not.toContain(groups[0])
  expect(run.fallen[0]).toMatchObject({ id: choice.group, fellAt: start + 1 })
  expect(run).toMatchObject({ rm, commandPoints, repelled: 1, volleyReady: start + rules.volleyCooldown * ticksPerSecond })
  step(run, rules.fallenTicks)
  expect(run.fallen[0].id).toBe(choice.group)
  tick(run)
  expect(run.fallen.some(g => g.id === choice.group)).toBe(false)
  expect(run.events.every(e => run.tick - e.tick <= rules.eventTicks)).toBe(true)
})

test('incoming fire temporarily silences crews and fortified sites withstand more pressure', () => {
  const run = createRun()
  issue(run, { kind: 'occupy', id: 'store' })
  const post = run.posts[0]
  expect(endurance(run, { ...post, id: 'grid3' })).toBeGreaterThan(endurance(run, post))
  earlyStart(run)
  for (let i = 0; i < 15 * ticksPerSecond && !post.disabledUntil; i++) tick(run)
  expect(run.events.some(e => e.kind === 'return')).toBe(true)
  expect(post.disabledUntil - run.tick).toBe(rules.rallySeconds * ticksPerSecond)
  expect(volleyTarget(run)).toBeNull()
  const last = post.lastAction
  step(run, rules.rallySeconds * ticksPerSecond - 1)
  expect(post.lastAction).toBe(last)
  tick(run)
  expect(post.lastAction).toBe(run.tick)
})

test('shells affect multiple groups gathering at a junction', () => {
  const run = createRun()
  earlyStart(run)
  step(run, 14 * ticksPerSecond)
  issue(run, { kind: 'build', id: 'grid3' })
  issue(run, { kind: 'range', id: 'grid3' })
  tick(run)
  expect(run.events.some(e => e.kind === 'shell' && e.tick === run.tick)).toBe(true)
  expect(run.groups.filter(g => g.lastHit === run.tick).length).toBeGreaterThan(1)
})

test('an air order locks its location, charges once and resolves at exactly two seconds', () => {
  const run = createRun()
  const order = { kind: 'raid', lane: 0, progress: 0 } as const
  expect(issue(run, order)).toBe(false)
  earlyStart(run)
  for (const lane of [NaN, -1, .2, routes.length]) expect(issue(run, { ...order, lane })).toBe(false)
  for (const progress of [NaN, -1, 1.1]) expect(issue(run, { ...order, progress })).toBe(false)
  const empty = { ...run, commandPoints: 0 }
  expect(issue(empty, order)).toBe(false)
  const at = groupPosition(order)
  const { tick: start, commandPoints } = run
  expect(issue(run, order)).toBe(true)
  expect(issue(run, order)).toBe(false)
  step(run, rules.raidDelay * ticksPerSecond - 1)
  expect(run.raid).toMatchObject(at)
  expect(run.repelled).toBe(0)
  tick(run)
  expect(run.events.at(-1)).toMatchObject({ kind: 'bomb', to: at })
  expect(run.repelled).toBe(1)
  expect(run.raid).toBeNull()
  expect(run.strikes).toBe(1)
  expect(run.commandPoints).toBe(commandPoints - rules.raidPoints)
  expect(run.raidReady).toBe(start + rules.raidCooldown * ticksPerSecond)
  expect(issue(run, order)).toBe(false)
})

test('large mixed waves and more than 64 inputs replay at the final checkpoint', () => {
  const game = new Session()
  for (const id of ['store', 'depot']) {
    game.order({ kind: 'occupy', id })
    game.order({ kind: 'capacity', id })
  }
  game.toggle()
  const { run } = game
  const roles = new Set()
  let max = 0
  for (let t = 0; t < mission.departureSeconds * ticksPerSecond && run.cleared < 9; t++) {
    if (run.radio === 'pending') game.reply('schedule')
    if (run.tick === mission.story.duskSeconds * ticksPerSecond) {
      game.order({ kind: 'build', id: 'grid3' })
      game.order({ kind: 'range', id: 'grid3' })
      expect(game.order({ kind: 'ap', id: 'depot' })).toBe(true)
      expect(game.order({ kind: 'build', id: 'grid4' })).toBe(true)
    }
    const choice = volleyTarget(run)
    if (choice) game.order({ kind: 'volley', group: choice.group })
    game.advance(1000 / ticksPerSecond)
    max = Math.max(max, run.groups.length)
    for (const group of run.groups) roles.add(group.variant)
  }
  expect(roles).toEqual(new Set(['line', 'runner', 'guard']))
  expect(max).toBeGreaterThanOrEqual(8)
  expect(run.cleared).toBe(9)
  expect(JSON.parse(game.saved!).commands.length).toBeGreaterThan(64)
  expect(new Session(game.saved).run).toEqual(run)
})
