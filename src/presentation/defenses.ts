/** @file Places signal posts on occupied sites and animates the approaching pairs in mission time. */

import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial'
import type { Scene } from '@babylonjs/core/scene'
import { groupPosition, positions, routes } from '../content/field'
import { mission } from '../content/mission'
import { rules, ticksPerSecond, type Post, type Run } from '../simulation/run'
import { Batch, surface } from './geometry'
import vertexSource from './approach.vert?raw'

const iron = 0x363739, wood = 0x785545, snow = 0xb7c4cc
// Stagger the walkers so neither silhouette hides the other at a quarter turn.
const stagger = -.14

// Booked freight appears beside the waiting porter, below the platform canopy.
function deliveredCases() {
  const b = new Batch()
  for (const [x, row] of [[-9.78, 0], [-8.49, 0], [-7.2, 0], [-9.78, 1], [-8.49, 1]]) {
    const y = 1.24 + row * .7, z = 2.84
    b.box(x, y, z, 1.24, .65, .93, 0x426c64, surface.timber)
    b.box(x, y + .285, z, 1.26, .105, .95, 0x729283)
    for (const side of [-.38, .38]) b.box(x + side, y, z, .13, .695, .98, 0xf2bc60)
    b.box(x, y + .08, z - .48, .33, .09, .05, iron)
  }
  return b
}

// Only grid sites need a free-standing shelter. Existing sites support a roof deck.
function shelter(b: Batch, x: number, z: number) {
  b.box(x, .16, z, 3.46, .32, 2.65, iron)
  b.box(x, 1.35, z, 3.08, 2.08, 2.36, wood, surface.timber)
  for (const side of [-1, 1]) {
    const end = z + side * 1.19
    b.box(x, 1.76, end, 2.55, .66, .08, iron)
    for (const dx of [-.85, 0, .85]) {
      b.box(x + dx, 1.76, end, .71, .47, .12, 0xe7a652, surface.switched)
      b.box(x + dx, 1.76, end, .044, .51, .14, iron)
    }
    b.box(x, 1.38, end, 2.71, .11, .38, iron)
    b.box(x + side * 1.56, 1.28, z, .13, 1.99, 1.07, 0x4e392d, surface.timber)
    for (const dx of [-1.46, 1.46]) b.box(x + dx, 1.36, end, .19, 2.07, .21, iron)
  }
  b.box(x, 2.45, z, 3.55, .21, 2.83, iron)
  b.box(x, 2.59, z, 3.63, .11, 2.9, snow, surface.roof)
}

type Site = typeof positions[number]

function deckHeight({ height, id }: Site) {
  // Fit the deck over the gable ridge, conical tank lid or shelter.
  return height ? height + (id === 'tower' ? .85 : .4) : 2.68
}

/** Return the top of an installed signal in yard metres for positioning its HUD marker. */
export function signalHeight(site: Site, upgrade: Post['upgrade']) {
  return deckHeight(site) + (upgrade === 'range' ? 3.97 : 2.13) + .57
}

function signal(site: Site, upgrade: Post['upgrade']) {
  const b = new Batch(), flash = new Batch()
  const { x, z, height } = site
  if (!height) shelter(b, x, z)
  const floor = deckHeight(site)
  for (const dx of [-1.12, 1.12]) {
    b.box(x + dx, floor - .5, z, .25, 1, 1.35, wood, surface.timber)
  }
  b.box(x, floor, z, 3.12, .25, 1.58, iron)
  b.box(x, floor + .15, z, 3.16, .08, 1.61, snow)
  const top = signalHeight(site, upgrade) - .57
  if (upgrade === 'range') {
    for (const side of [-1, 1]) {
      b.beam([x + side * 1.22, floor, z], [x, top - .38, z], .14, iron)
      b.box(x, floor + 1.58, z + side * .24, 1.8, .14, .14, iron)
    }
  }
  // A single lantern, a pair, or a tall lattice silhouette. Each briefly lights
  // a larger amber lens when the simulation reports an automatic action.
  for (const dx of upgrade === 'capacity' ? [-.86, .86] : [0]) {
    const p = x + dx
    b.cylinder(p, floor + .28, z, .35, .21, iron, 'y', 8, .26)
    b.cylinder(p, (floor + top) / 2, z, .17, top - floor, iron, 'y', 8, .11)
    b.box(p, top - .76, z, .46, .65, .43, 0x9e472a)
    b.box(p, top - .72, z, .48, .17, .45, 0xe5d6b5)
    b.cylinder(p, top - .33, z, .47, .16, iron, 'y', 8)
    b.cylinder(p, top, z, .29, .51, 0xe99736, 'y', 8, .29, surface.lit)
    for (const a of [-.22, .22]) {
      for (const c of [-.22, .22]) b.box(p + a, top, z + c, .066, .55, .066, iron)
    }
    b.cylinder(p, top + .38, z, .49, .25, iron, 'y', 8, .18)
    b.cylinder(p, top + .52, z, .25, .09, snow, 'y', 8, .09)
    flash.cylinder(p, top, z, .48, .55, 0xffec94, 'y', 8, .48, surface.lit)
    flash.box(p, top - .76, z, .5, .65, .47, 0xffaf3f, surface.lit)
  }
  return { b, flash }
}

