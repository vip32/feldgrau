/** @file Checks first encounters at committed orders and mission ticks, including validated checkpoint replay. */

import { expect, test } from 'vitest'
import { groupPosition } from '../../src/content/field'
import { hostilePose } from '../../src/presentation/airRaid'
import { approaching, enter, incomingLanes } from '../../src/simulation/column'
import { ticksPerSecond as hz } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

function opening(speed: 1 | 3 = 1, version: 8 | 9 = 9) {
  const game = new Session()
  game.speed = speed
  game.run.ruleVersion = version
  for (const id of ['store', 'depot']) {
    expect(game.order({ kind: 'occupy', id })).toBe(true)
    expect(game.order({ kind: 'capacity', id })).toBe(true)
  }
  game.toggle()
  return game
}

function towerGame(speed: 1 | 3, version: 8 | 9, drain = false) {
  const game = opening(speed, version)
  if (drain) game.drainEncounters()
  game.advance(60_000 / speed)
  expect(game.order({ kind: 'delivery' })).toBe(true)
  game.advance(155_000 / speed)
  expect(game.reply('schedule')).toBe(true)
  if (drain) game.drainEncounters()
  game.advance(79_000 / speed)
  expect(game.order({ kind: 'priority' })).toBe(true)
  game.advance(36_000 / speed)
  expect(game.order({ kind: 'build', id: 'grid4' })).toBe(true)
  expect(game.order({ kind: 'range', id: 'grid4' })).toBe(true)
  expect(game.order({ kind: 'occupy', id: 'tower' })).toBe(true)
  expect(game.order({ kind: 'aa', id: 'tower' })).toBe(true)
  if (drain) game.drainEncounters()
  game.advance(120_000 / speed)
  expect(game.order({ kind: 'master', id: 'tower' })).toBe(true)
  game.advance(60_000 / speed)
  return game
}

test.each(['store', 'depot', 'workshop'])('staffing %s discovers a roof crew', id => {
  const game = new Session()
  if (id === 'workshop') {
    game.run.radio = 'hold'
    game.run.tick = 330 * hz
  }
  expect(game.order({ kind: 'occupy', id })).toBe(true)
  expect(game.drainEncounters()).toEqual([{ tick: game.run.tick, role: 'roof' }])
})

test.each(['grid1', 'grid2', 'grid3', 'grid4'])('building %s discovers an outpost alongside the tower', id => {
  const game = new Session()
  expect(game.order({ kind: 'occupy', id: 'tower' })).toBe(true)
  expect(game.order({ kind: 'build', id })).toBe(true)
  expect(game.drainEncounters()).toEqual([{ tick: 0, role: 'tower' }, { tick: 0, role: 'outpost' }])
  expect(game.order({ kind: 'aa', id: 'tower' })).toBe(true)
  expect(game.order({ kind: 'build', id: id === 'grid1' ? 'grid2' : 'grid1' })).toBe(true)
  expect(game.drainEncounters()).toEqual([])
})

test('only committed placements count, excluding refusals, previews and undo', () => {
  const game = new Session()
  expect(game.order({ kind: 'occupy', id: 'workshop' })).toBe(false)
  expect(game.order({ kind: 'build', id: 'store' })).toBe(false)
  expect(game.order({ kind: 'reserve', id: 'grid1' })).toBe(false)
  game.toggle()
  game.toggle()
  expect(game.order({ kind: 'occupy', id: 'tower' })).toBe(true)
  game.undo()
  expect(game.drainEncounters()).toEqual([])
  expect(game.order({ kind: 'occupy', id: 'store' })).toBe(true)
  expect(game.drainEncounters()).toEqual([])
  game.toggle()
  expect(game.drainEncounters()).toEqual([{ tick: 0, role: 'roof' }])
  expect(game.drainEncounters()).toEqual([])
})

test('the first reserve dispatch counts on commitment, before arrival and only once', () => {
  const game = opening()
  game.advance(204_000)
  game.drainEncounters()
  game.toggle()
  expect(game.order({ kind: 'reserve', id: 'grid3' })).toBe(true)
  expect(game.drainEncounters()).toEqual([])
  game.toggle()
  expect(game.drainEncounters()).toEqual([{ tick: 204 * hz, role: 'reserve' }])
  game.advance(4000)
  expect(game.order({ kind: 'reserve', id: 'grid1' })).toBe(true)
  expect(game.drainEncounters()).toEqual([])
})

