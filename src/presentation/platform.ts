/** @file Shows the outcome of the crew and carriage decisions on the workshop and platform. */

import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { mission } from '../content/mission'
import { sites } from '../content/yard'
import { ticksPerSecond, workshopOpen, type Carriage, type Run } from '../simulation/run'
import { waitingPassengers, yardWorkers } from './figures'
import { Batch, surface } from './geometry'
import { lastWagonX } from './railway'

const { story } = mission
const iron = 0x383531
const red = 0xa82d21
const paper = 0xffe6ad

/** Derive every visible story prop from committed mission time and choices, including retries. */
export function platformState(run: Run) {
  const age = Math.floor(run.tick / ticksPerSecond) - story.duskSeconds
  return {
    lights: workshopOpen(run) ? Math.min(7, 1 + age) : 0,
    closed: age >= 0 && run.radio === 'schedule',
    workers: run.spawned === 0,
    waiting: run.carriage !== 'passengers',
    files: run.tick >= story.archiveSeconds * ticksPerSecond && run.carriage !== 'archive',
    passengers: run.carriage === 'passengers',
    archive: run.carriage === 'archive',
  }
}

// A red enamel stop board across each loading door. The plain ivory bar reads
// even when the near door turns away from the raised camera.
function closedBoards(b: Batch) {
  const site = sites.find(site => site.id === 'workshop')!
  const x = site.x - 4
  for (const side of [-1, 1]) {
    const z = site.z + side * (site.depth / 2 + .29)
    b.box(x, 1.65, z, 2.35, .29, .11, iron)
    b.cylinder(x, 1.65, z + side * .06, .83, .08, paper, 'z', 12, .83, surface.lit)
    b.cylinder(x, 1.65, z + side * .11, .75, .07, red, 'z', 12, .75, surface.lit)
    b.box(x, 1.65, z + side * .16, 1.11, .31, .06, paper, surface.lit)
  }
}

// Use red tape and a paper docket for the archive, distinct from the green
// cases bought with the earlier delivery order.
function fileBox(b: Batch, x: number, y: number, z: number, depth: number) {
  b.box(x, y, z, .92, .57, depth, 0xbc9063, surface.timber)
  b.box(x, y + .24, z, .94, .09, depth + .02, paper)
  for (const dx of [-.31, .31]) b.box(x + dx, y, z, .089, .59, depth + .034, red, surface.lit)
  for (const side of [-1, 1]) b.box(x, y, z + side * (depth / 2 + .011), .38, .18, .04, paper, surface.lit)
}

function archiveCart(b: Batch) {
  // The western platform lamp keeps these labels clear of the parked boiler.
  const x = -17, z = 2.85
  b.box(x, 1.28, z, 3.12, .16, .97, iron)
  for (const side of [-1, 1]) {
    const edge = z + side * .4
    for (const dx of [-1.09, 1.09]) {
      b.cylinder(x + dx, 1.1, edge, .205, .14, iron, 'z', 8)
      b.cylinder(x + dx, 1.1, edge, .077, .18, 0xad8a63, 'z', 8)
    }
    b.beam([x + 1.52, 1.28, edge], [x + 1.98, 1.92, edge], .069, iron)
  }
  b.box(x + 1.98, 1.92, z, .078, .078, .86, iron)
  for (const dx of [-.97, 0, .97]) {
    fileBox(b, x + dx, 1.66, z, .86)
    if (dx <= 0) fileBox(b, x + dx, 2.25, z, .86)
  }
}

// A sliding panel and the load in the opening ride with the last wagon.
// Show silhouettes behind the lit glass on both sides of the compartment.
function loadedDoor(b: Batch, load: Carriage) {
  const x = lastWagonX
  for (const side of [-1, 1]) {
    const z = side * 1.57
    b.box(x + 2.15, 2.25, z, 2.12, 2.06, .09, 0x875648, surface.timber)
    b.beam([x + 1.15, 1.23, z + side * .07], [x + 3.15, 3.22, z + side * .07], .1, iron)
    b.box(x, 2.25, z, 2.16, 2.08, .1, iron)
    if (load === 'archive') {
      for (const dx of [-.49, .49]) {
        for (let i = 0; i < 3; i++) fileBox(b, x + dx, 1.57 + .605 * i, z + side * .115, .12)
      }
    } else {
      b.box(x, 2.62, z + side * .073, 1.94, 1.14, .06, 0xffb458, surface.lit)
      for (const dx of [-.49, .49]) {
        const y = dx < 0 ? 2.73 : 2.59
        b.cylinder(x + dx, y, z + side * .135, .18, .12, iron, 'z', 10)
        b.cylinder(x + dx, y - .42, z + side * .135, .32, .61, iron, 'y', 8, .14)
      }
      b.box(x, 1.65, z + side * .215, 2.09, .84, .19, 0x644338, surface.timber)
      b.box(x, 2.61, z + side * .245, .075, 1.17, .08, iron)
    }
  }
}

/**
 * Build the reusable, unpickable story pieces once. Update their visibility
 * before the scene cache check. Return true when a change needs a new frame.
 */
export function platform(scene: Scene, material: ShaderMaterial) {
  function prepare(name: string, draw: (batch: Batch) => void, movable = false) {
    const batch = new Batch()
    draw(batch)
    const mesh = batch.createMesh(name, scene, material)
    mesh.isPickable = false
    if (movable) mesh.unfreezeWorldMatrix()
    return mesh
  }
  const pieces = {
    closed: prepare('workshop-stop-boards', closedBoards),
    workers: prepare('yard-workers', yardWorkers),
    waiting: prepare('waiting-passengers', waitingPassengers),
    files: prepare('archive-cart', archiveCart),
    passengers: prepare('passenger-carriage', b => loadedDoor(b, 'passengers'), true),
    archive: prepare('archive-carriage', b => loadedDoor(b, 'archive'), true),
  }
  const keys = Object.keys(pieces) as (keyof typeof pieces)[]
  let lights = -1
  return (run: Run, offset: number) => {
    const state = platformState(run)
    let changed = state.lights !== lights
    if (changed) {
      lights = state.lights
      material.setFloat('workshopLights', lights)
    }
    for (const key of keys) {
      const mesh = pieces[key]
      if (mesh.isEnabled() !== state[key]) {
        mesh.setEnabled(state[key])
        changed = true
      }
    }
    // Position changes also invalidate the rolling stock's own transform.
    pieces.passengers.position.x = pieces.archive.position.x = offset
    return changed
  }
}
