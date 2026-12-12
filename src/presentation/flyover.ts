/** @file Draws the two moving aircraft and passes their shadow positions to the yard shader. */

import type { Scene } from '@babylonjs/core/scene'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Vector2, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { aircraft } from './aircraft'
import type { Plane } from './flight'
import vertexSource from './airframe.vert?raw'
import fragmentSource from './airframe.frag?raw'

/**
 * Create the two unpickable models once. Supply the camera direction by reference.
 * The returned update function hides both models and their shadows for an empty pass.
 */
export function flyover(scene: Scene, yard: ShaderMaterial, toEye: Vector3) {
  const material = new ShaderMaterial('airframes', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'normal', 'paint'],
    uniforms: ['worldViewProjection', 'world', 'dusk', 'toEye'],
  })
  material.setVector3('toEye', toEye)
  const models = [aircraft(scene, material), aircraft(scene, material)]
  const axis = new Vector2()
  yard.setVector2('flightAxis', axis)
  const positions = [new Vector3(), new Vector3()]
  yard.setVector3('lead', positions[0]).setVector3('wing', positions[1])
  function update(planes: Plane[], dusk: number) {
    material.setFloat('dusk', dusk)
    const first = planes[0]
    axis.set(first ? Math.cos(first.yaw) : 0, first ? -Math.sin(first.yaw) : 0)
    models.forEach(({ body, propeller }, index) => {
      const pose = planes[index]
      body.setEnabled(!!pose)
      if (!pose) return
      body.position.set(pose.x, pose.y, pose.z)
      body.rotation.set(pose.bank, pose.yaw, 0)
      propeller.rotation.x = pose.spin
      positions[index].copyFrom(body.position)
    })
  }
  return { update, material, ready: material.forceCompilationAsync(models[0].body) }
}
