/** @file Builds three winter uniforms and batches the moving and falling squads by silhouette. */

import '@babylonjs/core/Meshes/thinInstanceMesh'
import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'
import { groupHeading, groupPosition } from '../content/field'
import { ticksPerSecond, type Group, type Run, type Variant } from '../simulation/run'
import { Batch } from './geometry'
import { vehicles } from './vehicles'
import vertexSource from './approach.vert?raw'

const outfits = {
  line:   { cloth: 0xb48b51, trim: 0x684d39, cap: 0x59483b, pace: 10.1, size: 1.04 },
  runner: { cloth: 0xd7d3c4, trim: 0x797267, cap: 0xd1cab6, pace: 13.8, size: 1 },
  guard:  { cloth: 0x816347, trim: 0x473b32, cap: 0x34362f, pace: 8.6, size: 1.12 },
}
const leather = 0x342826, boots = 0x302d28, iron = 0x262625

// Paint codes give the shader a hip, knee and shoulder on each side of the
// body. Faces stay tucked into collars under the fur hats and snow hoods.
function infantryModel(variant: Variant) {
  const b = new Batch()
  const { cloth, trim, cap } = outfits[variant]
  const guard = variant === 'guard'
  const runner = variant === 'runner'
  b.cylinder(0, .023, 0, .47, .006, 0x42404a, 'y', 10, .47, 5)
  b.cylinder(0, .013, 0, .47, .006, 0x444459, 'y', 10, .47, 6)
  for (const side of [-1, 1]) {
    const z = side * .14
    b.box(.06, .092, z, .34, .16, .19, boots, side)
    b.cylinder(0, .286, z, .105, .36, boots, 'y', 6, .124, side)
    b.cylinder(0, .637, z, .125, .45, trim, 'y', 6, .132, 2 * side)
    b.beam([.05, 1.35, side * .27], [.15, 1.05, side * .35], .218, cloth, .223, 3 * side)
    const wrist = side < 0 ? .57 : .32
    b.beam([.15, 1.055, side * .35], [wrist, 1.215, side * .08], .182, cloth, .18, 3 * side)
    b.box(wrist, 1.22, side * .08, .162, .154, .152, leather, 3 * side)
  }
  const hem = guard ? .43 : .727
  b.cylinder(0, (1 + hem) / 2, 0, guard ? .346 : .283, 1 - hem, cloth, 'y', 8, .228)
  b.cylinder(.051, 1.218, 0, .23, .48, cloth, 'y', 8, guard ? .325 : .288)
  b.cylinder(.022, .986, 0, .265, .099, leather, 'y', 8)
  b.box(-.176, 1.28, 0, guard ? .31 : .17, guard ? .51 : .34, .403, trim)
  b.beam([-.217, 1.41, -.21], [-.217, 1.03, .17], .067, 0xa68054)
  if (guard) b.cylinder(-.265, 1.523, 0, .131, .6, 0xb79e7a, 'z', 8)
  b.cylinder(.1, 1.48, 0, .245, .135, runner ? trim : 0xbba683, 'y', 8, .19)
  b.cylinder(.156, 1.615, 0, .14, .2, 0xbe906e, 'y', 8)
  b.cylinder(.124, 1.75, 0, guard ? .253 : .211, guard ? .196 : .18, cap, 'y', 8, guard ? .149 : .191)
  if (runner) {
    b.cylinder(.014, 1.646, 0, .2, .28, cap, 'y', 8)
  } else if (!guard) {
    for (const side of [-1, 1]) b.box(.092, 1.615, .146 * side, .205, .217, .092, cap)
    b.box(.31, 1.751, 0, .058, .142, .287, 0x8c7c65)
  }
  // An abstract, dark prop held across both mittens. On a fall it separates
  // from the coat, tumbles away and comes to rest in the snow.
  b.beam([-.027, 1.345, .2], [guard ? 1.18 : .996, 1.268, -.145], guard ? .159 : .11, iron, .122, 4)
  b.beam([-.039, 1.345, .2], [.377, 1.286, .066], .133, 0x693b25, .163, 4)
  return b
}

const fragmentSource = `
precision highp float;
varying vec3 color;
varying float fade;
varying vec2 footprint;
void main() {
  // Dither only near the end, so the bodies can share the opaque depth pass.
  float transparency = fade + smoothstep(.59, 1., dot(footprint, footprint));
  if (transparency > 0. && fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) < transparency) discard;
  gl_FragColor = vec4(color, 1.);
}`

// The leading figure and two flanks keep a loose triangle as the route turns.
const formation = [[.38, 0], [-.46, -.77], [-.69, .77]]

