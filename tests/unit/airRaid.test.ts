/** @file Verifies the two hostile models, temporary lights and damage overlays across retries and motion presets. */

import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Scene } from '@babylonjs/core/scene'
import { expect, test } from 'vitest'
import { positions } from '../../src/content/field'
import { aftermath, impactPocket } from '../../src/presentation/aftermath'
import { hostileFlight, hostilePose } from '../../src/presentation/airRaid'
import { battleFrames, quadLimit, stride } from '../../src/presentation/battleFrames'
import { createRun, rules, ticksPerSecond, type Group, type Post } from '../../src/simulation/run'

const crew: Post = {
  damaged: false, lost: false, repairedAt: -1, interruptions: 0, credited: 0,
  id: 'tower', upgrade: 'aa', mastered: false, veteran: false, reliefUsed: false,
  experience: 0, lastAction: -100, disabledUntil: 0, pressure: 0, facing: 0,
}

const tank: Group = {
  id: 1, lane: 0, progress: 1, health: 1, maxHealth: 1, variant: 'line', vehicle: 'tank',
  facing: 0, lastHit: -100, lastShot: -100, entered: 0, travelTicks: 1,
}

function raid() {
  const run = createRun()
  run.air = { impactTick: 100, targets: ['store', 'depot'], covered: ['store'], blackout: false }
  run.posts = [{ ...crew }]
  return run
}

test('two independent passes use mission time and hold still overhead when motion is reduced', () => {
  const run = raid()
  expect(hostilePose(run, 0, false)).toBeNull()
  run.tick = 99
  const pose = hostilePose(run, 0, false)!
  const still = hostilePose(run, 0, true)!
  expect(pose).toMatchObject({ target: 'store', covered: true })
  expect(hostilePose(run, 1, false)).toMatchObject({ target: 'depot', covered: false })
  run.tick = 107
  expect(hostilePose(run, 0, false)!.x).not.toBe(pose.x)
  expect(hostilePose(run, 0, true)).toMatchObject({ x: still.x, y: still.y, z: still.z, bank: still.bank })
  run.tick = 160
  expect(hostilePose(run, 0, false)).toBeNull()
})

test('the tower adds a second beam at mastery and blackout extinguishes both without moving time', () => {
  const run = raid(), frame = battleFrames()
  const single = frame.draw(run, false)
  expect(single).toBeGreaterThan(0)
  run.posts[0].mastered = true
  expect(frame.draw(run, false)).toBe(2 * single)
  run.air!.blackout = true
  expect(frame.draw(run, false)).toBe(0)
  run.tick = 99
  expect(frame.draw(run, false)).toBeGreaterThan(0)
  expect(frame.draw(run, true)).toBe(0)
})

test('a capture ring shrinks to the deadline while fire and smoke leave lasting craters', () => {
  const run = createRun(), frame = battleFrames()
  run.groups = [{ ...tank, captureUntil: rules.captureSeconds * ticksPerSecond }]
  expect(frame.draw(run, false)).toBe(1)
  const ring = frame.vertices.slice(0, stride * 4)
  run.tick += ticksPerSecond
  frame.draw(run, false)
  expect(frame.vertices.slice(0, ring.length)).not.toEqual(ring)
  expect(frame.draw(run, true)).toBe(1)
  expect(frame.vertices.slice(0, ring.length)).toEqual(ring)
  run.tick = run.groups[0].captureUntil!
  expect(frame.draw(run, false)).toBe(0)
  run.wrecks = [{ ...tank, health: 0, fellAt: run.tick }]
  run.scars = [{ x: 0, z: -8, tick: run.tick }]
  const full = frame.draw(run, false)
  const low = frame.draw(run, false, true)
  expect(full).toBeLessThan(quadLimit)
  expect(low).toBeLessThan(full)
  expect(frame.draw(run, true)).toBeLessThan(low)
  run.tick += 91 * ticksPerSecond
  expect(frame.draw(run, false)).toBe(1)
  expect(frame.draw(createRun(), false)).toBe(0)
})

test('covered roofs remain intact, damage overlays and aircraft disappear on retry, and no mesh accepts picks', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const material = new ShaderMaterial('test', scene, {})
    const damage = aftermath(scene, material), attack = hostileFlight(scene, material)
    const run = raid()
    run.tick = 100
    const site = positions.find(s => s.id === 'depot')!
    run.scars = [{ x: site.x, z: site.z, tick: run.tick, site: site.id }]
    expect(impactPocket(run.scars[0]).y).toBeGreaterThan(site.height - 1)
    expect(damage(run)).toBe(true)
    expect(attack(run, false)).toBe(true)
    expect(scene.getMeshByName('damage-store')!.isEnabled()).toBe(false)
    expect(scene.getMeshByName('damage-depot')!.isEnabled()).toBe(true)
    expect(scene.meshes.filter(m => m.name === 'hostileFlight' && m.isEnabled())).toHaveLength(2)
    expect(scene.meshes.some(m => m.isPickable)).toBe(false)
    expect(damage(run)).toBe(false)
    expect(attack(run, false)).toBe(false)
    expect(damage(createRun())).toBe(true)
    expect(attack(createRun(), false)).toBe(true)
    expect(scene.meshes.some(m => m.isEnabled())).toBe(false)
  } finally {
    scene.dispose()
    engine.dispose()
  }
})
