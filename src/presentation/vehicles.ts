/** @file Places the rail yard motor pool and its snow tracks in reusable Babylon batches. */

import '@babylonjs/core/Meshes/thinInstanceMesh'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'
import { routes } from '../content/field'
import { ticksPerSecond, type Group, type Run } from '../simulation/run'
import { Batch } from './geometry'
import { emergence, roadPose, withdrawal } from './roadMotion'
import { vehicleModels } from './vehicleModels'
import modelSource from './vehicles.vert?raw'
import mist from './mist.glsl?raw'
import groundSource from './vehicleGround.frag?raw'

const vertexSource = modelSource.replace('#include<stationMist>', mist)
const fragmentSource = `
precision highp float;
varying vec3 color;
varying vec3 grain;
varying float fade;
void main() {
  if (fade > 0. && fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) < fade) discard;
  vec2 seed = floor(grain.xy * 12.);
  float wear = fract(52.982 * fract(dot(seed, vec2(.06711, .00584))));
  float tread = grain.z > 0. ? .62 + .38 * step(.25, fract(grain.x * 3.5)) : 1.;
  gl_FragColor = vec4(color * (.924 + .141 * wear) * tread, 1.);
}`

const roadVertex = `
precision highp float;
attribute vec3 position;
attribute vec4 drive;
attribute float clarity;
attribute vec3 route;
attribute vec2 trace;
attribute vec4 world0, world1, world2, world3;
uniform mat4 viewProjection;
varying vec2 road;
varying vec4 shape;
varying vec2 sun;
varying float fade;
varying float ruts;
void main() {
  shape = drive;
  sun = vec2(0.);
  ruts = trace.x < .5 ? -1. : 0.;
  fade = 0.;
  if (route.x > 0.) {
    // The full road stays in world space while the vehicle turns. Collapse
    // the other road's strip outside the clip volume for this instance.
    road = route.yz;
    ruts = trace.y;
    gl_Position = route.x == trace.x && ruts > .001
      ? viewProjection * vec4(position, 1.) : vec4(2.,2.,2.,1.);
  } else {
    road = position.xz;
    sun = vec2(dot(world0.xz, vec2(.85, -.5)), dot(world2.xz, vec2(.85, -.5)));
    fade = 1. - clarity;
    gl_Position = viewProjection * mat4(world0, world1, world2, world3) * vec4(position, 1.);
  }
}`

type Model = keyof typeof vehicleModels
type Location = { x: number; z: number }
type Pose = Location & { yaw: number; travel: number }

/**
 * Return the staff car's pose in yard metres and radians for a mission tick.
 * Drive through the open apron clear of the sheds, then park parallel to the
 * tracks. Interpolation depends only on the current order, including on retry.
 */
export function reservePose(order: NonNullable<Run['reserve']>, tick: number): Pose {
  const { from, to, startTick, arriveTick } = order
  const t = Math.max(0, Math.min(1, (tick - startTick) / Math.max(1, arriveTick - startTick)))
  const apron = -8
  const out = Math.abs(from.z - apron), across = Math.abs(to.x - from.x), into = Math.abs(to.z - apron)
  const total = out + across + into
  const travel = total * t
  const sign = to.x < from.x ? -1 : 1
  // Round off the corners by sampling the same centreline a short distance
  // ahead and behind. At the ends the parked car has no lateral drift.
  function point(at: number) {
    const x = from.x + sign * Math.max(0, Math.min(across, at - out))
    const z = apron - Math.max(0, out - at, at - out - across)
    return { x, z }
  }
  const position = point(travel)
  const radius = Math.max(0, Math.min(2.4, travel, total - travel))
  const before = point(travel - radius), after = point(travel + radius)
  const parked = travel < total * .5 ? from : to
  const direction = parked.z === apron ? sign : parked.x < 0 ? -1 : 1
  const yaw = Math.atan2(before.z - after.z, after.x - before.x + direction * (2.4 - radius))
  if (!radius) return { ...parked, yaw, travel }
  return {
    x: (before.x + 2 * position.x + after.x) * .25,
    z: (before.z + 2 * position.z + after.z) * .25,
    yaw, travel,
  }
}

