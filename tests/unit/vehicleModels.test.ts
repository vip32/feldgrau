/** @file Exercises vehicle, passenger and reserve rendering without needing a GPU. */

import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { Scene } from '@babylonjs/core/scene'
import { expect, test } from 'vitest'
import { grid, groupPosition } from '../../src/content/field'
import { sites } from '../../src/content/yard'
import { infantry } from '../../src/presentation/infantry'
import { squadSize } from '../../src/presentation/squadMotion'
import { reservePose } from '../../src/presentation/vehicles'
import { dispatch } from '../../src/simulation/crew'
import { createRun, rules, ticksPerSecond, type Group } from '../../src/simulation/run'

function unit(id: number, vehicle?: Group['vehicle']): Group {
  return {
    id, lane: 1, progress: rules.truckStop, health: 5, maxHealth: 5, variant: 'line', vehicle,
    lastHit: -50, lastShot: -50, facing: 0, entered: 0, travelTicks: 260,
  }
}

test('the mobile reserve takes the open apron between all parking bays and stops at the ordered point', () => {
  for (const from of grid) {
    for (const to of grid) {
      if (from === to) continue
      const run = createRun()
      run.cleared = 3
      for (const site of [from, to]) {
        expect(dispatch(run, site.id)).toBe(true)
        const order = run.reserve!
        expect(reservePose(order, order.startTick)).toMatchObject(order.from)
        expect(reservePose(order, order.arriveTick + 20)).toMatchObject(order.to)
        for (let tick = order.startTick; tick <= order.arriveTick; tick++) {
          const { x, z, yaw } = reservePose(order, tick)
          expect(Number.isFinite(yaw)).toBe(true)
          const clear = sites.every(site =>
            Math.abs(x - site.x) > site.width / 2 + 1.16 || Math.abs(z - site.z) > site.depth / 2 + 1.16)
          expect(clear).toBe(true)
        }
        run.tick = order.arriveTick
      }
    }
  }
})

test('mixed groups, returning trucks and wrecks reuse five vehicle draws and never create extra squads', async () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const field = infantry(scene)
    await field.ready
    const model = (name: string) => scene.getMeshByName(name) as Mesh
    const count = (name: string) => model(name).isEnabled() ? model(name).thinInstanceCount : 0
    const meshCount = scene.meshes.length
    const run = createRun()
    run.tick = 100
    run.cleared = 3
    run.groups = [unit(1), unit(2, 'truck'), unit(3, 'car'), unit(4, 'tank')]
    run.wrecks = Array.from({ length: 6 }, (_, i) => ({
      ...unit(5 + i, 'tank'), lane: 0, progress: .16 * i, health: 0, fellAt: 98,
    }))
    expect(field.update(run, 0)).toBe(true)
    expect(field.update(run, 0)).toBe(false)
    expect(dispatch(run, 'grid3')).toBe(true)
    expect(field.update(run, 0)).toBe(true)
    expect(count('motor-truck')).toBe(1)
    expect(count('motor-car')).toBe(1)
    expect(count('motor-tank')).toBe(7)
    expect(count('motor-reserve')).toBe(1)
    expect(count('motor-ground')).toBe(10)
    expect(count('infantry-line')).toBe(squadSize)
    const stop = groupPosition(run.groups[1])
    const walkers = model('infantry-line').thinInstanceGetWorldMatrices()
    expect(walkers.every(m => Math.abs(m.m[14] - stop.z) > 1.21)).toBe(true)

    run.tick++
    run.departedTrucks = [{ lane: 1, progress: rules.truckStop, tick: run.tick }]
    run.groups = [unit(11), unit(12)]
    expect(field.update(run, 1)).toBe(true)
    expect(count('infantry-line')).toBe(2 * squadSize)
    expect(count('motor-truck')).toBe(1)
    // Babylon caches the first matrix snapshot for each mesh. Check the
    // footprint at the stop and the truck itself after reversing.
    const footprint = model('motor-ground').thinInstanceGetWorldMatrices()
    expect(footprint.some(m => Math.abs(m.m[12] - stop.x) < .001)).toBe(true)
    run.tick += 4 * ticksPerSecond
    expect(field.update(run, 1, true)).toBe(true)
    const truck = model('motor-truck').thinInstanceGetWorldMatrices()[0]
    expect(truck.m[12]).toBeGreaterThan(stop.x + 5)
    const retry = createRun()
    retry.tick = run.tick
    expect(field.update(retry, 1, true)).toBe(true)
    expect(scene.meshes).toHaveLength(meshCount)
    expect(scene.meshes.every(mesh => !mesh.isEnabled())).toBe(true)
  } finally {
    scene.dispose()
    engine.dispose()
  }
})