test('forecasts and approach previews stay silent until early start admits the first pack', () => {
  const game = new Session()
  game.toggle()
  game.advance(25_000)
  expect(incomingLanes(game.run)).toHaveLength(4)
  expect(approaching(game.run, 5 * hz)).toHaveLength(4)
  expect(game.drainEncounters()).toEqual([])
  expect(game.early()).toBe(true)
  expect(game.drainEncounters()).toEqual([{ tick: 30 * hz, role: 'line' }])
})

test('a group removed on its admission tick still counts', () => {
  const game = new Session()
  // Isolate the last member of the first pack with an effect already due at its entrance.
  game.run.spawned = 3
  game.run.tick = 30 * hz - 1
  game.run.raid = { ...groupPosition({ lane: 1, progress: 0 }), impactTick: 30 * hz }
  game.toggle()
  game.advance(50)
  expect(game.run.fallen).toHaveLength(1)
  expect(game.run.groups).toEqual([])
  expect(game.drainEncounters().map(e => e.role)).toEqual(['line'])
})

test('a truck counts before its escort and dismount uses the actual tick even between frames', () => {
  const game = new Session()
  const { run } = game
  run.cleared = 2
  run.spawned = 32
  run.tick = 160 * hz
  const roles: string[] = []
  enter(run, event => roles.push(event.role))
  expect(roles).toEqual(['truck', 'line', 'line'])
  // Isolate a stopped truck one tick before dismount, with a second effect due one tick later.
  const truck = run.groups[0]
  run.groups = [truck]
  truck.health = 0
  run.tick += 111
  run.raid = { ...groupPosition({ lane: truck.lane, progress: .43 }), impactTick: run.tick + 2 }
  game.speed = 3
  game.toggle()
  game.advance(50)
  expect(run.groups).toEqual([])
  expect(run.fallen).toHaveLength(1)
  expect(game.drainEncounters()).toEqual([{ tick: 3312, role: 'line' }])
})

test.each([true, false])('an assigned pass counts at its first visible tick, intercepted = %s', intercepted => {
  const game = new Session()
  game.order({ kind: 'occupy', id: 'store' })
  if (intercepted) {
    game.order({ kind: 'occupy', id: 'tower' })
    game.order({ kind: 'aa', id: 'tower' })
  }
  game.drainEncounters()
  game.run.tick = 332 * hz - 1
  game.toggle()
  game.advance(14_000)
  expect(game.run.air?.targets).toEqual(['store'])
  expect(hostilePose(game.run, 0, false)).toBeNull()
  expect(game.drainEncounters()).toEqual([])
  game.advance(50)
  expect(hostilePose(game.run, 0, false)).toMatchObject({ covered: intercepted })
  expect(game.drainEncounters()).toEqual([{ tick: 346 * hz, role: 'flight' }])
  game.advance(4000)
  expect(game.run.intercepted).toBe(Number(intercepted))
  expect(game.drainEncounters()).toEqual([])
})

test('an empty air warning never admits a flight', () => {
  const game = new Session()
  game.run.tick = 332 * hz - 1
  game.toggle()
  game.advance(18_050)
  expect(game.run.air?.targets).toEqual([])
  expect(game.drainEncounters()).toEqual([])
})

test('first encounters keep their exact order and ticks at normal and triple speed', () => {
  const normal = towerGame(1, 9).drainEncounters()
  expect(normal).toEqual([
    { tick: 0, role: 'roof' }, { tick: 30 * hz, role: 'line' }, { tick: 71 * hz, role: 'runner' },
    { tick: 160 * hz, role: 'truck' }, { tick: 4456, role: 'guard' }, { tick: 274 * hz, role: 'car' },
    { tick: 330 * hz, role: 'outpost' }, { tick: 330 * hz, role: 'tower' },
    { tick: 346 * hz, role: 'flight' }, { tick: 405 * hz, role: 'tank' },
  ])
  expect(towerGame(3, 9).drainEncounters()).toEqual(normal)
})

