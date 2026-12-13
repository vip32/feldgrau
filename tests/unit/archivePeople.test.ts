/** @file Check station archive rosters, miniature identity, motion and resource ownership. */

import { NullEngine } from '@babylonjs/core/Engines/nullEngine'
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Scene } from '@babylonjs/core/scene'
import { expect, test } from 'vitest'
import { configurations, members, people } from '../../src/presentation/archivePeople'
import { archiveScene } from '../../src/presentation/archiveScene'
import { crewStations } from '../../src/presentation/defenses'
import { patterns } from '../../src/presentation/squadMotion'

test('compatible crews and squads retain their actual sizes', () => {
  expect(configurations('roof').map(members)).toEqual([1, 2, 3, 1, 1])
  for (const id of ['outpost', 'tower'] as const) {
    const choices = configurations(id)
    expect(choices.map(members)).toEqual([1, 2, 3, 1, 1, 2, 2])
    expect(choices.map(s => [s.upgrade, s.mastered])).toEqual([
      [null, false], ['capacity', false], ['capacity', true], ['range', false],
      ['range', true], ['aa', false], ['aa', true],
    ])
  }
  for (const id of ['line', 'runner', 'guard'] as const) {
    expect(configurations(id).map(members)).toEqual([5])
  }
  expect(configurations('tank').map(members)).toEqual([0])
})

test.each(['roof', 'tower', 'outpost', 'line', 'runner', 'guard'] as const)(
  '%s portraits retain each group member’s face, clothing and proportions', id => {
    const engine = new NullEngine()
    const scene = new Scene(engine)
    try {
      for (const selection of configurations(id)) {
        const group = people(scene, selection)
        group.sample(0)
        const bodies = group.root.getChildTransformNodes(true).filter(node => node.name.startsWith('figure-'))
        expect(bodies).toHaveLength(members(selection))
        const offsets = bodies.map(m => [m.position.x, m.position.z])
        if (id === 'line' || id === 'runner' || id === 'guard') {
          expect(offsets).toEqual(patterns[id])
        } else {
          const stations = crewStations(selection.upgrade, selection.mastered)
          expect(offsets).toEqual(stations.map(operator => [operator.x, operator.z]))
          const context = group.root.getChildMeshes().map(mesh => mesh.name)
          expect(context).toContain('foundation')
          expect(context.includes('gallery')).toBe(id === 'tower')
          expect(context.includes('roof')).toBe(id === 'roof')
        }
        const { min, max } = group.root.getHierarchyBoundingVectors()
        expect(Math.max(-min.x, max.x, -min.z, max.z)).toBeLessThan(3)
        for (let member = 0; member < bodies.length; member++) {
          const portrait = people(scene, { ...selection, member })
          portrait.sample(0)
          expect(portrait.root.getChildMeshes()).toHaveLength(4)
          const solo = portrait.root.getChildTransformNodes(true)[0]
          expect(solo.name).toBe('figure-' + member)
          expect(solo.position.asArray()).toEqual([0, 0, 0])
          const original = bodies[member]
          expect(solo.scaling.asArray()).toEqual(original.scaling.asArray())
          for (const mesh of solo.getChildMeshes()) {
            const other = original.getChildMeshes().find(m => m.name === mesh.name)!
            const paint = mesh.getVerticesData('paint')!, uniform = other.getVerticesData('paint')!
            expect(paint.length).toBe(uniform.length)
            expect(paint.every((v, i) => v === uniform[i])).toBe(true)
          }
          portrait.dispose()
        }
        group.dispose()
        expect(scene.meshes).toHaveLength(0)
        expect(scene.transformNodes).toHaveLength(0)
        expect(scene.materials.filter(m => m.name.startsWith('archive'))).toHaveLength(0)
      }
    } finally { engine.dispose() }
  })

test('staggered gestures return exactly to the neutral pose for manual plates', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const group = people(scene, configurations('line')[0])
    const pose = (time: number) => {
      group.sample(time)
      return group.root.getChildMeshes().filter(mesh => mesh.name === 'head').map(mesh => mesh.rotation.y)
    }
    const still = pose(0)
    expect(still).toHaveLength(5)
    const changes = pose(1.5).map((value, i) => value - still[i])
    expect(changes.some(delta => delta !== 0)).toBe(true)
    expect(changes.some(delta => delta === 0)).toBe(true)
    expect(pose(0)).toEqual(still)
    group.dispose()
  } finally { engine.dispose() }
})

test('an absent third operator returns the viewer to a staffed group', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const group = people(scene, { ...configurations('tower')[0], member: 2 })
    expect(group.root.getChildMeshes().filter(mesh => mesh.name === 'body')).toHaveLength(1)
    expect(group.root.getChildMeshes().some(mesh => mesh.name === 'gallery')).toBe(true)
    group.dispose()
  } finally { engine.dispose() }
})

