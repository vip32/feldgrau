/** @file Fit the current miniature to an elevated orthographic camera on the shared engine. */

import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { archivePaint } from './archiveMachines'
import { plinth } from './archivePlinth'
import { buildSubject, type Orbit, type Selection, type Subject } from './archiveSubject'
import { clamp } from './view'

const radians = Math.PI / 180
const initial: Orbit = { yaw: 34, elevation: 30, zoom: 1 }

/**
 * Own a dedicated scene on the yard engine. Show replaces its subject and refits the view.
 * Draw accepts elapsed milliseconds, zero for stills, and throws on terminal shader errors.
 * Disposal also cancels pending requests.
 */
export function archiveScene(scene: Scene, host: HTMLElement) {
  scene.clearColor = new Color4(0, 0, 0, 0)
  scene.skipPointerMovePicking = true
  const camera = new FreeCamera('archive', new Vector3(0, 40, -80), scene)
  camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA
  camera.minZ = .01
  camera.maxZ = 400
  const material = archivePaint(scene)
  const base = plinth().createMesh('archiveBase', scene, material)
  base.isPickable = false
  base.unfreezeWorldMatrix()
  const orbit = { ...initial }
  let generation = 0, seconds = 0, aspect = 1, ended = false, dirty = true
  let subject: Subject | null = null, selection: Selection | null = null
  let corners: Vector3[] = []
  let detail: Vector3 | null = null
  const centre = Vector3.Zero()
  const last = { ...initial }

  function resize() {
    if (ended) return
    aspect = Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight)
    if (scene.getEngine().getRenderingCanvas()) scene.getEngine().resize()
    dirty = true
  }

  // Include all transformed children, especially the second aircraft and outermost crew.
  function place(model: Subject, choice: Selection) {
    const { min, max } = model.root.getHierarchyBoundingVectors()
    centre.copyFrom(min).addInPlace(max).scaleInPlace(.5)
    corners = model.root.getChildMeshes().flatMap(mesh =>
      mesh.getBoundingInfo().boundingBox.vectorsWorld.map(point => point.subtract(centre)))
    const width = Math.hypot(max.x - min.x, max.z - min.z)
    const flying = choice.id === 'stuka' || choice.id === 'flight'
    // Both pairs place the near body first. Follow that body even after a half turn.
    detail = flying ? model.root.getChildMeshes(true)[0].getBoundingInfo().boundingBox.centerWorld.subtract(centre) : null
    const vehicle = ['reserve', 'car', 'truck', 'tank'].includes(choice.id)
    const radius = Math.max((flying ? .37 : vehicle ? .495 : .44) * width, .36 * (max.y - min.y))
    material.setFloat('finish', flying ? -3 : vehicle ? -2 : -1)
    base.position.set(centre.x, min.y - (flying ? .21 * radius : 0), centre.z)
    base.scaling.setAll(radius)
    Object.assign(orbit, initial)
    resize()
  }

  function frame() {
    orbit.elevation = clamp(orbit.elevation, 12, 75)
    orbit.zoom = clamp(orbit.zoom, 1, 3)
    const yaw = orbit.yaw * radians, tilt = orbit.elevation * radians
    const front = new Vector3(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), -Math.cos(yaw) * Math.cos(tilt))
    const right = new Vector3(Math.cos(yaw), 0, Math.sin(yaw))
    const up = Vector3.Cross(right, front)
    camera.position.copyFrom(centre).addInPlace(front.scale(150))
    camera.setTarget(centre)
    let w = 0, h = 0
    for (const point of corners) {
      w = Math.max(w, Math.abs(Vector3.Dot(point, right)))
      h = Math.max(h, Math.abs(Vector3.Dot(point, up)))
    }
    const half = Math.max(h, w / aspect) * 1.22 / orbit.zoom
    // Interpolate in screen space so the near aircraft moves steadily to the centre at 3×.
    const focus = detail ? 1.5 * (1 - 1 / orbit.zoom) : 0
    const pan = detail ? Vector3.Dot(detail, right) * focus : 0
    const shift = selection?.member != null ? h * .31 * (orbit.zoom - 1) :
      (detail ? Vector3.Dot(detail, up) * focus : 0) - .12 * half * (1 - focus)
    camera.orthoLeft = pan - half * aspect
    camera.orthoRight = pan + half * aspect
    camera.orthoBottom = shift - half
    camera.orthoTop = shift + half
    Object.assign(last, orbit)
  }

  return {
    orbit,
    resize,
    reset: () => Object.assign(orbit, initial),
    get ready() { return !dirty },
    async show(choice: Selection) {
      if (ended) return
      const request = ++generation
      await Promise.resolve()
      if (request !== generation) return
      subject?.dispose()
      subject = null
      selection = choice
      seconds = 0
      subject = buildSubject(scene, choice)
      subject.sample(0)
      place(subject, choice)
    },
    draw(ms: number) {
      if (ended || !subject) return
      const moved = last.yaw !== orbit.yaw || last.elevation !== orbit.elevation || last.zoom !== orbit.zoom
      const moving = selection?.id === 'stuka' || selection?.id === 'flight'
      if (!dirty && !moved && (!moving || !ms)) return
      if (dirty || moved) frame()
      seconds += ms / 1000
      subject.sample(seconds)
      scene.render()
      dirty = !scene.isReady()
      if (dirty) {
        // Babylon keeps reporting a failed effect as pending. Evict only the failed
        // archive shader so a retry recompiles it and leaves the yard cache intact.
        for (const mesh of scene.meshes) {
          for (const { effect } of mesh.subMeshes) {
            if (!effect?.getCompilationError() || !effect.allFallbacksProcessed()) continue
            const error = effect.getCompilationError()
            effect.dispose(true)
            throw new Error(error)
          }
        }
      }
    },
    dispose() {
      if (ended) return
      ended = true
      generation++
      subject?.dispose()
      scene.dispose()
    },
  }
}
