/** @file Checks bounded remnants, clean restarts and identical scenery when replaying the train yard. */

import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Scene } from '@babylonjs/core/scene'
import { expect, test } from 'vitest'
import { groupPosition } from '../../src/content/field'
import { aftermath } from '../../src/presentation/aftermath'
import { debrisLimits, interrupt, leaveDebris } from '../../src/simulation/crew'
import { createRun, issue, rules, ticksPerSecond, type Group } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

const fallen: Group = {
  id: 1, lane: 0, progress: .3, health: 0, maxHealth: 4, variant: 'line',
  facing: 0, lastShot: -1, lastHit: 0, entered: 0, travelTicks: 300,
}

test('two separated drops per wave leave the gate clear and keep all fall timings intact', () => {
  const run = createRun()
  for (const lane of [0, 0, 1, 2]) leaveDebris(run, { ...fallen, lane })
  expect(run.kits.map(k => k.lane)).toEqual([0, 1])
  run.cleared++
  leaveDebris(run, { ...fallen, progress: .36 })
  leaveDebris(run, { ...fallen, progress: .94 })
  leaveDebris(run, { ...fallen, progress: .57 })
  expect(run.kits.map(k => k.progress)).toEqual([.3, .3, .57])
  expect(run.fallen).toHaveLength(7)
  expect(run.scars).toHaveLength(0)
})

test('retiring an old vehicle leaves low scrap while only six wrecks can still smoke', () => {
  const run = createRun()
  for (let i = 0; i < 16; i++) {
    leaveDebris(run, { ...fallen, id: i + 1, vehicle: 'car', lane: i % 2, progress: .1 * Math.floor(i / 2) })
  }
  expect(run.wrecks.map(w => w.id)).toEqual([11, 12, 13, 14, 15, 16])
  expect(run.scrap).toHaveLength(debrisLimits.scrap)
  expect(run.scrap[0]).toEqual(groupPosition({ lane: 0, progress: 0 }))
  expect(run.kits).toHaveLength(0)
})

test('a single non-pickable mesh retains kit, scrap and repaired timber and resets from a checkpoint', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const update = aftermath(scene, new ShaderMaterial('test', scene, {}))
    const mesh = scene.getMeshByName('yard-debris')!
    const pieces = () => [...mesh.getVerticesData('position')!].filter(n => n !== 0).length
    const game = new Session()
    const { run } = game
    for (const id of ['store', 'depot']) {
      expect(game.order({ kind: 'occupy', id })).toBe(true)
      expect(game.order({ kind: 'capacity', id })).toBe(true)
    }
    game.toggle()
    game.advance(65000)
    expect(run.fallen).toHaveLength(0)
    expect(run.kits.length).toBeGreaterThan(0)
    expect(update(run)).toBe(true)
    expect(mesh.isPickable).toBe(false)
    expect(mesh.isEnabled()).toBe(true)
    expect(update(run)).toBe(false)
    const snapshot = mesh.getVerticesData('position')!.slice()
    const count = pieces()
    expect(count).toBeGreaterThan(0)
    run.scrap.push({ x: 14, z: -9 })
    expect(update(run)).toBe(true)
    expect(pieces()).toBeGreaterThan(count)
    const afterScrap = pieces()
    run.rm = 500
    expect(issue(run, { kind: 'build', id: 'grid1' })).toBe(true)
    for (let i = 0; i < rules.damageThreshold; i++) interrupt(run, run.posts.at(-1)!)
    expect(issue(run, { kind: 'repair', id: 'grid1' })).toBe(true)
    expect(update(run)).toBe(true)
    expect(pieces()).toBeGreaterThan(afterScrap)
    expect(game.retry()).toBe(true)
    expect(game.run.kits).toEqual(run.kits)
    expect(update(game.run)).toBe(true)
    expect(mesh.getVerticesData('position')).toEqual(snapshot)
    game.restart()
    expect(update(game.run)).toBe(true)
    expect(mesh.isEnabled()).toBe(false)
    leaveDebris(game.run, fallen)
    expect(update(game.run)).toBe(false)
    game.run.tick += ticksPerSecond
    expect(update(game.run)).toBe(true)
    expect(mesh.isEnabled()).toBe(true)
  } finally {
    scene.dispose()
    engine.dispose()
  }
})
