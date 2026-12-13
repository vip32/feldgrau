/** @file Restages the station's vehicle and formation builders under the archive key light. */

import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Mesh } from '@babylonjs/core/Meshes/mesh'
import type { Scene } from '@babylonjs/core/scene'
import { aircraft } from './aircraft'
import { airframe, flightRotor } from './airRaid'
import { vehicleModels } from './vehicleModels'
import vertexSource from './archive.vert?raw'
import fragmentSource from './archive.frag?raw'

/** Make a disposable material for one subject. The film can cool the light with the archiveLight uniform. */
export function archivePaint(scene: Scene, vehicle = false) {
  const material = new ShaderMaterial('archivePaint', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'normal', 'paint'],
    uniforms: ['worldViewProjection', 'world', 'view', 'finish', 'archiveLight'],
  })
  return material.setFloat('finish', vehicle ? 0 : 1).setFloat('archiveLight', 0)
}

/** Rebuild a stationary vehicle or both original aircraft in formation. All noses face local +X. */
export function machines(scene: Scene, id: keyof typeof vehicleModels | 'stuka' | 'flight') {
  const root = new TransformNode(id, scene)
  const ground = id !== 'flight' && id !== 'stuka'
  const material = archivePaint(scene, ground)
  const blades: Mesh[] = []
  function attach(mesh: Mesh, parent = root) {
    mesh.unfreezeWorldMatrix()
    mesh.isPickable = false
    mesh.parent = parent
    return mesh
  }

  if (ground) {
    attach(vehicleModels[id].build().createMesh(id, scene, material))
  } else {
    for (const sign of [-1, 1]) {
      if (id === 'stuka') {
        const { body, propeller } = aircraft(scene, material)
        attach(body)
        body.rotation.y = Math.PI
        body.position.set(sign * 4.7, sign * .85, sign * 6.4)
        blades.push(propeller)
      } else {
        const body = attach(airframe(sign === 1).createMesh('airframe', scene, material))
        body.position.set(sign * 4.4, sign * .82, sign * 5.3)
        for (const side of [-1, 1]) {
          const rotor = attach(flightRotor().createMesh('rotor', scene, material), body)
          rotor.position.set(2.23, .08, 2.21 * side)
          blades.push(rotor)
        }
      }
    }
  }
  return {
    root,
    sample(seconds: number) {
      blades.forEach((blade, index) => { blade.rotation.x = index * .91 + seconds * 2.2 })
    },
    dispose() {
      root.dispose()
      material.dispose()
    },
  }
}
