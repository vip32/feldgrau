/** @file Lays out the industrial district and small props around the tracks. */

import { Batch, randomSequence, surface as mat, type XYZ } from './geometry'
import { addLamps, factory } from './buildings'

function telegraph(b: Batch, z: number) {
  const wood = 0x4c3b32
  for (let x = -54; x <= 54; x += 18) {
    b.cylinder(x, 2.98, z, .14, 6, wood, 'y', 7, .093)
    b.box(x, 5.7, z, .16, .15, 2.04, wood)
    for (const side of [-.8, -.37, .37, .8]) {
      b.cylinder(x, 5.9, z + side, .073, .33, wood, 'y', 6)
      if (x === 54 || Math.abs(side) < .4) continue
      const cable = (i: number): XYZ => [x + 18 * i / 8, 6 - .73 * Math.sin(Math.PI * i / 8), z + side]
      for (let i = 0; i < 8; i++) b.beam(cable(i), cable(i + 1), .035, 0x28272a)
    }
  }
}

function tree(b: Batch, x: number, z: number, seed: number) {
  const random = randomSequence(seed)
  const trunk = 0x44342d
  const h = 3 + random() * 3.2
  b.cylinder(x, h / 2, z, .18, h, trunk, 'y', 7, .043)
  for (let i = 0; i < 11; i++) {
    const t = i * 2.4, y = (.32 + random() * .54) * h
    const u = Math.cos(t), v = Math.sin(t)
    const end: XYZ = [x + u * 1.37, y + 1.6, z + v * 1.37]
    b.beam([x, y, z], end, .074, trunk)
    for (const s of [-1, 1]) {
      b.beam(end, [end[0] + u * .59 + s * .47, y + 2.12 + random(), end[2] + v * .72], .04, trunk)
    }
  }
}

/**
 * Add the fixed scenery to a single batch. Seeded placement keeps ruins,
 * trees, freight and debris in the same positions across scene loads.
 */
export function district(b: Batch) {
  const random = randomSequence(519)
  const stack = (x: number, z: number, height: number) => {
    b.cylinder(x, height / 2, z, 1.26, height, 0x89503c, 'y', 16, .84, mat.brick)
    for (let i = 1; i < 6; i++) b.cylinder(x, height * i / 6, z, 1.29 - .07 * i, .105, 0x342c28, 'y', 16)
    b.cylinder(x, height, z, .94, .24, 0x463326, 'y', 16)
    b.cylinder(x, height + .14, z, .65, .05, 0x171719, 'y', 16)
  }
  factory(b, 10, 23, 8, 223)
  factory(b, -28, 26, 6, 43)
  factory(b, 41, 12, 4, 101)
  factory(b, 40, -8, 4, 499)
  factory(b, 17, -33, 6, 318)
  factory(b, -22, -36, 5, 789)
  factory(b, -44, -15, 5, 94)
  factory(b, -44, 8, 5, 404)
  factory(b, 4, 46, 9, 15)
  stack(21, 17.45, 13)
  stack(-25, 27, 16)
  stack(31, -30, 11)
  telegraph(b, -6.25)
  telegraph(b, 11.6)
  addLamps(b)

  for (const [x, z] of [[-23, 9], [-31, 16], [-5, 17], [22, -13], [14, -23], [-23, -15],
    [-25, -19], [33, 3], [35, 18], [-3, -28], [5, 34], [18, 30], [-33, -10]]) {
    tree(b, x, z, Math.round(random() * 10240))
  }
  // Railway stores on the platform and in the two courtyards.
  for (const [x, z, floor] of [[-18, 3.9, .88], [-8, 4, .88], [4, 4.2, .88], [-16, 11, 0],
    [17.6, -13, 0], [3, -15, 0], [-9, -15, 0], [-23, 4.6, 0], [19, 7, 0], [-12, 18, 0],
    [9, 11.7, 0], [-32, -6, 0], [32, -19, 0], [-2, -24, 0], [1, 16.4, 0]]) {
    for (let i = 0; i < 4; i++) {
      const px = x + (i % 3) * .94, y = floor + Math.floor(i / 3) * .95
      const pz = z + random() * .19
      b.box(px, y + .47, pz, .9, .94, .92, 0x876646, mat.timber)
      for (const dx of [-.32, .32]) b.box(px + dx, y + .47, pz, .067, .957, .95, 0x453931)
      if (!floor) b.box(px, y + .965, pz, .87, .04, .91, 0xa9b8bf)
    }
    for (let i = 0; i < 3; i++) {
      const px = x - 1 - i * .76
      b.cylinder(px, floor + .51, z, .36, 1.02, 0x5b4941)
      for (const y of [.23, .79]) b.cylinder(px, floor + y, z, .38, .054, 0x282424)
    }
  }
  for (const [x, z] of [[-14, 12], [13, -10], [-31, -8], [-12, -25], [2, -30], [20, 15], [25, -22]]) {
    for (let i = 0; i < 10; i++) b.box(x + Math.floor(i / 3) * .12, .17 + Math.floor(i / 3) * .32,
      z + (i % 3) * .54, 4.33 + random(), .29, .51, i >= 7 ? 0x979490 : 0x574331)
  }
  for (let i = 0; i < 510; i++) {
    const x = random() * 94 - 47, z = (random() * 30 + 7) * (i % 2 ? 1 : -1)
    const size = .05 + random() * .2
    b.box(x, size * .29, z, size * 1.43, size * .54, size, i % 2 ? 0x67554a : 0x595555, 0, random() * 3)
  }
}