function company(scene: Scene, material: ShaderMaterial, variant: Variant) {
  const mesh = infantryModel(variant).createMesh('infantry-' + variant, scene, material)
  mesh.isPickable = false
  mesh.alwaysSelectAsActiveMesh = true
  mesh.doNotSyncBoundingInfo = true
  mesh.setEnabled(false)
  const { pace, size } = outfits[variant]
  // All visible squads of the same kind share one draw. Reserve enough for
  // a complete wave including the last few seconds of falling figures.
  let matrices = new Float32Array(0)
  let poses = new Float32Array(0)
  let count = 0

  function reserve(length: number) {
    if (length * 16 <= matrices.length) return
    const capacity = Math.max(length, 64 * formation.length)
    matrices = new Float32Array(capacity * 16)
    poses = new Float32Array(capacity * 4)
    mesh.thinInstanceSetBuffer('matrix', matrices, 16, false)
    mesh.thinInstanceSetBuffer('pose', poses, 4, false)
  }
  reserve(1)

  function add(group: Group, tick: number, verge: ReturnType<typeof vehicles>['verge'], fellAt?: number) {
    const position = groupPosition(group)
    const yaw = groupHeading(group)
    const cosine = Math.cos(yaw), sine = Math.sin(yaw)
    const shot = (tick - group.lastShot) / ticksPerSecond
    // Fix the final heading at impact. A returning fighter should not pivot
    // back to the road after collapsing into the snow.
    const facingAge = ((fellAt ?? tick) - group.lastShot) / ticksPerSecond
    const turn = Math.max(0, Math.min(1, (1 - facingAge) * 2))
    const aim = group.facing - yaw
    const facing = yaw + Math.atan2(Math.sin(aim), Math.cos(aim)) * turn
    const hit = (tick - group.lastHit) / ticksPerSecond
    for (const [member, [x, z]] of formation.entries()) {
      const i = count * 16, a = count * 4
      const angle = facing + z * .15
      const c = Math.cos(angle) * size, s = Math.sin(angle) * size
      matrices[i] = c
      matrices[i + 2] = -s
      matrices[i + 5] = size
      matrices[i + 8] = s
      matrices[i + 10] = c
      const px = position.x + x * cosine + z * sine, pz = position.z - x * sine + z * cosine
      matrices[i + 12] = px
      matrices[i + 14] = group.lane < 2 ? verge(px, pz, z * cosine < 0 ? -1 : 1) : pz
      matrices[i + 15] = 1
      const fall = fellAt === undefined ? -1 : (tick - fellAt) / ticksPerSecond - member * .08
      poses[a] = (fellAt ?? tick) * pace / ticksPerSecond + group.id * 2.3 + member * 2.5
      poses[a + 1] = fall
      poses[a + 2] = Math.max(0, 1 - hit * 3)
      poses[a + 3] = Math.max(0, 1 - shot * 4)
      count++
    }
  }

  function flush() {
    mesh.setEnabled(count > 0)
    mesh.thinInstanceCount = count
    if (count) {
      mesh.thinInstanceBufferUpdated('matrix')
      mesh.thinInstanceBufferUpdated('pose')
    }
    count = 0
  }
  return { mesh, reserve, add, flush }
}

/** Prepare troop and vehicle batches. Reuse a frame until mission state or presentation settings change. */
export function infantry(scene: Scene) {
  const fleet = vehicles(scene)
  const material = new ShaderMaterial('infantry', scene, { vertexSource, fragmentSource }, {
    attributes: ['position', 'normal', 'paint', 'pose'],
    uniforms: ['viewProjection', 'dusk'],
  })
  const models = {
    line: company(scene, material, 'line'),
    runner: company(scene, material, 'runner'),
    guard: company(scene, material, 'guard'),
  }
  const batches = Object.values(models)
  let lastRun: Run | null = null
  let lastOrder: Run['reserve'] = null
  let lastTick = -1
  let lastDusk = -1
  let quiet = false
  let populated = false
  function update(run: Run, dusk: number, reduced = false) {
    if (run === lastRun && run.tick === lastTick && lastOrder === run.reserve &&
      dusk === lastDusk && quiet === reduced) return false
    material.setFloat('dusk', dusk)
    lastDusk = dusk
    quiet = reduced
    lastOrder = run.reserve
    lastRun = run
    lastTick = run.tick
    const changed = fleet.update(run, dusk, reduced)
    const maximum = (run.groups.length + run.fallen.length) * formation.length
    if (!populated && !maximum) return changed
    for (const model of batches) model.reserve(maximum)
    for (const g of run.groups) if (!g.vehicle) models[g.variant].add(g, run.tick, fleet.verge)
    for (const g of run.fallen) if (!g.vehicle) models[g.variant].add(g, run.tick, fleet.verge, g.fellAt)
    for (const model of batches) model.flush()
    populated = maximum !== 0
    return true
  }
  const ready = Promise.all([material.forceCompilationAsync(models.line.mesh, { useInstances: true }), fleet.ready])
  return { update, ready }
}
