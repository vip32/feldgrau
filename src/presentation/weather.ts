/** @file Builds one depth-tested batch of falling snow, blowing powder, steam and lamp haze. */

import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Vector2 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { randomSequence, type XYZ } from './geometry'
import { lamps } from './buildings'
import { brazier } from './district'
import vertexSource from './weather.vert?raw'
import fragmentSource from './weather.frag?raw'

/**
 * Create the transparent scenery mesh. Each quad stores a world-space source,
 * a phase and two seeded variations. Only the uniforms change during playback.
 * The material expects elapsed seconds, pixels per metre and two values in [0, 1]
 * for dusk and lamp power.
 */
export function weather(scene: Scene, viewport: Vector2) {
  const mesh = new Mesh('weather', scene)
  const data = new VertexData()
  const positions: number[] = [], uvs: number[] = [], seeds: number[] = [], indices: number[] = []
  const random = randomSequence(904)
  const emit = (kind: number, at: XYZ, phase: number) => {
    const start = positions.length / 3
    const a = random(), b = random()
    for (let i = 0; i < 4; i++) {
      positions.push(...at)
      uvs.push(i % 2 ? 1 : -1, i < 2 ? -1 : 1)
      seeds.push(kind, phase, a, b)
    }
    indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3)
  }

  // Draw the wisps above the cylinders and the denser stack exhaust first.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 14; i++) emit(1, [-3.65, .67, side * 1.38], i / 14)
  }
  for (let i = 0; i < 42; i++) emit(2, [-4.11, 4.59, 0], i / 42)
  for (const light of lamps) emit(3, light, 0)
  // For fixed halos the phase records the fraction that stays lit in daylight.
  emit(3, brazier, .3)
  for (let i = 0; i < 20; i++) emit(4, [-5.4, 2.47, 0], i / 20)
  const fixedCount = indices.length
  // Thin sheets of loose powder move just above the ground under the flakes.
  for (let i = 0; i < 160; i++) {
    emit(5, [(random() - .5) * 112 - 7, 0, (random() - .5) * 112 + 3], random())
  }
  for (let i = 0; i < 5400; i++) {
    emit(0, [(random() - .5) * 142, 0, (random() - .5) * 142], random())
  }
  data.positions = positions
  data.uvs = uvs
  data.indices = indices
  data.applyToMesh(mesh)
  mesh.setVerticesData('seed', seeds, false, 4)
  mesh.isPickable = false
  mesh.alwaysSelectAsActiveMesh = true
  mesh.freezeWorldMatrix()
  const material = new ShaderMaterial('weather', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'uv', 'seed'],
    uniforms: ['worldViewProjection', 'viewport', 'pixels', 'seconds', 'trainOffset', 'trainSpeed', 'dusk', 'lampPower', 'blackout'],
    needAlphaBlending: true,
  })
  material.backFaceCulling = false
  material.disableDepthWrite = true
  material.setVector2('viewport', viewport)
  mesh.material = material
  // Keep the fixed lights and steam, then draw a prefix of each snow layer.
  const all = indices
  function setDensity(fraction: number) {
    const flakes = fixedCount + 160 * 6
    mesh.setIndices(all.slice(0, fixedCount + Math.round(160 * fraction) * 6)
      .concat(all.slice(flakes, flakes + Math.round(5400 * fraction) * 6)))
  }
  return { material, mesh, setDensity }
}