test('cold breath rises outdoors and stays off portraits and printed plates', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const base = configurations('runner')[0]
    const group = people(scene, base)
    const breath = () => scene.meshes.filter(mesh => mesh.name === 'breath' && mesh.isVisible)
    group.sample(0)
    expect(breath()).toHaveLength(0)
    group.sample(1.2)
    const plume = breath()[0]
    expect(plume).toBeDefined()
    const start = plume.position.y
    group.sample(1.3)
    expect(plume.position.y).toBeGreaterThan(start)
    group.sample(0)
    expect(breath()).toHaveLength(0)
    group.dispose()
    const portrait = people(scene, { ...base, member: 0 })
    portrait.sample(1.2)
    expect(breath()).toHaveLength(0)
    portrait.dispose()
  } finally { engine.dispose() }
})

test('the scene advances gestures on a stationary orbit and freezes them when motion is reduced', async () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const view = archiveScene(scene, { clientWidth: 720, clientHeight: 420 } as HTMLElement)
    const choice = configurations('runner')[0]
    await view.show(choice)
    view.draw(0)
    const head = scene.getMeshByName('head')!
    const initial = head.rotation.y
    view.draw(1500)
    expect(head.rotation.y).not.toBe(initial)
    const paused = head.rotation.y
    view.orbit.yaw += 15
    view.draw(0)
    expect(head.rotation.y).toBe(paused)
    view.dispose()
  } finally { engine.dispose() }
})

test.each(['roof', 'tower', 'outpost', 'line', 'runner', 'guard'] as const)(
  '%s reset fits every group and individual in an elevated view', async id => {
    const engine = new NullEngine()
    const scene = new Scene(engine)
    try {
      const host = { clientWidth: 720, clientHeight: 420 }
      const view = archiveScene(scene, host as HTMLElement)
      for (const choice of configurations(id)) {
        const roster = Array.from({ length: members(choice) }, (_, index) => index)
        for (const member of [null, ...roster]) {
          const selection = { ...choice, member }
          await view.show(selection)
          expect(view.selection).toEqual(selection)
          const startingPose = { ...view.orbit }
          Object.assign(view.orbit, { yaw: 150, zoom: 3, elevation: 12 })
          view.draw(0)
          view.reset()
          expect(view.orbit).toEqual(startingPose)
          for (host.clientWidth of [260, 720]) {
            view.resize()
            view.draw(0)
            const camera = scene.activeCamera!
            expect(camera.position.y).toBeGreaterThan(0)
            for (const mesh of view.subject!.root.getChildMeshes()) {
              if (!mesh.isVisible) continue
              const inside = mesh.getBoundingInfo().boundingBox.vectorsWorld.every(point => {
                const { x, y } = Vector3.Project(point, Matrix.Identity(), scene.getTransformMatrix(), camera.viewport)
                return x > 0 && x < 1 && y > 0 && y < 1
              })
              expect(inside, mesh.name).toBe(true)
            }
          }
        }
      }
      view.dispose()
      expect(engine.scenes).toHaveLength(0)
    } finally { engine.dispose() }
  })

test('maximum zoom keeps a face within the frame on a full turn', async () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const view = archiveScene(scene, { clientWidth: 360, clientHeight: 300 } as HTMLElement)
    for (const id of ['roof', 'tower', 'outpost', 'line', 'runner', 'guard'] as const) {
      const choice = configurations(id)[2] ?? configurations(id)[0]
      for (const member of [null, 0]) {
        await view.show({ ...choice, member })
        view.orbit.zoom = 3
        for (const yaw of [view.orbit.yaw, -45, 130, 180]) {
          view.orbit.yaw = yaw
          view.draw(0)
          const head = scene.getMeshByName('head')!.getBoundingInfo().boundingBox.centerWorld
          const { x, y } = Vector3.Project(head, Matrix.Identity(), scene.getTransformMatrix(), scene.activeCamera!.viewport)
          expect(x, id).toBeGreaterThan(.2)
          expect(x, id).toBeLessThan(.8)
          expect(y, id).toBeGreaterThan(.2)
          expect(y, id).toBeLessThan(.8)
        }
      }
    }
    view.dispose()
  } finally { engine.dispose() }
})

test('the relief member holds both mittens clear of the snow-covered wall', () => {
  const engine = new NullEngine()
  const scene = new Scene(engine)
  try {
    const group = people(scene, configurations('tower')[2])
    group.sample(0)
    group.root.getHierarchyBoundingVectors()
    const operator = scene.getTransformNodeByName('figure-2')!
    const arms = operator.getChildMeshes().filter(mesh => mesh.name.endsWith('Arm'))
    expect(arms).toHaveLength(2)
    for (const arm of arms) {
      expect(arm.getBoundingInfo().boundingBox.minimumWorld.y).toBeGreaterThan(.97)
    }
    group.dispose()
  } finally { engine.dispose() }
})
