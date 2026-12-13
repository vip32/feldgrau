/** @file Keeps small pieces of winter kit, cold wrecks and damaged outpost timber in one scenery draw. */

import type { Material } from '@babylonjs/core/Materials/material'
import type { Scene } from '@babylonjs/core/scene'
import { grid, groupHeading, groupPosition } from '../content/field'
import { sites } from '../content/yard'
import { debrisLimits, parking } from '../simulation/crew'
import { ticksPerSecond, type Run } from '../simulation/run'
import { Batch, surface } from './geometry'

type Point = { x: number; z: number }
const snow = 0xc3cdd5, leather = 0x463328, iron = 0x373534
const bays = [...parking.values()]

// Match the canvas, blanket rolls, leather straps and wool caps on the winter figures.
// Everything stays below knee height even on the two vehicle roads.
function kit(b: Batch, i: number) {
  const yaw = 1.13 * i + .37, c = Math.cos(yaw), s = Math.sin(yaw)
  const canvas = [0x846749, 0x605646, 0x746349, 0x625746, 0x655440][i % 5]
  const blanket = i % 5 === 1 || i % 5 === 2
  const hat = i % 5 === 0 || i % 5 === 2
  if (i % 5 !== 2) {
    b.box(.035, .026, -.04, .85, .036, .63, 0x716860, 0, yaw)
    b.box(0, .16, 0, .73, .28, .52, canvas, 0, yaw)
    b.box(-s * .11, .31, c * .11, .71, .06, .31, 0x90785a, surface.roof, yaw)
    for (const d of [-.22, .22]) b.box(c * d, .19, s * d, .069, .33, .54, leather, 0, yaw)
    if (!blanket && !hat) {
      b.box(c * .54, .046, s * .54, .61, .056, .087, leather, 0, yaw)
      b.box(c * .81, .052, s * .81, .16, .067, .144, iron, surface.steel, yaw)
    }
  }
  if (blanket) {
    const x = hat ? -.22 : -.71
    b.cylinder(x, .105, -.12, .17, .75, 0xb59b77, 'z', 8)
    for (const z of [-.32, .09]) b.cylinder(x, .105, z, .179, .065, leather, 'z', 8)
    b.box(x, .266, -.12, .16, .034, .58, snow)
  }
  if (hat) {
    const x = blanket ? .31 : .73, z = s * .41
    b.cylinder(x, .089, z, .247, .18, 0x4c4941, 'y', 8, .195)
    b.cylinder(x, .177, z, .192, .05, snow, 'y', 8, .145)
    b.box(x + .19, .09, z - .11, .21, .075, .205, canvas, 0, -.46)
  }
}

// Once the detailed hull retires, retain the footprint of its side rails,
// buckled panels and one wheel sunk into a dark, shallow hollow.
function scrap(b: Batch, i: number) {
  const side = i % 2 ? 1 : -1
  b.cylinder(0, .026, 0, .89, .04, 0x433832, 'y', 9)
  b.box(-.16, .036, .08, 2.54, .037, .95, 0x403531, 0, -.19 * side)
  for (const z of [-.57, .57]) {
    b.box(.12, .13, z, 2.42, .2, .14, iron, surface.steel, z * .17)
    b.box(-.15, .235, z, 1.42, .052, .114, snow, 0, z * .17)
  }
  for (let j = 0; j < 3; j++) {
    b.box(-.86 + .58 * j, .17, 0, .54, .1, 1.07, j === 1 ? 0x57443c : 0x504e49,
      surface.steel, .13 * j, Math.sin(j * 3.4 + i) * .44)
  }
  b.cylinder(1.07, .17, .76 * side, .427, .22, 0x282729, 'y', 10)
  b.cylinder(1.07, .286, .76 * side, .257, .041, 0x715242, 'y', 10)
  b.cylinder(1.07, .327, .76 * side, .121, .068, snow, 'y', 8)
  b.box(-1.23, .16, -.72 * side, .71, .093, .37, 0x6b5146, surface.steel, .62 * side, .61)
}

