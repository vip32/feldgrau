/** @file Check shared geometry, elevated framing and the lifetime of a single archive scene. */

import { expect, test } from 'vitest'
import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { FloatingOriginCurrentScene } from '@babylonjs/core/Materials/floatingOriginMatrixOverrides'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { archiveScene } from '../../src/presentation/archiveScene'
import { machines } from '../../src/presentation/archiveMachines'
import { plinth } from '../../src/presentation/archivePlinth'

const subjects = ['truck', 'car', 'tank', 'reserve', 'stuka', 'flight'] as const

test('a visit releases the last rendered scene even if the bunker keeps the yard asleep', async () => {
  const engine = new NullEngine()
  const previous = FloatingOriginCurrentScene.getScene
  const view = archiveScene(new Scene(engine), { clientWidth: 320, clientHeight: 180 } as HTMLElement)
  try {
    await view.show({ id: 'line', member: null, upgrade: null, mastered: false })
    view.draw(0)
    view.dispose()
    expect(FloatingOriginCurrentScene.getScene).toBe(previous)
  } finally {
    FloatingOriginCurrentScene.getScene = previous
    engine.dispose()
  }
})

test.each([320, 960])('fit whole machines above the horizon at %ipx width', async width => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const host = { clientWidth: width, clientHeight: 480 } as HTMLElement
    const view = archiveScene(scene, host)
    for (const id of subjects) {
      await view.show({ id, member: null, upgrade: null, mastered: false })
      expect(view.orbit).toMatchObject({ elevation: 30, zoom: 1 })
      view.draw(0)
      const camera = scene.activeCamera!
      expect(camera.position.y).toBeGreaterThan(0)
      expect(camera.orthoRight! - camera.orthoLeft!).toBeCloseTo((camera.orthoTop! - camera.orthoBottom!) * width / 480)
      expect(scene.transformNodes).toHaveLength(1)
      // Project every box, including the second plane's wing tips, at the reset pose.
      for (const mesh of scene.transformNodes[0].getChildMeshes()) {
        for (const vertex of mesh.getBoundingInfo().boundingBox.vectorsWorld) {
          const pixel = Vector3.Project(vertex, Matrix.Identity(), scene.getTransformMatrix(), camera.viewport)
          expect(pixel.x).toBeGreaterThan(0)
          expect(pixel.x).toBeLessThan(1)
          expect(pixel.y).toBeGreaterThan(0)
          expect(pixel.y).toBeLessThan(1)
        }
      }
      view.orbit.elevation = -90
      view.orbit.zoom = 17
      view.draw(32)
      expect(view.orbit).toMatchObject({ elevation: 12, zoom: 3 })
      view.orbit.elevation = 98
      view.orbit.zoom = .1
      view.draw(48)
      expect(view.orbit).toMatchObject({ elevation: 75, zoom: 1 })
    }
    view.dispose()
    expect(engine.scenes).toHaveLength(0)
    expect(engine.isDisposed).toBe(false)
  } finally { engine.dispose() }
})

test('an immediate close invalidates the first requested subject', async () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  const host = { clientWidth: 240, clientHeight: 300 } as HTMLElement
  const view = archiveScene(scene, host)
  const pending = view.show({ id: 'stuka', member: null, upgrade: null, mastered: false })
  view.dispose()
  await pending
  expect(engine.scenes).toHaveLength(0)
  expect(engine.isDisposed).toBe(false)
  engine.dispose()
})

test.each(subjects)('build, sample and release %s', id => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const model = machines(scene, id)
    expect(model.root.getChildMeshes().length).toBeGreaterThanOrEqual(id === 'flight' || id === 'stuka' ? 4 : 1)
    model.sample(1)
    for (const mesh of model.root.getChildMeshes()) {
      expect(mesh.isWorldMatrixFrozen).toBe(false)
      expect(mesh.isPickable).toBe(false)
      expect(mesh.getVerticesData('paint')?.length).toBe(mesh.getTotalVertices() * 4)
    }
    const bounds = model.root.getHierarchyBoundingVectors()
    expect(bounds.max.y).toBeGreaterThan(bounds.min.y)
    expect(bounds.max.z).toBeGreaterThan(bounds.min.z)
    model.dispose()
    expect(scene.meshes).toHaveLength(0)
    expect(scene.transformNodes).toHaveLength(0)
    expect(scene.materials.filter(m => m.name.startsWith('archive'))).toHaveLength(0)
  } finally { engine.dispose() }
})

test('the display surface is flat at the model origin, with a tiered brass lip', () => {
  const base = plinth()
  const y = base.positions.filter((_, i) => i % 3 === 1)
  expect(Math.max(...y)).toBeCloseTo(0, 2)
  expect(Math.min(...y)).toBeGreaterThan(-.2)
  expect(new Set(y).size).toBeGreaterThan(10)
  expect(base.indices.length).toBeLessThan(26000)
  expect(Math.max(...base.positions)).toBeCloseTo(1, 1)
})

test.each(['stuka', 'flight'] as const)('zoom centres the front aircraft of %s throughout a turn', async id => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const view = archiveScene(scene, { clientWidth: 300, clientHeight: 140 } as HTMLElement)
    await view.show({ id, member: null, upgrade: null, mastered: false })
    const plane = scene.transformNodes[0].getChildMeshes(true).find(mesh => mesh.position.z < 0)!
    view.orbit.zoom = 3
    for (const yaw of [view.orbit.yaw, -45, 130, 180]) {
      view.orbit.yaw = yaw
      view.draw(16)
      const centre = plane.getBoundingInfo().boundingBox.centerWorld
      const pixel = Vector3.Project(centre, Matrix.Identity(), scene.getTransformMatrix(), scene.activeCamera!.viewport)
      expect(pixel.x).toBeCloseTo(.5)
      expect(pixel.y).toBeCloseTo(.5)
    }
    view.dispose()
  } finally { engine.dispose() }
})
