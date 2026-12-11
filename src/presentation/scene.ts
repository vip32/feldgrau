/** @file Builds the Babylon.js yard and connects its camera, renderer and building selection. */

import { Engine } from '@babylonjs/core/Engines/engine'
import { Scene } from '@babylonjs/core/scene'
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera'
import { Vector2, Vector3 } from '@babylonjs/core/Maths/math.vector'
import { Color4 } from '@babylonjs/core/Maths/math.color'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture'
import { Texture } from '@babylonjs/core/Materials/Textures/texture'
import '@babylonjs/core/Culling/ray'
import { extent, sites } from '../content/yard'
import { bearing, pitch, quarter, scale, type Size, type View } from './view'
import { Batch, surface } from './geometry'
import { lamps, warehouse, waterTower } from './buildings'
import { railway } from './railway'
import { district } from './district'
import { bakeShadows, resolution } from './shadows'
import { snowTexture } from './snow'
import vertexSource from './yard.vert?raw'
import fragmentSource from './yard.frag?raw'

/**
 * Initialize the static yard on a WebGL 2 canvas and wait for its shader and scene.
 * Call `resize` before the first `render` and whenever the canvas dimensions change.
 *
 * @returns Controls for drawing on demand, picking a site and handling context restoration.
 * @throws If WebGL 2 is unavailable or the scene fails to initialize.
 */
export async function makeYard(canvas: HTMLCanvasElement) {
  const engine = new Engine(canvas, true, { stencil: false, disableWebGL2Support: false }, false)
  if (engine.webGLVersion < 2) throw new Error('WebGL 2 unavailable')
  const scene = new Scene(engine)
  scene.clearColor = new Color4(.37, .42, .49, 1)
  scene.skipPointerMovePicking = true
  const camera = new FreeCamera('survey', new Vector3(0, 60, -80), scene)
  camera.mode = FreeCamera.ORTHOGRAPHIC_CAMERA
  camera.minZ = .5
  camera.maxZ = 380
  const station = new Batch()
  const streets = new Batch()
  const terrain = new Batch()
  // Extend the ground past the textured yard, into fog on wide screens.
  terrain.box(0, -.05, 0, extent * 3, .1, extent * 3, 0xffffff, surface.ground)
  railway(station)
  district(streets)
  const buildings = sites.map(site => {
    const b = new Batch()
    if (site.id === 'tower') waterTower(b, site)
    else warehouse(b, site)
    return b
  })
  const shadows = RawTexture.CreateRGBATexture(bakeShadows([station, streets, ...buildings]),
    resolution, resolution, scene, false, false, Texture.BILINEAR_SAMPLINGMODE)
  const snow = snowTexture(scene)
  const viewport = new Vector2()
  const toEye = new Vector3()
  const fixed = new ShaderMaterial('scenery', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'normal', 'paint'],
    defines: ['#define LAMP_COUNT ' + lamps.length],
    uniforms: ['worldViewProjection', 'span', 'viewport', 'lamps', 'toEye'],
    samplers: ['snow', 'shadows'],
  })
  fixed.setTexture('snow', snow).setTexture('shadows', shadows)
    .setArray3('lamps', lamps.flat()).setVector3('toEye', toEye)
    .setFloat('span', extent).setVector2('viewport', viewport)
  function scenery(name: string, group: Batch) {
    group.createMesh(name, scene, fixed).isPickable = false
  }
  scenery('railway', station)
  scenery('district', streets)
  scenery('ground', terrain)
  const selectable = sites.map((site, i) => ({
    site, mesh: buildings[i].createMesh(site.id, scene, fixed),
  }))
  let last: View | null = null

  /** Adapt the drawing buffer to the CSS viewport and invalidate the cached frame. */
  const resize = (size: Size) => {
    last = null
    const ratio = Math.min(window.devicePixelRatio || 1, 1.6, 2400 / size.width)
    engine.setHardwareScalingLevel(1 / ratio)
    engine.resize()
    viewport.set(engine.getRenderWidth(), engine.getRenderHeight())
  }

  /** Draw the supplied camera view, reusing the last frame for interface-only changes. */
  const render = (view: View, size: Size) => {
    if (last && last.x === view.x && last.z === view.z && last.zoom === view.zoom && last.turn === view.turn) return
    last = view
    const angle = bearing + view.turn * quarter
    toEye.set(-Math.sin(angle) * Math.cos(pitch), Math.sin(pitch), -Math.cos(angle) * Math.cos(pitch))
    const target = new Vector3(view.x, 1, view.z)
    camera.position.copyFrom(toEye).scaleInPlace(180).addInPlace(target)
    camera.setTarget(target)
    const units = 1 / (2 * scale(view, size))
    camera.orthoLeft = -size.width * units
    camera.orthoRight = size.width * units
    camera.orthoTop = size.height * units
    camera.orthoBottom = -size.height * units
    scene.render()
  }

  /** Return the nearest selectable site at canvas-relative CSS pixels, or null on a miss. */
  const pick = (x: number, y: number) => {
    const hit = scene.pick(x, y)
    return selectable.find(item => item.mesh === hit.pickedMesh)?.site ?? null
  }
  await fixed.forceCompilationAsync(selectable[0].mesh)
  await scene.whenReadyAsync()
  return {
    render, resize, pick,
    /** Register a callback to refresh the yard after the WebGL context is restored. */
    onRestore: (fn: () => void) => engine.onContextRestoredObservable.add(fn),
  }
}
