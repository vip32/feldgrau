/** @file Shows the outcome of the crew and carriage decisions on the workshop and platform. */

import type { Scene } from '@babylonjs/core/scene'
import type { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import { mission } from '../content/mission'
import { sites } from '../content/yard'
import { ticksPerSecond, workshopOpen, type Carriage, type Run } from '../simulation/run'
import { waitingPassengers, winterFigures, yardWorkers } from './figures'
import { Batch, surface, type XYZ } from './geometry'
import { lastWagonX } from './railway'
import { platformActivity, type stationCues } from './stationCues'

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

// The sliding timber shutter keeps a barred opening at head height so the
// chosen passengers or file cases remain visible after the doors close.
function slidingDoor(b: Batch) {
  const x = lastWagonX
  for (const sign of [-1, 1]) {
    const z = sign * 1.77
    for (const dx of [-.97, .97]) b.box(x + dx, 2.25, z, .18, 2.06, .105, iron)
    b.box(x, 1.66, z, 2.1, .9, .09, 0x875648, surface.timber)
    b.box(x, 3.19, z, 2.1, .19, .09, 0x875648, surface.timber)
    for (const dx of [-.85, 0, .85]) b.box(x + dx, 2.58, z, .076, 1.05, .095, iron)
    b.beam([x - .89, 1.24, z + sign * .07], [x + .89, 2.05, z + sign * .07], .095, iron)
    b.box(x - .8, 1.72, z + sign * .09, .084, .47, .085, 0xaba194)
  }
}

function abandonedBaggage(b: Batch) {
  for (const [x, z, angle] of [[-13.77, 3.05, .16], [-1.25, 4.12, -.61], [14.4, 3.91, .21]]) {
    b.box(x, 1.13, z, .87, .46, .52, 0x9b6244, 0, angle)
    for (const dx of [-.31, .31]) {
      b.box(x + dx * Math.cos(angle), 1.13, z + dx * Math.sin(angle), .06, .49, .55, iron, 0, angle)
    }
    b.box(x, 1.39, z, .27, .09, .075, iron, 0, angle)
    b.box(x + .64, .901, z - .28, .29, .01, .38, paper, 0, angle + .65)
  }
  // The lens has gone dark. Leave broken pieces under its original bracket.
  for (let i = 0; i < 7; i++) {
    b.box(-11 + .43 * Math.cos(i * 5), .921, 3.35 + .34 * Math.sin(i),
      .184, .045, .12, i % 2 ? 0xada891 : iron, 0, i)
  }
  charredSheets(b, -15.3)
}

// Two split sections of roof beneath the drifting smoke. These thin overlays
// follow the depot slope and leave the building's pickable shell intact.
function charredSheets(b: Batch, centre: number) {
  const depot = sites.find(site => site.id === 'depot')!
  const rise = 2.2 / depot.depth
  for (const sign of [-1, 1]) {
    const point = (x: number, distance: number, lift = 0): XYZ =>
      [centre + x, depot.height + .23 - distance * rise + lift, depot.z + sign * distance]
    for (let i = 0; i < 9; i++) {
      const start = (i - 4.5) * .35
      const length = 2.1 + .3 * Math.cos(i * 5) - Math.abs(start) * .69
      b.face([point(start, 0), point(start + .35, 0), point(start + .35, length),
        point(start, length * .82)], [0, 1, sign * rise], i % 2 ? 0x292625 : 0x171719)
      if (i % 3 === 0) b.beam(point(start, 0, .04), point(start + .31, length, .02), .113, 0x75503b)
      if (i > 1 && i < 7) b.beam(point(start, .24, .038), point(start + .075, length * .54, .047),
        .072, 0xc04919, .035, surface.lit)
    }
  }
}

// Warm emergency lanterns remain distinct from the gate's permanent lamps.
function emergency(b: Batch) {
  for (const x of [-15, -.5, 11]) {
    b.box(x, 1.21, 2.41, .32, .61, .32, iron)
    b.cylinder(x, 1.71, 2.41, .219, .41, 0xff5020, 'y', 8, .219, surface.lit)
    b.cylinder(x, 1.98, 2.41, .287, .14, iron, 'y', 8, .113)
  }
}

// The load in the doorway rides with the last wagon.
function loadedDoor(b: Batch, load: Carriage) {
  const x = lastWagonX
  for (const side of [-1, 1]) {
    const z = side * 1.46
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
      b.box(x, 2.61, z + side * .232, .075, 1.17, .08, iron)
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
    staff: prepare('platform-staff', winterFigures),
    abandoned: prepare('unclaimed-bags', abandonedBaggage),
    scorched: prepare('scorched-depot', b => charredSheets(b, 7.6)),
    emergency: prepare('emergency-lanterns', emergency),
  }
  const door = prepare('sliding-door', slidingDoor, true)
  const keys = Object.keys(pieces) as (keyof typeof pieces)[]
  let lights = -1
  return (run: Run, offset: number, cues: ReturnType<typeof stationCues>, reduced: boolean) => {
    const state = {
      ...platformState(run), staff: cues.staff, abandoned: cues.abandoned,
      scorched: cues.wear >= 2, emergency: cues.emergency,
    }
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
    door.position.x = offset + 2.16 * cues.door
    material.setArray4('walkers', platformActivity(run, reduced))
    return changed
  }
}