function pool(scene: Scene, name: string, model: Batch, material: ShaderMaterial) {
  const mesh = model.createMesh('motor-' + name, scene, material)
  mesh.isPickable = false
  mesh.alwaysSelectAsActiveMesh = true
  mesh.doNotSyncBoundingInfo = true
  mesh.setEnabled(false)
  let count = 0
  let matrices = new Float32Array(0)
  let clarity = new Float32Array(0)
  let values = new Float32Array(0)
  let traces = new Float32Array(0)

  function reserve(length: number) {
    if (length * 16 <= matrices.length) return
    const capacity = Math.max(10, length)
    matrices = new Float32Array(capacity * 16)
    clarity = new Float32Array(capacity)
    mesh.thinInstanceSetBuffer('clarity', clarity, 1, false)
    values = new Float32Array(capacity * 4)
    mesh.thinInstanceSetBuffer('matrix', matrices, 16, false)
    mesh.thinInstanceSetBuffer('drive', values, 4, false)
    if (name === 'ground') {
      traces = new Float32Array(capacity * 2)
      mesh.thinInstanceSetBuffer('trace', traces, 2, false)
    }
  }
  reserve(1)

  function add(pose: Pose, first: number, second: number, third: number, visible: number, lane = -1, strength = 0) {
    const i = count * 16, j = count * 4
    const c = Math.cos(pose.yaw), s = Math.sin(pose.yaw)
    matrices[i] = c
    matrices[i + 2] = -s
    matrices[i + 5] = 1
    matrices[i + 8] = s
    matrices[i + 10] = c
    matrices[i + 12] = pose.x
    matrices[i + 14] = pose.z
    matrices[i + 15] = 1
    clarity[count] = visible
    values[j] = pose.travel
    values[j + 1] = first
    values[j + 2] = second
    values[j + 3] = third
    if (traces.length) {
      traces[count * 2] = lane + 1
      traces[count * 2 + 1] = strength
    }
    count++
  }

  function flush() {
    mesh.setEnabled(count > 0)
    mesh.thinInstanceCount = count
    if (count) {
      mesh.thinInstanceBufferUpdated('matrix')
      mesh.thinInstanceBufferUpdated('clarity')
      mesh.thinInstanceBufferUpdated('drive')
      if (traces.length) mesh.thinInstanceBufferUpdated('trace')
    }
    count = 0
  }
  return { mesh, add, flush, reserve }
}

// Keep the contact patch and ruts in the same instanced pass. The two
// service roads run along X. Each corner has a distance and lateral offset
// so the individual tread prints remain stationary even around a bend.
function roadSurface(scene: Scene, material: ShaderMaterial) {
  const patch = new Batch()
  patch.face([[-8, .009, -2.7], [-8, .009, 2.7], [8, .009, 2.7], [8, .009, -2.7]], [0, 1, 0], 0)
  const coordinates = Array<number>(12).fill(0)
  for (const [lane, points] of routes.slice(0, 2).entries()) {
    let distance = 0
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1], b = points[i]
      const end = distance + Math.hypot(b.x - a.x, b.z - a.z)
      patch.face([[a.x, .011, a.z - 2], [a.x, .011, a.z + 2],
        [b.x, .011, b.z + 2], [b.x, .011, b.z - 2]], [0, 1, 0], 0)
      coordinates.push(lane + 1, distance, -2, lane + 1, distance, 2, lane + 1, end, 2, lane + 1, end, -2)
      distance = end
    }
  }
  const ground = pool(scene, 'ground', patch, material)
  ground.mesh.setVerticesData('route', coordinates, false, 3)
  return ground
}

/**
 * Prepare one instanced draw per visible silhouette and one shared ground
 * pass. Call update with the committed run before the cached scene check.
 * The ready promise prewarms both materials before the first vehicle arrives.
 */