// Splinters around a broken packing case stay put after the crew returns.
function timber(b: Batch, i: number) {
  const side = i % 2 ? 1 : -1
  b.box(0, .052, 0, 2.37, .048, .91, 0x49403b, 0, side * .17)
  b.box(-.58, .24, .12, .74, .49, .19, leather, surface.timber, -.19 * side, .23)
  b.box(-.58, .47, .12, .64, .076, .21, snow, 0, -.19 * side)
  for (let j = 0; j < 5; j++) {
    b.box(j * .31 - .44, .12 + .023 * j, -.21, 1.03, .112, .174,
      j % 2 ? 0x91694c : 0x392c28, surface.timber, Math.cos(j + i) * .81)
  }
}

function verge(kit: Run['kits'][number]): Point | undefined {
  const { x, z } = groupPosition(kit)
  const yaw = groupHeading(kit)
  const side = kit.wave % 2 ? 1.35 : -1.35
  for (const distance of [side, -side]) {
    const px = x + Math.sin(yaw) * distance, pz = z + Math.cos(yaw) * distance
    if (sites.some(site => Math.abs(px - site.x) < site.width / 2 + 1 &&
        Math.abs(pz - site.z) < site.depth / 2 + 1)) continue
    if (grid.some(p => Math.hypot(px - p.x, pz - p.z) < 3)) continue
    if (bays.some(p => Math.hypot(px - p.x, pz - p.z) < 2.7)) continue
    return { x: px, z: pz }
  }
}

/** Allocate one non-pickable mesh. Move its fixed pieces only when a drop settles, a hull retires or a post is hit. */
export function yardDebris(scene: Scene, material: Material) {
  const b = new Batch()
  let indices = 0
  function slots(count: number, draw: (batch: Batch, index: number) => void) {
    return Array.from({ length: count }, (_, i) => {
      const start = b.positions.length
      draw(b, i)
      const end = b.positions.length, limit = b.indices.length
      return (at: Point) => {
        indices = limit
        for (let j = start; j < end; j += 3) {
          positions[j] = at.x + b.positions[j]
          positions[j + 1] = b.positions[j + 1]
          positions[j + 2] = at.z + b.positions[j + 2]
        }
      }
    })
  }
  const packs = slots(debrisLimits.kits, kit)
  const wrecks = slots(debrisLimits.scrap, scrap)
  const cases = slots(grid.length, timber)
  const mesh = b.createMesh('yard-debris', scene, material)
  // Switching attempts collapses any unused triangles to zero area in the same buffer.
  const positions = new Float32Array(b.positions.length)
  mesh.setVerticesData('position', positions, true, 3)
  mesh.alwaysSelectAsActiveMesh = true
  mesh.isPickable = false
  mesh.setEnabled(false)

  let previous: Run | undefined
  let settled = 0, retired = 0, damaged = 0
  return (run: Run) => {
    let count = run.kits.length
    while (count && run.kits[count - 1].tick + ticksPerSecond > run.tick) count--
    let mask = 0
    grid.forEach(({ id }, i) => {
      if (run.moments.some(m => m.id === id && m.kind === 'damage' && m.tick <= run.tick)) mask |= 1 << i
    })
    if (previous === run && settled === count && retired === run.scrap.length && damaged === mask) return false
    previous = run
    settled = count
    retired = run.scrap.length
    damaged = mask

    indices = 0
    positions.fill(0)
    for (let i = 0; i < count; i++) {
      const point = verge(run.kits[i])
      if (point) packs[i](point)
    }
    run.scrap.forEach((point, i) => wrecks[i](point))
    grid.forEach(({ x, z }, i) => {
      if (mask & (1 << i)) cases[i]({ x, z: z - 2.33 })
    })
    const wasVisible = mesh.isEnabled()
    mesh.setEnabled(indices > 0)
    if (indices) {
      mesh.updateVerticesData('position', positions)
      mesh.subMeshes[0].indexCount = indices
    }
    return wasVisible || indices > 0
  }
}
