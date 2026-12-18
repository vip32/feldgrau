/** @file Check station values under preserved rules, neutral model projections and silent role examples. */

import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Scene } from '@babylonjs/core/scene'
import { expect, test } from 'vitest'
import { archiveIds, archiveText, archiveValues as text } from '../../src/content/archive'
import { de } from '../../src/content/de'
import { facts } from '../../src/ui/archiveFacts'
import { demo } from '../../src/presentation/archiveDemo'
import { machines } from '../../src/presentation/archiveMachines'
import { configurations } from '../../src/presentation/archivePeople'
import { trace } from '../../src/presentation/archivePlates'
import { createRun } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { diagram } from '../../src/ui/archiveSketch'

test('all sections use one to three game facts for the current difficulty', () => {
  const run = createRun(1942, false, null, 'veteran')
  const before = structuredClone(run)
  for (const id of archiveIds) {
    for (const choice of configurations(id)) {
      const sheet = facts(run, choice)
      expect(sheet.difficulty).toBe('veteran')
      expect(sheet.rows.length).toBeGreaterThan(0)
      expect(sheet.rows.length).toBeLessThanOrEqual(3)
      for (const row of sheet.rows) expect(row.value).toBeTruthy()
    }
  }
  expect(run).toEqual(before)
})

test('the eastern post and tower follow the restored attempt until a fresh start', () => {
  const game = new Session()
  game.run.ruleVersion = 8
  for (const id of ['store', 'depot']) {
    game.order({ kind: 'occupy', id })
    game.order({ kind: 'capacity', id })
  }
  game.toggle()
  game.advance(60_000)
  game.order({ kind: 'delivery' })
  game.advance(155_000)
  game.reply('schedule')
  game.advance(79_000)
  game.order({ kind: 'priority' })
  game.advance(36_000)
  game.order({ kind: 'build', id: 'grid4' })
  game.order({ kind: 'range', id: 'grid4' })
  game.order({ kind: 'occupy', id: 'tower' })
  game.order({ kind: 'aa', id: 'tower' })
  game.advance(120_000)
  game.order({ kind: 'master', id: 'tower' })
  game.advance(60_000)

  const restored = new Session(game.saved)
  expect(restored.run).toMatchObject({ ruleVersion: 8, tick: 10085 })
  const east = configurations('outpost')[0]
  const tower = { ...configurations('tower')[0], upgrade: 'aa', mastered: true } as const
  expect(facts(restored.run, east)).toMatchObject({ site: 'grid4', difficulty: 'soldier' })
  expect(facts(restored.run, east).rows).toContainEqual({ label: archiveText.endurance, value: 7 })
  expect(facts(restored.run, tower).rows).toEqual([
    { label: text.cost, value: '550 ' + de.currency }, { label: text.cover, value: 2 },
  ])
  expect(restored.saved).toBe(game.saved)
  restored.restart()
  expect(facts(restored.run, east).rows).toContainEqual({ label: archiveText.endurance, value: 10 })
  expect(facts(restored.run, tower).rows).toContainEqual({ label: text.relief, value: '9 ' + text.seconds })
})

test('a portrait keeps the whole crew price and roster, and truck passengers depend on the stop', () => {
  const run = createRun()
  const choice = { id: 'outpost', member: 2, upgrade: 'capacity', mastered: true } as const
  expect(facts(run, choice).rows).toContainEqual({ label: text.cost, value: '550 ' + de.currency })
  expect(facts({ ...run, ruleVersion: 10 }, choice).rows).toContainEqual({ label: text.cost, value: '650 ' + de.currency })
  expect(facts(run, choice).rows).toContainEqual({ label: text.size, value: 3 })
  expect(facts(run, configurations('truck')[0]).rows).toEqual([
    { label: text.first, value: 3 }, { label: text.stop, value: '2 ' + text.passengers },
    { label: text.drop, value: '1 ' + text.passenger },
  ])
  const guard = configurations('guard')[0]
  expect(facts(run, guard).rows).toContainEqual({ label: text.variation, value: text.extra })
  expect(facts({ ...run, ruleVersion: 7 }, guard).rows).toContainEqual({ label: text.variation, value: text.original })
  expect(facts({ ...run, difficulty: 'recruit' }, guard).rows).toContainEqual({ label: text.variation, value: text.original })
})

test('three views of a vehicle show distinct outlines with ink and clear paper', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const model = machines(scene, 'truck')
    const ink = [0, 1, 2].map(plane => trace(model.root, plane).filter((_, i) => i % 4 === 3))
    expect(ink[0]).not.toEqual(ink[1])
    expect(ink[0]).not.toEqual(ink[2])
    expect(ink[1]).not.toEqual(ink[2])
    for (const alpha of ink) {
      expect(alpha.filter(a => a > 0).length).toBeGreaterThan(500)
      expect(alpha[0]).toBe(0)
    }
  } finally { engine.dispose() }
})

test.each(archiveIds)('%s tells the same story in three ordered stills as on replay', id => {
  const frames = [0, 3, 6].map(t => demo(id, t))
  expect(new Set(frames.map(f => f.label))).toHaveLength(3)
  expect(demo(id, -1)).toEqual(frames[0])
  expect(demo(id, 7)).toEqual(frames[2])
  for (const frame of frames) {
    expect(frame.selection.id).toBe(id)
    for (const actor of frame.actors) expect(actor.position.every(Number.isFinite)).toBe(true)
  }
  const svg = diagram(id)
  expect(svg).toContain('viewBox="0 0 100 48"')
  expect(svg).toContain('aria-hidden="true"')
  expect(svg).not.toContain('undefined')
  expect(svg.match(/data-actor/g)).toHaveLength(frames[2].actors.length)
  if (id === 'line') expect(svg.match(/<circle /g)).toHaveLength(5)
})

test('arrivals, upgraded crews and relative speeds are visible without narration', () => {
  expect(demo('roof', 0).actors).toHaveLength(0)
  expect(demo('roof', 6).actors).toHaveLength(1)
  expect(demo('tower', 6).selection.upgrade).toBe('aa')
  expect(demo('outpost', 6).selection.upgrade).toBe('capacity')
  expect(demo('truck', 6).actors.filter(a => a.id === 'line')).toHaveLength(2)
  const separation = (at: number) => {
    const [runner, line] = demo('runner', at).actors
    return runner.position[0] - line.position[0]
  }
  expect(separation(0)).toBeLessThan(0)
  expect(separation(6)).toBeGreaterThan(0)
})

test.each(['tower', 'outpost'] as const)('the middle %s still shows the first operator making space', id => {
  const x = (seconds: number) => demo(id, seconds).actors[0].position[0]
  expect(x(3)).toBeLessThan(x(0))
  expect(x(3)).toBeGreaterThan(x(6))
  expect(demo(id, 3).actors).toHaveLength(1)
  expect(demo(id, 6).actors).toHaveLength(2)
})