test.each([[5, 1013], [6, 1020]])('version %i recovers the first wave only at its original boundary', (version, tick) => {
  // The same orders finished seven ticks earlier before the cover rules changed.
  const checkpoint = {
    version, seed: 1942, difficulty: 'soldier', training: false, instructor: null, wave: 1, tick, speed: 1,
    commands: ['store', 'depot'].map(id => ({ tick: 0, order: { kind: 'occupy', id } })),
  }
  const saved = JSON.stringify(checkpoint)
  const restored = new Session(saved)
  expect(restored.saved).toBe(saved)
  expect(restored.takeRestored()).toEqual([{ tick: 0, role: 'roof' }, { tick: 600, role: 'line' }])
  expect(restored.drainEncounters()).toEqual([])

  const mismatched = new Session(JSON.stringify({ ...checkpoint, tick: version === 5 ? 1020 : 1013 }))
  expect(mismatched.saved).toBeNull()
  expect(mismatched.takeRestored()).toEqual([])
})

test('a historical version 7 area build recovers only its recorded roles', () => {
  const saved = JSON.stringify({
    version: 7, seed: 1942, difficulty: 'soldier', training: false, instructor: null, wave: 9, tick: 11097, speed: 1,
    commands: [
      { tick: 0, order: { kind: 'occupy', id: 'store' } }, { tick: 0, order: { kind: 'range', id: 'store' } },
      { tick: 0, order: { kind: 'occupy', id: 'depot' } }, { tick: 0, order: { kind: 'range', id: 'depot' } },
      { tick: 940, order: { kind: 'delivery' } }, { tick: 4300, order: { kind: 'reply', choice: 'schedule' } },
      { tick: 5080, order: { kind: 'build', id: 'grid3' } }, { tick: 5900, order: { kind: 'range', id: 'grid3' } },
      { tick: 6120, order: { kind: 'build', id: 'grid2' } }, { tick: 8600, order: { kind: 'range', id: 'grid2' } },
    ],
  })
  const game = new Session(saved)
  expect(game.drainEncounters()).toEqual([])
  expect(game.takeRestored().map(e => e.role)).toEqual([
    'roof', 'line', 'runner', 'truck', 'guard', 'outpost', 'car', 'flight', 'tank',
  ])
  expect(game.takeRestored()).toEqual([])
})

test.each([8, 9] as const)('draining preserves version %i checkpoint bytes and restore stays silent', version => {
  const live = towerGame(1, version)
  const drained = towerGame(1, version, true)
  expect(drained.saved).toBe(live.saved)
  expect(drained.run).toEqual(live.run)
  const restored = new Session(live.saved)
  expect(restored.run.ruleVersion).toBe(version)
  expect(restored.drainEncounters()).toEqual([])
  const events = live.drainEncounters()
  expect(restored.takeRestored()).toEqual(events)
  expect(restored.takeRestored()).toEqual([])
  restored.toggle()
  restored.advance(32_000)
  expect(restored.drainEncounters()).toEqual([])
  expect(restored.retry()).toBe(true)
  expect(restored.takeRestored()).toEqual(events)
  expect(restored.drainEncounters()).toEqual([])
})

test('a failed final wave comparison discards every replay candidate', () => {
  const saved = JSON.parse(towerGame(1, 9).saved!)
  const corrupt = JSON.stringify({ ...saved, wave: saved.wave + 1 })
  const game = new Session(corrupt)
  expect(game.saved).toBeNull()
  expect(game.takeRestored()).toEqual([])
  expect(game.drainEncounters()).toEqual([])
})

test('restart discards both pending buffers and allows new first sightings', () => {
  const game = opening()
  game.advance(60_000)
  expect(game.retry()).toBe(true)
  expect(game.drainEncounters()).toEqual([])
  game.toggle()
  game.advance(30_000)
  game.restart()
  expect(game.takeRestored()).toEqual([])
  expect(game.drainEncounters()).toEqual([])
  expect(game.order({ kind: 'occupy', id: 'store' })).toBe(true)
  expect(game.drainEncounters()).toEqual([{ tick: 0, role: 'roof' }])
})
