/** @file Checks battle render pools, fall lifetime and defensive placement without a GPU. */

import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { Scene } from '@babylonjs/core/scene'
import { expect, test } from 'vitest'
import { positions } from '../../src/content/field'
import { deckHeight, postOrigin } from '../../src/content/post'
import { defenses, signalHeight } from '../../src/presentation/defenses'
import { createRun, rules, type Group } from '../../src/simulation/run'

test('each post has a standing surface, visible effect and a clear marker above the crew', () => {
  for (const site of positions) {
    expect(deckHeight(site)).toBeGreaterThan(site.height)
    for (const style of [null, 'capacity', 'range'] as const) {
      const centre = postOrigin(site, style)
      expect(centre).toMatchObject({ x: site.x, z: site.z })
      expect(centre.y).toBeGreaterThan(deckHeight(site) + 1)
      expect(signalHeight(site, style)).toBeGreaterThan(centre.y)
    }
  }
})

test('squads share one batch per variant through a fall, tactical pause and checkpoint replacement', async () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const field = defenses(scene, new ShaderMaterial('yard', scene, {}))
    await field.ready
    const models = scene.meshes.filter((m): m is Mesh => m instanceof Mesh && m.name.startsWith('infantry-'))
    const counts = () => models.map(m => m.isEnabled() ? m.thinInstanceCount : 0)
    const run = createRun()
    const variants = ['line', 'runner', 'guard'] as const
    run.tick = 100
    run.groups = Array.from({ length: 12 }, (_, i): Group => ({
      id: i + 1, lane: i % 6, progress: .5, health: 1, maxHealth: 1,
      entered: 0, travelTicks: 200, lastHit: -50, lastShot: -50, facing: 0, variant: variants[i % 3],
    }))
    expect(field.update(run, 0)).toBe(true)
    expect(counts()).toEqual([12, 12, 12])
    expect(field.update(run, 0)).toBe(false)

    run.tick++
    run.fallen = run.groups.map(g => ({ ...g, health: 0, fellAt: run.tick }))
    run.groups = []
    expect(field.update(run, 1)).toBe(true)
    expect(counts()).toEqual([12, 12, 12])
    run.tick += rules.fallenTicks - 1
    expect(field.update(run, 1)).toBe(true)
    expect(counts()).toEqual([12, 12, 12])
    const replacement = createRun()
    replacement.tick = run.tick
    expect(field.update(replacement, 1)).toBe(true)
    expect(counts()).toEqual([0, 0, 0])
  } finally {
    scene.dispose()
    engine.dispose()
  }
})
