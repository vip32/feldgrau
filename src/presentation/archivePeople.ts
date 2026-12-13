/** @file Poses the archive's winter squads and crews on recentered station decks. */

import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Scene } from '@babylonjs/core/scene'
import type { ArchiveId } from '../content/archive'
import { grid } from '../content/field'
import { deckHeight } from '../content/post'
import { sites } from '../content/yard'
import { archiveFigure } from './archiveFigure'
import { archivePaint } from './archiveMachines'
import type { Selection, Subject } from './archiveSubject'
import { crew, crewOutfit, crewStations, foundation, gallery } from './defenses'
import { Batch } from './geometry'
import { outfits } from './infantry'
import { patterns } from './squadMotion'

function isPost(id: ArchiveId) {
  return id === 'roof' || id === 'outpost' || id === 'tower'
}

function isSquad(id: ArchiveId) {
  return id === 'line' || id === 'runner' || id === 'guard'
}

/** Return group selections in inspection order, starting with the base model for every file. */
export function configurations(id: ArchiveId): Selection[] {
  const base: Selection = { id, member: null, upgrade: null, mastered: false }
  const choices = [base]
  if (isPost(id)) {
    for (const upgrade of ['capacity', 'range', 'aa'] as const) {
      if (id === 'roof' && upgrade === 'aa') continue
      choices.push({ ...base, upgrade }, { ...base, upgrade, mastered: true })
    }
  }
  return choices
}

/** Count the full roster even in portrait mode. Machines have no selectable individuals. */
export function members({ id, upgrade, mastered }: Selection) {
  if (isSquad(id)) return patterns[id].length
  return isPost(id) ? crewStations(upgrade, mastered).length : 0
}

// Truncated scenery under the deck keeps the supporting timbers grounded
// without framing an entire building. Both sections end at the same height.
function roofSection() {
  const b = new Batch()
  const pitch = Math.atan(.456)
  for (const sign of [-1, 1]) {
    b.box(0, -.877, .69 * sign, 3.38, .156, 1.52, 0x56493f, 0, 0, sign * pitch)
    b.box(0, -.783, .723 * sign, 3.35, .066, 1.52, 0xb9c6d0, 0, 0, sign * pitch)
    b.box(0, -1.148, 1.408 * sign, 3.44, .122, .089, 0x413839)
    for (const x of [-1.46, -.65, .12, .86, 1.51]) {
      b.box(x, -.752, .738 * sign, .04, .041, 1.49, 0x747676, 0, 0, sign * pitch)
    }
  }
  b.box(0, -.439, 0, 3.41, .081, .14, 0x7d7770)
  return b
}

function towerRim() {
  const b = new Batch()
  b.cylinder(0, -1.032, 0, 2.34, .352, 0x927c69, 'y', 24)
  for (const y of [-1.16, -.934]) b.cylinder(0, y, 0, 2.371, .047, 0x544137, 'y', 24)
  b.cylinder(0, -.634, 0, 2.45, .482, 0xbac7d2, 'y', 24, 1.551)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6, x = Math.cos(a), z = Math.sin(a)
    b.beam([2.45*x, -.856, 2.45*z], [1.546*x, -.38, 1.546*z], .041, 0x867b70)
  }
  return b
}

// A head-local puff drifts forward and rises. Face it towards the lens in view
// space so a small soft-edged cloud survives an orbit without a particle system.
function breath(scene: Scene, head: TransformNode, index: number) {
  const paint = new ShaderMaterial('archiveBreath', scene, {
    vertexSource: `
      precision highp float;
      attribute vec3 position;
      uniform mat4 worldView, projection;
      uniform float age;
      varying vec2 offset;
      void main() {
        offset = position.xy;
        vec4 centre = worldView[3];
        centre.xy += offset * vec2(.15, .12) * (.36 + age);
        gl_Position = projection * centre;
      }`,
    fragmentSource: `
      precision highp float;
      varying vec2 offset;
      uniform float age;
      void main() {
        float haze = 1. - smoothstep(.0, 1., length(offset));
        gl_FragColor = vec4(.88, .92, 1., .32 * haze * sin(age * 3.14159));
      }`,
  }, { attributes: ['position'], uniforms: ['worldView', 'projection', 'age'], needAlphaBlending: true })
  paint.backFaceCulling = false
  const quad = new Batch()
  quad.face([[-1,-1,0], [1,-1,0], [1,1,0], [-1,1,0]], [0,0,1], 0xffffff)
  const plume = quad.createMesh('breath', scene, paint)
  plume.unfreezeWorldMatrix()
  plume.parent = head
  plume.isPickable = plume.isVisible = false
  plume.onDisposeObservable.add(() => paint.dispose())
  return (seconds: number) => {
    const age = (seconds + index * 1.09) % (3.4 + index * .12) - .8
    plume.isVisible = seconds > 0 && age > 0 && age < 1
    if (!plume.isVisible) return
    plume.position.set(.32 + .3 * age, 1.545 + .16 * age * age, .06 * age)
    paint.setFloat('age', age)
  }
}

