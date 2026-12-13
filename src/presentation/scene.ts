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
import { bearing, clamp, pitch, quarter, scale, type Size, type View } from './view'
import { Batch, surface } from './geometry'
import { lamps, warehouse, waterTower } from './buildings'
import { railway, semaphore } from './railway'
import { stationCues } from './stationCues'
import { platformWalkers } from './figures'
import { weather } from './weather'
import { brazier, district } from './district'
import { bakeShadows } from './shadows'
import { flyover } from './flyover'
import { hostileFlight } from './airRaid'
import { aftermath } from './aftermath'
import { battleEffects } from './battleEffects'
import { defenses } from './defenses'
import { platform } from './platform'
import type { Run } from '../simulation/run'
import type { Plane } from './flight'
import { initialQuality, pixelRatio, presets, type Quality } from './quality'
import { snowTexture } from './snow'
import vertexSource from './yard.vert?raw'
import yardSource from './yard.frag?raw'
import mist from './mist.glsl?raw'

const fragmentSource = yardSource.replace('#include<stationMist>', mist)

/**
 * Initialize the winter yard on a WebGL 2 canvas and wait for its shaders and scene.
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
  const train = new Batch()
  const moving = new Batch()
  railway(station, train, moving)
  district(streets, moving)
  platformWalkers(moving)
  const buildings = sites.map(site => {
    const b = new Batch()
    if (site.id === 'tower') waterTower(b, site)
    else warehouse(b, site)
    return b
  })
  let quality = initialQuality
  const viewport = new Vector2()
  const toEye = new Vector3()
  const fixed = new ShaderMaterial('scenery', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'normal', 'paint'],
    defines: ['#define LAMP_COUNT ' + lamps.length],
    uniforms: ['worldViewProjection', 'world', 'trainOffset', 'span', 'viewport', 'lamps', 'toEye', 'dusk', 'lampPower', 'brazier',
      'workshopLights', 'samples', 'flightAxis', 'lead', 'wing', 'blackout',
      'winter', 'station', 'semaphore', 'breeze', 'walkers'],
    samplers: ['snow', 'shadows'],
  })
  // The fourth channel gates each lamp's bulb, light pool and halo together.
  const circuits = lamps.flatMap(lamp => [...lamp, 1])
  fixed.setVector3('semaphore', new Vector3(...semaphore)).setVector3('toEye', toEye)
    .setVector3('brazier', new Vector3(...brazier))
    .setFloat('span', extent).setVector2('viewport', viewport)
  function scenery(name: string, group: Batch) {
    group.createMesh(name, scene, fixed).isPickable = false
  }
  const rolling = train.createMesh('arriving-train', scene, fixed)
  rolling.isPickable = false
  rolling.unfreezeWorldMatrix()
  scenery('railway', station)
  scenery('district', streets)
  scenery('animated-scenery', moving)
  scenery('ground', terrain)
  const selectable = sites.map((site, i) => ({
    site, mesh: buildings[i].createMesh(site.id, scene, fixed),
  }))
  const air = weather(scene, viewport)
  const flight = flyover(scene, fixed, toEye)
  const attack = hostileFlight(scene, flight.material)
  const damage = aftermath(scene, fixed)
  const field = defenses(scene, fixed)
  const effects = battleEffects(scene)
  const updatePlatform = platform(scene, fixed)
  function textures(key: Quality) {
    const { texture, density, shadows } = presets[key]
    const bytes = bakeShadows([station, streets, ...buildings], train, texture)
    const depth = RawTexture.CreateRGBATexture(bytes, texture, texture, scene, false, false,
      Texture.BILINEAR_SAMPLINGMODE)
    const snow = snowTexture(scene, texture)
    fixed.setTexture('snow', snow).setTexture('shadows', depth).setFloat('samples', shadows)
    air.setDensity(density)
    return { snow, depth }
  }
  let maps = textures(quality)
  let last: View | null = null
  let lastDusk = -1, lastSeconds = -1
  let lastTick = -1, lastStation = -1, lastMotion = false, breeze = 0
  let lastFlight = false
  let dark = false

  /** Adapt the drawing buffer to the CSS viewport and invalidate the cached frame. */
  const resize = (size: Size) => {
    last = null
    const ratio = pixelRatio(size, window.devicePixelRatio || 1, quality)
    engine.setHardwareScalingLevel(1 / ratio)
    engine.resize()
    viewport.set(engine.getRenderWidth(), engine.getRenderHeight())
  }

  /** Swap quality resources only on an explicit preset change. Keep geometry and camera state. */
  const setQuality = (key: Quality, size: Size) => {
    if (key === quality) return
    const previous = maps
    maps = textures(key)
    previous.depth.dispose()
    previous.snow.dispose()
    quality = key
    resize(size)
  }

  /** Draw the yard. The two train shots supply signed X in metres and speed in metres per second. */
  const render = (view: View, size: Size, seconds: number, dusk: number, planes: Plane[], run: Run,
    movement?: { offset: number; speed: number }, reduced = false) => {
    const offset = movement?.offset ?? 0
    const blackout = !!run.air?.blackout
    const attackChanged = attack(run, reduced)
    const damageChanged = damage(run)
    const effectsChanged = effects.update(run, dusk, reduced, quality === 'low')
    const cues = stationCues(run, seconds, reduced)
    const winter = [cues.storm, cues.cover, cues.night, cues.flash]
    const fieldChanged = field.update(run, dusk, reduced, winter)
    const platformChanged = updatePlatform(run, offset, cues, reduced)
    if (!last || last.x !== view.x || last.z !== view.z || last.zoom !== view.zoom || last.turn !== view.turn ||
      last.elevation !== view.elevation) {
      last = view
      const angle = bearing + view.turn * quarter
      const elevation = view.elevation ?? pitch
      toEye.set(-Math.sin(angle) * Math.cos(elevation), Math.sin(elevation), -Math.cos(angle) * Math.cos(elevation))
      const target = new Vector3(view.x, 1, view.z)
      camera.position.copyFrom(toEye).scaleInPlace(180).addInPlace(target)
      camera.setTarget(target)
      const units = 1 / (2 * scale(view, size))
      camera.orthoLeft = -size.width * units
      camera.orthoRight = size.width * units
      camera.orthoTop = size.height * units
      camera.orthoBottom = -size.height * units
      air.material.setFloat('pixels', scale(view, size) * viewport.x / size.width)
    } else if (!attackChanged && !damageChanged && dark === blackout &&
      !effectsChanged && !fieldChanged && !platformChanged && rolling.position.x === offset &&
      lastDusk === dusk && lastSeconds === seconds && lastFlight === !!planes.length &&
      lastTick === run.tick && lastStation === run.station && lastMotion === reduced) return
    rolling.position.x = offset
    fixed.setFloat('trainOffset', offset)
    air.material.setFloat('trainOffset', offset).setFloat('trainSpeed', movement?.speed ?? 0)
    // Integrate speed on the ambient clock. Multiplying absolute time by the
    // current storm intensity would teleport particles when a squall starts.
    breeze += Math.max(0, seconds - Math.max(0, lastSeconds)) * (.88 + cues.storm * .97)
    lastDusk = dusk
    lastTick = run.tick
    lastStation = run.station
    lastMotion = reduced
    lastSeconds = seconds
    lastFlight = !!planes.length
    flight.update(planes, dusk)
    // Let daylight recede before the windows, pools of light and halos come on together.
    const level = clamp((dusk - .35) / .45, 0, 1)
    dark = blackout
    const lampPower = level * level * (3 - 2 * level) * (dark ? .05 : 1) * (run.station > 0 ? 1 : 0)
    const { wear, light } = cues
    for (let i = 0; i < lamps.length; i++) {
      let gain = 1
      if (i === 1 && wear >= 1) gain = 0
      if (i === 3 && wear >= 2) gain = light
      if (i === 4 && wear >= 2) gain = 0
      if (wear >= 3 && i < 5) gain = i === 2 ? .54 * light : 0
      circuits[i * 4 + 3] = gain
    }
    for (const material of [fixed, air.material]) {
      material.setArray4('lamps', circuits)
        .setArray4('winter', winter)
        .setArray4('station', [wear, light, cues.signal, cues.pressure])
        .setFloat('breeze', breeze)
    }
    fixed.setFloat('dusk', dusk).setFloat('lampPower', lampPower).setFloat('blackout', Number(dark))
    air.material.setFloat('staff', Number(cues.staff)).setFloat('seconds', seconds)
      .setFloat('dusk', dusk).setFloat('lampPower', lampPower)
      .setFloat('blackout', Number(dark))
    scene.render()
  }

  /** Return the nearest selectable site at canvas-relative CSS pixels, or null on a miss. */
  const pick = (x: number, y: number) => {
    const hit = scene.pick(x, y)
    return selectable.find(item => item.mesh === hit.pickedMesh)?.site ?? null
  }
  await Promise.all([fixed.forceCompilationAsync(selectable[0].mesh), air.material.forceCompilationAsync(air.mesh),
    flight.ready, field.ready, effects.ready])
  await scene.whenReadyAsync()
  return {
    render, resize, pick, setQuality,
    /** Give the archive its own disposable scene on this canvas and WebGL context. */
    createArchiveScene: () => new Scene(engine),
    /** Register a callback to refresh the yard after the WebGL context is restored. */
    onRestore: (fn: () => void) => engine.onContextRestoredObservable.add(fn),
  }
}
