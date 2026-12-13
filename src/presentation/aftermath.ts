/** @file Layers persistent roof damage, broken glazing and road debris over the unchanged yard. */

import type { Material } from '@babylonjs/core/Materials/material'
import type { Scene } from '@babylonjs/core/scene'
import { sites, type Site } from '../content/yard'
import type { Run } from '../simulation/run'
import { Batch, type XYZ } from './geometry'
import { yardDebris } from './yardDebris'

/** Return the visible impact pocket in yard metres, clear of the crew deck and roof ridge. */
export function impactPocket(scar: Run['scars'][number]) {
  const site = sites.find(s => s.id === scar.site)
  if (!site) return { x: scar.x, y: 0, z: scar.z }
  if (site.id === 'tower') return { x: site.x + 1.17, y: 10.96, z: site.z - 1.9 }
  return { x: site.x + (site.id === 'depot' ? 7.66 : 4.66), y: site.height - .39, z: site.z - .28 * site.depth }
}

function brokenRoof(site: Site) {
  const b = new Batch()
  const { x, y, z } = impactPocket({ x: site.x, z: site.z, tick: 0, site: site.id })
  if (site.id === 'tower') {
    // Loose sheets on the sloping cover of the tank, just outside the new platform.
    for (let i = 0; i < 6; i++) {
      b.box(x + i * .24 - .68, y + .09 - i * .048, z, .29, .13, 1 + .21 * (i % 3),
        i % 2 ? 0x27201f : 0x4f3932, 0, .45, -.31)
    }
    return b
  }
  // Match the common 1.1-metre rise of both pitches. Layer scorched fragments and
  // exposed spars on the snow, without changing collision or the pickable geometry.
  const incline = 2.2 / site.depth
  const point = (dx: number, dz: number, up: number): XYZ =>
    [x + dx, site.height + .19 - (site.z - z - dz) * incline + up, z + dz]
  const normal: XYZ = [0, 1, -incline]
  for (let i = 0; i < 9; i++) {
    const dx = (i - 4.5) * .32
    const a = Math.sin(i * 5.3) * .36, c = Math.cos(i * 4.7) * .31
    b.face([point(dx, a - 1.05, 0), point(dx + .32, c - .96, 0),
      point(dx + .32, 1.17 + a, 0), point(dx, 1.14 + c, 0)], normal, i % 3 ? 0x312522 : 0x100f10)
    if (i % 3 === 1) b.beam(point(dx, -1.03, .05), point(dx + a, .99, .15), .14, 0x6a4839)
    b.face([point(dx, a - .7, .05), point(dx + .29, -.74, .05),
      point(dx + .26, c + .08, .42)], normal, i % 2 ? 0x86664c : 0x53453e)
  }
  // Place shards above the dark hollow, behind the original iron window bars.
  for (const side of [-1, 1]) {
    const pane = site.z + side * (site.depth / 2 + .111)
    const h = site.id === 'depot' ? 2.535 : 1.84
    b.box(x, h, pane, 1.25, 1.43, .013, 0x171719)
    for (const sign of [-1, 1]) {
      const px = x + sign * .61, py = h + sign * .713, pz = pane + side * .016
      b.face([[px, py, pz], [px - sign * .59, py, pz], [px, py - sign * .72, pz]],
        [0, 0, side], 0x84949b)
      b.beam([x + sign * .11, h - .57, pz], [px, h + .42, pz], .058, 0x644940)
    }
  }
  return b
}

/** Prepare non-pickable building and road overlays. Updates report changes, including a clean retry. */
export function aftermath(scene: Scene, material: Material) {
  const debris = yardDebris(scene, material)
  const patches = sites.map(site => {
    const mesh = brokenRoof(site).createMesh('damage-' + site.id, scene, material)
    mesh.isPickable = false
    mesh.setEnabled(false)
    return { mesh, site }
  })
  return (run: Run) => {
    let changed = debris(run)
    for (const { mesh, site } of patches) {
      // Reinstating a crew restores the post. Broken glass still records the incident.
      const visible = run.scars.some(hit => hit.site === site.id && hit.tick <= run.tick)
        || run.moments.some(item => item.id === site.id && item.kind === 'damage' && item.tick <= run.tick)
      if (mesh.isEnabled() === visible) continue
      mesh.setEnabled(visible)
      changed = true
    }
    return changed
  }
}