/**
 * Stage just the chosen roster or its relaxed individual in local metres.
 * A stale member index falls back to the full group. Reject machine files.
 * The caller owns the returned subject and should dispose it before switching.
 */
export function people(scene: Scene, selection: Selection): Subject {
  const { id, upgrade, mastered, member } = selection
  if (!isPost(id) && !isSquad(id)) throw new Error('Expected an archive personnel file')
  const solo = member !== null && Number.isInteger(member) && member >= 0 && member < members(selection)
  const root = new TransformNode(id, scene)
  const material = archivePaint(scene)
  let portrait: Subject['portrait']
  const movements: ((seconds: number) => void)[] = []

  function attach(batch: Batch, name: string, parent = root) {
    const mesh = batch.createMesh(name, scene, material)
    mesh.unfreezeWorldMatrix()
    mesh.isPickable = false
    mesh.parent = parent
    return mesh
  }

  function pose(index: number, x: number, z: number, second = false) {
    if (solo && index !== member) return
    const squad = isSquad(id)
    const outfit = squad ? outfits[id] : crewOutfit(second)
    const soldier = new TransformNode('figure-' + index, scene)
    soldier.parent = root
    if (!solo) {
      soldier.position.set(x, 0, z)
      soldier.rotation.y = squad ? z * .15 : index === 2 ? -.38 : 0
    }
    const size = squad ? outfits[id].size : 1
    soldier.scaling.set(size, size * [.98, 1.02, 1.04, .99, .96][index], size)
    const parts = archiveFigure(outfit.cloth, outfit.trim, outfit.cap, squad ? id : 'crew', index, solo)
    attach(parts.body, 'body', soldier)
    const head = attach(parts.head, 'head', soldier)
    portrait ??= head
    const left = attach(parts.leftArm, 'leftArm', soldier)
    const right = attach(parts.rightArm, 'rightArm', soldier)
    head.setPivotPoint(new Vector3(.125, 1.495, 0))
    left.setPivotPoint(new Vector3(.048, 1.35, .253))
    right.setPivotPoint(new Vector3(.048, 1.35, -.253))
    if (!solo) movements.push(breath(scene, head, index))

    // One brief glance and a hand settling against the cloth. Use absolute
    // local time so the same sample always reproduces the still for a plate.
    const side = index % 2 ? -1 : 1
    const glance = solo ? .12 : .08
    movements.push(seconds => {
      const elapsed = seconds % (6.4 + index * .29) - (solo ? .72 : .72 + 1.13 * index)
      const ease = elapsed > 0 && elapsed < 1.76 ? Math.sin(Math.PI * elapsed / 1.76) ** 2 : 0
      head.rotation.y = side * (.043 + glance * ease)
      head.rotation.z = (solo ? .112 : .056) - .063 * ease
      left.rotation.z = ease * (side > 0 ? .032 : -.008)
      right.rotation.z = ease * (side < 0 ? .032 : -.008)
    })
  }

  if (isSquad(id)) {
    patterns[id].forEach(([x, z], index) => pose(index, x, z))
  } else {
    if (!solo) {
      // Only a roof fragment belongs on the desk. Shift the whole foundation
      // down by its deck height to share the local origin with the operators.
      const site = id === 'outpost' ? grid[0] : sites.find(s => s.id === (id === 'tower' ? 'tower' : 'store'))!
      const platform = attach(foundation(site), 'foundation')
      platform.position.set(-site.x, -deckHeight(site), -site.z)
      if (id === 'roof') attach(roofSection(), 'roof')
      if (id === 'tower') {
        attach(towerRim(), 'towerRim')
        attach(gallery(), 'gallery')
      }
      attach(crew(upgrade, mastered, false), 'post')
    }
    crewStations(upgrade, mastered).forEach(({ x, z, second }, index) => pose(index, x, z, second))
  }

  return {
    root,
    portrait,
    sample(seconds: number) {
      for (const move of movements) move(seconds)
    },
    dispose() {
      root.dispose()
      material.dispose()
    },
  }
}
