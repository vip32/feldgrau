/** @file Draws the mission's gunfire, impacts and air support as one depth-tested transparent batch. */

import { Buffer } from '@babylonjs/core/Buffers/buffer'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { Scene } from '@babylonjs/core/scene'
import type { Run } from '../simulation/run'
import { positions } from '../content/field'
import { battleFrames, quadLimit, stride } from './battleFrames'
import vertexSource from './battle.vert?raw'
import fragmentSource from './battle.frag?raw'

/**
 * Compile the battle material and allocate its mesh once. Call update before the scene
 * cache check with committed state, dusk from zero to one and reduced-motion preference.
 * It returns true when a new frame is needed, including when the last particle fades.
 */
export function battleEffects(scene: Scene) {
  const mesh = new Mesh('battleEffects', scene)
  const frame = battleFrames()
  const engine = scene.getEngine()
  const data = new Buffer(engine, frame.vertices, true, stride)
  mesh.onDisposeObservable.add(() => data.dispose())
  mesh.setVerticesBuffer(data.createVertexBuffer('position', 0, 3))
  mesh.setVerticesBuffer(data.createVertexBuffer('motion', 3, 4))
  mesh.setVerticesBuffer(data.createVertexBuffer('paint', 7, 4))
  mesh.setVerticesBuffer(data.createVertexBuffer('mask', 11, 3))
  const uvs = [], indices = []
  for (let i = 0; i < quadLimit; i++) {
    const j = i * 4
    indices.push(j, j+1, j+2, j+2, j+1, j+3)
    uvs.push(-1,-1, 1,-1, -1,1, 1,1)
  }
  mesh.setVerticesData('uv', uvs, false, 2)
  mesh.setIndices(indices)
  mesh.isPickable = false
  mesh.alwaysSelectAsActiveMesh = true
  mesh.freezeWorldMatrix()
  mesh.setEnabled(false)
  const material = new ShaderMaterial('battle', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'uv', 'motion', 'paint', 'mask'],
    uniforms: ['worldViewProjection', 'dusk'],
    needAlphaBlending: true,
  })
  material.backFaceCulling = false
  material.disableDepthWrite = true
  mesh.material = material

  let current: Run | null = null
  let tick = -1, eventCount = 0
  let raid: Run['raid'] = null
  let quiet = false, economy = false, blackout = false
  let condition = 0
  function update(run: Run, dusk: number, reduced: boolean, low: boolean) {
    material.setFloat('dusk', dusk)
    // AA changes, repairs and blackout orders can alter a paused frame without a new tick.
    let active = 0
    for (const post of run.posts) {
      const lamps = post.upgrade === 'aa' ? (post.mastered ? 2 : 1) : 0
      const state = post.lost ? 6 : lamps + (post.damaged ? 3 : 0)
      if (state) active |= state << (positions.findIndex(p => p.id === post.id) * 3)
    }
    if (current === run && tick === run.tick && eventCount === run.events.length &&
        raid === run.raid && reduced === quiet && economy === low && condition === active &&
        blackout === !!run.air?.blackout) return false
    current = run
    tick = run.tick
    eventCount = run.events.length
    raid = run.raid
    quiet = reduced
    economy = low
    blackout = !!run.air?.blackout
    condition = active
    const count = frame.draw(run, reduced, low)
    const wasVisible = mesh.isEnabled()
    if (count) {
      // Upload only live quads while retaining Babylon's full CPU copy for context recovery.
      const bytes = count * 4 * stride * frame.vertices.BYTES_PER_ELEMENT
      engine.updateDynamicVertexBuffer(data.getBuffer()!, frame.vertices, 0, bytes)
      mesh.subMeshes[0].indexCount = count * 6
    }
    mesh.setEnabled(count > 0)
    return wasVisible || count > 0
  }

  return { update, ready: material.forceCompilationAsync(mesh) }
}