export function vehicles(scene: Scene) {
  const body = new ShaderMaterial('vehicles', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'normal', 'paint', 'clarity', 'drive'], uniforms: ['viewProjection', 'winter', 'dusk', 'seconds'],
  })
  const road = new ShaderMaterial('vehicleGround', scene, { vertexSource: roadVertex, fragmentSource: groundSource }, {
    attributes: ['position', 'drive', 'route', 'trace', 'clarity'], uniforms: ['viewProjection', 'dusk'], needAlphaBlending: true,
  })
  road.disableDepthWrite = true
  const ground = roadSurface(scene, road)
  const build = (key: Model) => pool(scene, key, vehicleModels[key].build(), body)
  const models = { truck: build('truck'), car: build('car'), tank: build('tank'), reserve: build('reserve') }
  const batches = [...Object.values(models), ground]
  const ready = Promise.all([body.forceCompilationAsync(models.truck.mesh, { useInstances: true }),
    road.forceCompilationAsync(ground.mesh, { useInstances: true })])
  let populated = false
  const obstacles: { pose: Pose; width: number; length: number }[] = []

  function place(model: Model, pose: Pose, age: number, flash: number, look = 0,
    lane = -1, strength = 1, distance = pose.travel, visible = 1) {
    const { nose, offset, trail } = vehicleModels[model]
    models[model].add(pose, age, flash, look, visible)
    // After the smoke clears, the remaining scrap fits inside its scorch
    // mark. Leave a clear path for the next formation down the same road.
    const bulk = 1 - Math.min(1, Math.max(0, (age - 17) / 12))
    const size = .69 + .31 * bulk
    ground.add(distance === pose.travel ? pose : { ...pose, travel: distance },
      nose * size, offset, age < 0 ? trail : -trail, visible, lane, strength * Math.min(1, Math.max(0, (45 - age) / 34)))
    if (model !== 'reserve' && bulk > 0) {
      obstacles.push({ pose, width: (offset + trail * .5 + .31) * bulk, length: nose * bulk })
    }
  }
  // Squeeze passing figures onto the verges. Use their formation side to keep
  // them from switching places as the centreline bends beneath a vehicle.
  function verge(x: number, z: number, side: number) {
    let adjustment = 0
    for (const { pose, width, length } of obstacles) {
      const gap = Math.abs(x - pose.x) - length
      if (gap > 1.65 || Math.abs(z - pose.z) > width) continue
      const blend = Math.min(1, (1.65 - gap) / 1.55)
      const shift = (pose.z + side * width - z) * blend
      if (Math.abs(shift) > Math.abs(adjustment)) adjustment = shift
    }
    return z + adjustment
  }
  function approach(group: Group, tick: number, fellAt?: number) {
    if (!group.vehicle) return
    const age = fellAt === undefined ? -1 : (tick - fellAt) / ticksPerSecond
    const hit = Math.max(0, 1 - (tick - group.lastHit) * 3 / ticksPerSecond)
    const pose = roadPose(group.lane, group.progress)
    place(group.vehicle, pose, age, hit, 0, group.lane, 1, pose.travel, emergence(group))
  }
  function update(run: Run, dusk: number, reduced: boolean, winter: number[], incoming: Group[]) {
    body.setArray4('winter', winter).setFloat('dusk', dusk).setFloat('seconds', reduced ? -1 : run.tick / ticksPerSecond)
    road.setFloat('dusk', dusk)
    let count = run.wrecks.length + run.departedTrucks.length + Number(!!run.reserve)
    for (const group of incoming) if (group.vehicle) count++
    for (const group of run.groups) if (group.vehicle) count++
    const active = count > 0
    if (!active && !populated) return false
    obstacles.length = 0
    for (const batch of batches) batch.reserve(count)
    for (const group of incoming) approach(group, run.tick)
    for (const group of run.groups) approach(group, run.tick)
    for (const wreck of run.wrecks) approach(wreck, run.tick, wreck.fellAt)
    for (const truck of run.departedTrucks) {
      const { pose, distance, strength } = withdrawal(truck, run.tick)
      place('truck', pose, -1, 0, 0, truck.lane, strength, distance, strength)
    }
    if (run.reserve) {
      const pose = reservePose(run.reserve, run.tick)
      const elapsed = (run.tick - run.reserve.lastAction) / ticksPerSecond
      const delta = run.reserve.facing - pose.yaw
      const turn = Math.max(-1.17, Math.min(1.17, Math.atan2(Math.sin(delta), Math.cos(delta))))
      const look = turn * Math.min(1, Math.max(0, 2 - 2 * elapsed))
      place('reserve', pose, -1, 0, look)
    }
    for (const batch of batches) batch.flush()
    populated = active
    return true
  }
  return { ready, update, verge }
}
