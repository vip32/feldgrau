/** @file Places independently pooled hostile aircraft and synchronizes their passes with the yard lights. */

import type { Material } from '@babylonjs/core/Materials/material'
import type { Scene } from '@babylonjs/core/scene'
import { positions } from '../content/field'
import { rules, ticksPerSecond, type Run } from '../simulation/run'
import { Batch, surface, type XYZ } from './geometry'
import { clamp } from './view'

type Site = typeof positions[number]

/** Return a light's sweep angle in radians. A still frame keeps the beams clear of one another. */
export function sweep(site: Site, tick: number, still: boolean) {
  const centre = Math.atan2(site.z, -site.x)
  return centre + (still ? 0 : .55 * Math.sin(tick / ticksPerSecond * .83 + site.x))
}

/**
 * Sample a hostile pass in yard metres and radians, or return null outside its seven-second window.
 * Interceptions bank away from their marked crews. The still alternative holds a preview overhead.
 * Pass a mission tick to recover the aircraft position at release without rewinding the run.
 */
export function hostilePose(run: Run, index: number, still: boolean, tick = run.tick) {
  const raid = run.air
  if (!raid) return null
  const site = positions.find(s => s.id === raid.targets[index])
  const age = (tick - raid.impactTick) / ticksPerSecond
  if (!site || age < -rules.passLeadSeconds || age >= rules.flyoutSeconds) return null
  const covered = raid.covered.includes(site.id)
  const t = still ? 0 : age
  const turn = covered ? clamp((t + .7) / 1.4, 0, 1) : 0
  // Cross the far side from the left so the release clears the station header.
  // The aircraft flies ahead of the descending silhouette before the flash.
  const side = site.x < 0 && site.z < 0 ? -1 : 1
  const offset = index ? 1 : -1
  const lead = still ? 0 : side < 0 ? .55 : .9
  const x = site.x + side * (t + lead) * 20
  const z = site.z + offset * (2 + 3 * t + 9 * turn)
  const y = Math.max(10.2, site.height + 5.3) + index * 2.2 + t * t * .24 + turn * 2.3
  const yaw = Math.atan2(-offset * (3 + 9 * Math.sin(Math.PI * turn)), side * 20)
  const bank = offset * (.11 + .57 * Math.sin(Math.PI * turn))
  return { x, y, z, yaw, bank, age, covered, target: site.id }
}

/** Straight high wings, a glacier-blue glazed nose, broad red tips and stubby engine pods
 * distinguish these fictional miniatures from the green gull-winged support flight. */
export function airframe(twinTail: boolean): Batch {
  const b = new Batch()
  const lead = 0x383d43, grey = 0x626e71, stripe = 0xe9dabc, red = 0xba392d
  const steel = surface.steel
  b.cylinder(-1.86, .13, 0, .19, 5.55, grey, 'x', 12, .68, steel)
  b.cylinder(1.46, .13, 0, .68, 1.12, lead, 'x', 12, .65, steel)
  b.cylinder(2.52, .13, 0, .65, 1.01, grey, 'x', 12, .48, steel)
  b.cylinder(3.21, .13, 0, .48, .4, lead, 'x', 10, .16, 8)
  b.cylinder(1.26, .64, 0, .23, 1.42, lead, 'x', 10, .5, 8)
  b.cylinder(2.13, .64, 0, .5, .37, lead, 'x', 10, .18, 8)
  for (const x of [1.01, 1.55, 1.92]) b.cylinder(x, .64, 0, .36 + .19 * (x - 1), .07, lead, 'x', 10)
  const span = twinTail ? 5.9 : 6.7
  for (const side of [-1, 1]) {
    // Taper the outer panels to give the tips a raised leading edge and snow-white band.
    const point = (r: number, rear: boolean, lower = false): XYZ => {
      const t = r / span
      return [(rear ? -.89 + .42 * t : 1.69 - 1.51 * t), .38 + .29 * t - (lower ? .22 : 0), side * r]
    }
    const panels = [0, .44, .68, .75, .91, 1]
    for (let i = 1; i < panels.length; i++) {
      const a = panels[i - 1] * span, c = panels[i] * span
      const color = [lead, grey, lead, stripe, red, lead][i]
      for (const lower of [false, true]) {
        b.face([point(a, false, lower), point(c, false, lower), point(c, true, lower), point(a, true, lower)],
          [0, lower ? -1 : 1, 0], color, steel)
      }
      for (const rear of [false, true]) {
        b.face([point(a, rear), point(c, rear), point(c, rear, true), point(a, rear, true)],
          [rear ? -1 : 1, 0, 0], color)
      }
    }
    const z = side * 2.21
    b.cylinder(.59, .08, z, .25, 2.74, lead, 'x', 10, .52, steel)
    b.cylinder(2.04, .08, z, .53, .2, red, 'x', 10)
    b.cylinder(2.36, .08, z, .29, .45, lead, 'x', 10, .07)
    b.box(-3.87, .31, side * 1.17, 1.18, .16, 2.42, grey, steel, -side * .12)
    if (twinTail || side === 1) {
      const fin = twinTail ? 2.06 * side : 0
      b.beam([-3.56, .34, fin], [-4.31, 1.54, fin], .14, lead, 1.1, steel)
      b.box(-4.33, 1.54, fin, 1.01, .22, .17, red)
    }
  }
  return b
}

/** Build the shared three-blade silhouette for yard and archive animation. */
export function flightRotor() {
  const blades = new Batch()
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3
    const edge = (r: number): XYZ => [0, r * Math.cos(a), r * Math.sin(a)]
    blades.beam(edge(.18), edge(1.18), .133, 0x242526, .102)
    blades.beam(edge(1.18), edge(1.37), .115, 0xd7b985, .092)
  }
  return blades
}

/** Prepare two non-pickable aircraft using the existing airframe shader. Update reports a pose or visibility change. */
export function hostileFlight(scene: Scene, material: Material) {
  const blades = flightRotor()
  const models = [false, true].map(twin => {
    const body = airframe(twin).createMesh('hostileFlight', scene, material)
    body.unfreezeWorldMatrix()
    body.isPickable = false
    body.setEnabled(false)
    const rotors = [-1, 1].map(side => {
      const rotor = blades.createMesh('hostileRotor', scene, material)
      rotor.unfreezeWorldMatrix()
      rotor.isPickable = false
      rotor.parent = body
      rotor.position.set(2.23, .08, 2.21 * side)
      return rotor
    })
    return { body, rotors }
  })
  return (run: Run, still: boolean) => {
    let changed = false
    for (const [index, { body, rotors }] of models.entries()) {
      const pose = hostilePose(run, index, still)
      if (body.isEnabled() !== !!pose) {
        body.setEnabled(!!pose)
        changed = true
      }
      if (!pose || body.position.equalsToFloats(pose.x, pose.y, pose.z)) continue
      body.position.set(pose.x, pose.y, pose.z)
      body.rotation.set(pose.bank, pose.yaw, 0)
      for (const rotor of rotors) rotor.rotation.x = still ? 0 : run.tick * .67
      changed = true
    }
    return changed
  }
}
