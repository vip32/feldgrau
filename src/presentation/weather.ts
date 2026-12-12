/** @file Builds one depth-tested batch of falling snow, blowing powder, steam and lamp haze. */

import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Vector2 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { routes } from '../content/field'
import { randomSequence, type XYZ } from './geometry'
import { lamps } from './buildings'
import { brazier } from './district'
import { semaphore } from './railway'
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
  for (const [i, light] of lamps.entries()) emit(3, light, i + 1)
  // The brazier keeps some heat in daylight regardless of the lamp circuits.
  emit(3, brazier, .3)
  for (let i = 0; i < 20; i++) emit(4, [-5.4, 2.47, 0], i / 20)
  for (let i = 0; i < 18; i++) {
    emit(6, [-15.3, 5.2, 7.3], i / 18)
    emit(6, [7.6, 4.9, 7.3], i / 18)
    emit(7, [-11.5, 2.5, 2.82], i / 18)
    emit(7, [8.14, 2.5, 2.87], i / 18)
    emit(8, [1.34, 4.06, 0], i / 18)
    emit(9, [-2.9, 1.16, 2.41], i / 18)
  }
  emit(10, semaphore, 0)
  emit(10, [semaphore[0], semaphore[1] - .72, semaphore[2]], 1)
  for (const x of [-15, -.5, 11]) emit(11, [x, 1.71, 2.41], 0)
  // Keep the banks at the six road mouths even on Low. They use the existing
  // wind and depth pass, so a gust can pass in front of an approaching column.
  for (const [lane, [start]] of routes.entries()) {
    for (let i = 0; i < 4; i++) {
      emit(5, [start.x - 6 - i, 0, start.z + 1.8 + (i % 2) * 1.7], (lane * .13 + i * .25) % 1)
    }
  }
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
    defines: ['#define LAMP_COUNT ' + lamps.length],
    uniforms: ['worldViewProjection', 'viewport', 'pixels', 'seconds', 'trainOffset', 'trainSpeed', 'dusk',
      'lampPower', 'blackout', 'winter', 'station', 'lamps', 'breeze', 'staff'],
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