// One padded jacket and one long wool coat with raised collars and earflap hats.
// The fourth paint component marks each limb for the walking shader.
function walkers() {
  const b = new Batch()
  const leather = 0x312829, felt = 0x453e39
  for (const side of [-1, 1]) {
    const x = side * stagger, z = side * .68
    const jacket = side === 1
    const cloth = jacket ? 0xb8945e : 0x88664f
    const hem = jacket ? .76 : .48
    b.cylinder(x, .009, z, .39, .012, 0x5c5b61, 'y', 10, .39, 3)
    for (const sign of [-1, 1]) {
      const leg = z + sign * .146, arm = z + sign * .32
      b.box(x + .055, .097, leg, .34, .15, .19, leather, sign)
      b.cylinder(x, .266, leg, .105, .29, leather, 'y', 7, .116, sign)
      b.cylinder(x, .61, leg, .132, .5, 0x75634d, 'y', 7, .117, sign)
      b.cylinder(x + .067, 1.24, arm, .109, .41, cloth, 'y', 7, .131, 2 * sign)
      b.box(x + .142, 1.02, arm, .187, .35, .199, cloth, 2 * sign, Math.PI / 2, .53)
      b.box(x + .23, .846, arm, .185, .19, .167, leather, 2 * sign)
      b.box(x + .14, 1.64, z + sign * .136, .208, .21, .078, felt)
    }
    b.cylinder(x, (1 + hem) / 2, z, jacket ? .26 : .334, 1 - hem, cloth, 'y', 8, .23)
    b.cylinder(x + .046, 1.24, z, .23, .49, cloth, 'y', 8, .28)
    b.cylinder(x + .035, 1.01, z, .247, .093, leather, 'y', 8)
    b.cylinder(x + .09, 1.465, z, .254, .119, 0xb8ab97, 'y', 8, .17)
    b.cylinder(x + .14, 1.62, z, .142, .197, 0xbc8e67, 'y', 8)
    b.cylinder(x + .143, 1.55, z, .212, .142, jacket ? 0x59483c : 0xa18456, 'y', 8, .181)
    b.cylinder(x + .14, 1.757, z, .198, .168, felt, 'y', 8, .163)
    b.box(x + .312, 1.757, z, .064, .14, .25, 0x81776a)
  }
  return b
}

/**
 * Prepare unpickable mesh pools for the playtest. Update before checking the
 * scene cache. The return value reports visible changes, including paused orders.
 */
export function defenses(scene: Scene, yard: ShaderMaterial) {
  function prepare(b: Batch, name: string, material = yard) {
    const mesh = b.createMesh(name, scene, material)
    mesh.isPickable = false
    mesh.setEnabled(false)
    return mesh
  }
  const cargo = prepare(deliveredCases(), 'deliveredCases')
  const posts = positions.map(site => {
    const models = ([null, 'capacity', 'range'] as const).map(upgrade => {
      const { b, flash } = signal(site, upgrade)
      return { upgrade, post: prepare(b, 'signal'), flash: prepare(flash, 'signalLight') }
    })
    return { id: site.id, models }
  })
  const material = new ShaderMaterial('walkers', scene, {
    vertexSource,
    fragmentSource: 'precision highp float; varying vec3 color; void main() { gl_FragColor = vec4(color, 1.); }',
  }, {
    attributes: ['position', 'normal', 'paint'],
    uniforms: ['worldViewProjection', 'world', 'dusk', 'stride', 'stagger'],
  })
  material.setFloat('stagger', stagger)
  const pair = prepare(walkers(), 'pair', material)
  // The lanes share a spawn clock and all groups finish before the next wave.
  const spacing = Math.min(...mission.waves.map(w => w.intervalSeconds))
  const pairs = Array.from({ length: Math.ceil(rules.travelSeconds / spacing) }, (_, i) => {
    const mesh = i === 0 ? pair : pair.clone('pair')
    mesh.unfreezeWorldMatrix()
    return mesh
  })

  let lastTick = -1
  function update(run: Run, dusk: number) {
    const delivered = run.delivery === 'arrived'
    let changed = cargo.isEnabled() !== delivered
    if (changed) cargo.setEnabled(delivered)
    for (const { id, models } of posts) {
      const post = run.posts.find(p => p.id === id)
      for (const model of models) {
        const active = !!post && model.upgrade === post.upgrade
        const lit = active && run.tick - post.lastAction < .25 * ticksPerSecond
        if (active !== model.post.isEnabled() || lit !== model.flash.isEnabled()) {
          model.post.setEnabled(active)
          model.flash.setEnabled(lit)
          changed = true
        }
      }
    }
    pairs.forEach((mesh, i) => {
      const group = run.groups[i]
      if (mesh.isEnabled() !== !!group) {
        mesh.setEnabled(!!group)
        changed = true
      }
      if (!group) return
      const { x, z } = groupPosition(group)
      const route = routes[group.lane]
      const segment = Math.min(Math.floor(group.progress * (route.length - 1)), route.length - 2)
      const from = route[segment], to = route[segment + 1]
      mesh.rotation.y = Math.atan2(from.z - to.z, to.x - from.x)
      mesh.position.set(x, 0, z)
      if (lastTick !== run.tick) changed = true
    })
    lastTick = run.tick
    material.setFloat('stride', run.tick * 9.5 / ticksPerSecond).setFloat('dusk', dusk)
    return changed
  }
  return { update, ready: material.forceCompilationAsync(pair) }
}
