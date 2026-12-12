/** @file Checks battle silhouettes, snow trails and damaged crew visuals through pause and retry. */

import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Scene } from '@babylonjs/core/scene'
import { expect, test } from 'vitest'
import { groupPosition, routes } from '../../src/content/field'
import { aftermath } from '../../src/presentation/aftermath'
import { battleFrames, stride } from '../../src/presentation/battleFrames'
import { defenses } from '../../src/presentation/defenses'
import { roadPose, withdrawal } from '../../src/presentation/roadMotion'
import { march, squadSize, walker } from '../../src/presentation/squadMotion'
import { interrupt } from '../../src/simulation/crew'
import { createRun, issue, rules, ticksPerSecond as hz, type Group } from '../../src/simulation/run'

const squad: Group = {
  id: 2, variant: 'line', progress: .5, lane: 2, health: 6, maxHealth: 6, facing: 0,
  entered: 0, lastShot: -100, lastHit: -100, travelTicks: 300,
}

test('three winter outfits keep distinct formations and turn smoothly around all route bends', () => {
  const patterns = new Set<string>()
  let spread = 0, strideLength = 0, phaseChange = Infinity, rotation = 0
  for (const variant of ['runner', 'guard', 'line'] as const) {
    const formation = march({ ...squad, variant }, 100, false)
    patterns.add(JSON.stringify(formation.spread))
    for (const lane of routes.keys()) {
      let previous = march({ ...squad, variant, lane, progress: 0 }, 0, false)
      for (let tick = 1; tick <= squad.travelTicks; tick++) {
        const group = { ...squad, variant, lane, progress: tick / squad.travelTicks }
        const now = march(group, tick, false)
        const centre = groupPosition(group)
        for (let member = 0; member < squadSize; member++) {
          const current = walker(now, member)
          const prior = walker(previous, member)
          spread = Math.max(spread, Math.hypot(current.x - centre.x, current.z - centre.z))
          strideLength = Math.max(strideLength, Math.hypot(current.x - prior.x, current.z - prior.z))
          phaseChange = Math.min(phaseChange, current.phase - prior.phase)
          rotation = Math.max(rotation, Math.abs(current.angle))
        }
        previous = now
      }
    }
  }
  expect(patterns.size).toBe(3)
  expect(spread).toBeLessThan(1.65)
  expect(strideLength).toBeLessThan(.42)
  expect(phaseChange).toBeGreaterThan(0)
  expect(Number.isFinite(rotation)).toBe(true)
})

test('a trailing walker falters and catches up while retaining a limp, with no change to squad movement', () => {
  const wounded = { ...squad, lastHit: 94, health: 2 }
  const original = structuredClone(wounded)
  const hurt = march(wounded, 100, false)
  const returned = march(wounded, 120, false)
  const member = walker(hurt, 1)
  expect(member.limp).toBeGreaterThan(.6)
  expect(member.effort).toBeGreaterThan(walker(hurt, 0).effort)
  expect(walker(returned, 1).limp).toBe(member.limp)
  expect(returned.flinch).toBeCloseTo(0)
  expect(walker(march(wounded, 100, true), 1)).toMatchObject({ reaction: 0, effort: 0, limp: 0 })
  expect(walker(march(structuredClone(wounded), 100, false), 1)).toEqual(member)
  expect(wounded).toEqual(original)
})

test('the stopping distance stays printed in the snow while trucks reverse along each service road', () => {
  for (const lane of [0, 1]) {
    const truck = { lane, progress: rules.truckStop, tick: 140 }
    const stop = roadPose(lane, truck.progress)
    expect(withdrawal(truck, truck.tick).pose).toEqual(stop)
    const reversing = withdrawal(truck, truck.tick + hz * 4)
    expect(reversing.distance).toBe(stop.travel)
    expect(reversing.pose.travel).toBeLessThan(stop.travel)
    expect(reversing.speed).toBeGreaterThan(.8)
    expect(withdrawal(truck, truck.tick + hz * 7)).toMatchObject({
      strength: 0, speed: 0, pose: { ...routes[lane][0], travel: 0 },
    })
  }
})

test('powder at factory doors and reverse spray respect reduced motion and laptop budgets', () => {
  const frame = battleFrames(), run = createRun()
  run.groups = [{ ...squad, progress: 0 }]
  expect(frame.draw(run, false)).toBe(0)
  run.groups[0].progress = .03
  const full = frame.draw(run, false)
  const low = frame.draw(run, false, true)
  expect(low).toBeGreaterThan(0)
  expect(full).toBeGreaterThan(low)
  expect(frame.draw(run, true)).toBe(0)
  run.groups = []
  run.departedTrucks = [{ lane: 0, progress: rules.truckStop, tick: 0 }]
  run.tick = hz * 4
  expect(frame.draw(run, false)).toBeGreaterThan(0)
  expect(frame.draw(run, true)).toBe(0)
})

test('a wreck settles under smoke after the flash and leaves cold debris after 90 seconds', () => {
  const frame = battleFrames(), run = createRun()
  run.wrecks = [{ ...squad, vehicle: 'car', lane: 1, health: 0, fellAt: 0 }]
  run.tick = hz * 43
  const count = frame.draw(run, false)
  expect(count).toBeGreaterThan(1)
  const first = frame.vertices.slice(0, count * stride * 4)
  expect(frame.draw(run, true)).toBe(1)
  expect(frame.draw(run, false)).toBe(count)
  expect(frame.vertices.slice(0, first.length)).toEqual(first)
  run.tick = hz * 91
  expect(frame.draw(run, false)).toBe(0)
  expect(run.wrecks).toHaveLength(1)
})

test('the damaged crew, empty deck and visiting worker remain distinct and clear after a restart', async () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const material = new ShaderMaterial('yard', scene, {})
    const field = defenses(scene, material), glass = aftermath(scene, material)
    await field.ready
    const run = createRun(1942, true, 'store', 'veteran')
    const on = (name: string) => scene.meshes.some(mesh => mesh.name === 'store-' + name && mesh.isEnabled())
    const frame = battleFrames()
    const update = () => { field.update(run, 0); glass(run) }
    expect(issue(run, { kind: 'occupy', id: 'store' })).toBe(true)
    const post = run.posts[0]
    update()
    expect(on('veteran')).toBe(true)
    for (let i = 0; i < rules.damageThreshold; i++) interrupt(run, post)
    update()
    expect(on('damaged') && on('crew')).toBe(true)
    expect(frame.draw(run, false)).toBeGreaterThan(0)
    post.interruptions = 0
    for (let i = 0; i < rules.damageThreshold; i++) interrupt(run, post)
    update()
    expect(on('abandoned')).toBe(true)
    expect(on('veteran') || on('crew') || on('damaged')).toBe(false)
    expect(issue(run, { kind: 'replace', id: 'store' })).toBe(true)
    update()
    expect(on('crew') && on('worker') && on('toolbox')).toBe(true)
    expect(on('abandoned')).toBe(false)
    expect(frame.draw(run, false)).toBe(0)
    expect(field.update(run, 0)).toBe(false)
    run.tick = hz * 5
    update()
    expect(on('worker') || on('toolbox')).toBe(false)
    expect(scene.getMeshByName('damage-store')!.isEnabled()).toBe(true)
    const fresh = createRun()
    field.update(fresh, 0)
    glass(fresh)
    expect(scene.meshes.some(mesh => mesh.isEnabled() || mesh.isPickable)).toBe(false)
  } finally {
    scene.dispose()
    engine.dispose()
  }
})
