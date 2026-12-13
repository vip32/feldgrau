/** @file Fit the current miniature to an elevated orthographic camera on the shared engine. */

import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { getCachedPipeline } from '@babylonjs/core/Materials/effect.functions'
import { FloatingOriginCurrentScene } from '@babylonjs/core/Materials/floatingOriginMatrixOverrides'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { archiveRoles, fileFor } from '../content/archive'
import { archivePaint } from './archiveMachines'
import { plates } from './archivePlates'
import { plinth } from './archivePlinth'
import { buildSubject, type Orbit, type Selection, type Subject } from './archiveSubject'
import { clamp } from './view'

export { configurations, members } from './archivePeople'

const radians = Math.PI / 180
const initial: Orbit = { yaw: 34, elevation: 30, zoom: 1 }

/**
 * Own a dedicated scene on the yard engine. Show replaces its subject and refits the view.
 * Project accepts a film shot or null to restore the inspected subject, pose and clock.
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
  let desk: { selection: Selection, orbit: Orbit, seconds: number } | null = null
  let corners: Vector3[] = []
  let detail: Vector3 | null = null
  const centre = Vector3.Zero()
  const last = { ...initial }

  function reset() {
    // Face the reader in portraits and reveal the operator behind taller fittings.
    const yaw = selection?.member != null ? 68 :
      selection?.upgrade === 'range' || selection?.upgrade === 'aa' ? -30 : initial.yaw
    Object.assign(orbit, initial, { yaw })
  }

  function resize() {
    if (ended) return
    aspect = Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight)
    if (scene.getEngine().getRenderingCanvas()) scene.getEngine().resize()
    dirty = true
  }

  // Include all transformed children, especially the second aircraft and outermost crew.
  function place(model: Subject, choice: Selection) {
    const { min, max } = model.root.getHierarchyBoundingVectors(true, mesh => mesh.isVisible)
    centre.copyFrom(min).addInPlace(max).scaleInPlace(.5)
    corners = model.root.getChildMeshes(false, mesh => mesh.isVisible).flatMap(mesh =>
      mesh.getBoundingInfo().boundingBox.vectorsWorld.map(point => point.subtract(centre)))
    const width = Math.hypot(max.x - min.x, max.z - min.z)
    const category = archiveRoles[fileFor(choice.id)].category
    const flying = category === 'aircraft'
    // Keep the near aircraft or the first figure in view even after a half turn.
    const target = flying ? model.root.getChildMeshes(true)[0] : model.portrait
    detail = target?.getBoundingInfo().boundingBox.centerWorld.subtract(centre) ?? null
    if (detail && model.portrait) detail.y -= choice.member === null ? .2 : .1
    const vehicle = category === 'vehicles'
    const radius = Math.max((flying ? .37 : vehicle ? .495 : .44) * width, .36 * (max.y - min.y))
    material.setFloat('finish', flying ? -3 : vehicle ? -2 : -1)
    base.position.set(centre.x, min.y - (flying ? .21 * radius : 0), centre.z)
    base.scaling.setAll(radius)
    reset()
    resize()
  }

  function light(projecting: boolean) {
    base.setEnabled(!projecting)
    for (const paint of scene.materials) {
      if (paint instanceof ShaderMaterial && paint.name === 'archivePaint') paint.setFloat('archiveLight', Number(projecting))
    }
    dirty = true
  }

  function replace(choice: Selection) {
    subject?.dispose()
    subject = null
    selection = choice
    seconds = 0
    subject = buildSubject(scene, choice)
    subject.sample(0)
    place(subject, choice)
  }

  // Keep the inspection clock and orbit separate. A cut can change the crew
  // without allocating another mesh for every movement of the film camera.
  function project(take: { selection: Selection, orbit: Orbit } | null) {
    if (!selection || (!take && !desk)) return
    const first = !desk
    if (!desk) {
      desk = { selection, orbit: { ...orbit }, seconds }
      seconds = 0
    }
    const target = take ?? desk
    const next = target.selection
    const rebuild = selection.id !== next.id || selection.upgrade !== next.upgrade ||
      selection.mastered !== next.mastered || selection.member !== next.member
    if (rebuild) replace(next)
    if (first || rebuild || !take) light(!!take)
    if (!rebuild && (first || !take)) resize()
    Object.assign(orbit, target.orbit)
    if (!take) {
      seconds = desk.seconds
      desk = null
    }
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
    // Interpolate in screen space so the detail moves steadily to the centre at 3×.
    const focus = detail ? 1.5 * (1 - 1 / orbit.zoom) : 0
    const pan = detail ? Vector3.Dot(detail, right) * focus : 0
    const lift = selection?.member != null ? 0 : .12 * half * (1 - focus)
    const shift = (detail ? Vector3.Dot(detail, up) * focus : 0) - lift
    camera.orthoLeft = pan - half * aspect
    camera.orthoRight = pan + half * aspect
    camera.orthoBottom = shift - half
    camera.orthoTop = shift + half
    Object.assign(last, orbit)
  }

  return {
    orbit,
    resize,
    reset,
    project,
    get subject() { return subject },
    get selection() { return selection },
    get ready() { return !dirty },
    /** Capture three neutral drawings without moving the lens. Close each returned bitmap after use. */
    async plates() {
      if (!subject) throw new Error('No subject selected')
      try {
        return plates(subject)
      } finally {
        // The rasterizer samples synchronously before converting its pixels to bitmaps.
        subject.sample(seconds)
      }
    },
    async show(choice: Selection) {
      if (ended) return
      const request = ++generation
      await Promise.resolve()
      if (request !== generation) return
      replace(choice)
      if (desk) {
        desk = null
        light(false)
      }
    },
    draw(ms: number) {
      if (ended || !subject) return
      const moved = last.yaw !== orbit.yaw || last.elevation !== orbit.elevation || last.zoom !== orbit.zoom
      const moving = selection && archiveRoles[fileFor(selection.id)].category !== 'vehicles'
      if (!dirty && !moved && (!moving || !ms)) return
      if (dirty || moved) frame()
      seconds += ms / 1000
      subject.sample(seconds)
      // Babylon 9.39 holds the last scene in a module-level callback, even with floating
      // origin disabled. The bunker may stay open indefinitely without a yard redraw.
      const previous = FloatingOriginCurrentScene.getScene
      try {
        scene.render()
      } finally {
        FloatingOriginCurrentScene.getScene = previous
      }
      dirty = !scene.isReady()
      if (dirty) {
        // Babylon keeps reporting a failed effect as pending. Evict only the failed
        // archive shader so a retry recompiles it and leaves the yard cache intact.
        for (const mesh of scene.meshes) {
          for (const { effect } of mesh.subMeshes) {
            if (!effect?.getCompilationError() || !effect.allFallbacksProcessed()) continue
            const error = effect.getCompilationError()
            // Babylon 9.39 caches a WebGL pipeline before a synchronous link failure
            // can prevent the effect from owning it. Remove just this orphan on retry.
            if (!effect.getPipelineContext()) {
              const engine = scene.getEngine()
              const gl = engine.getRenderingCanvas()?.getContext('webgl2')
              const orphan = gl && getCachedPipeline(effect.key.replaceAll('\n', '|'), gl)
              if (orphan) engine._deletePipelineContext(orphan)
            }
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
      selection = subject = null
      scene.dispose()
    },
  }
}
