/** @file Models the yard buildings, factory ruins and lamp fixtures. */

import type { Site } from '../content/yard'
import { Batch, randomSequence, surface as mat, type XYZ } from './geometry'

const iron = 0x3a3835, snow = 0xc3ced8, trim = 0x554940, glass = 0xffc477
const platformLights = [-17, -11, -5, 1, 7]
export const lamps: XYZ[] = [
  ...platformLights.map((x): XYZ => [x, 3.42, 3.35]), [7.5, 2.95, -17.35], [-12, 2.8, -22],
]

function windowPane(b: Batch, x: number, y: number, z: number, lit: boolean) {
  b.box(x, y, z, 1.17, 1.34, .12, trim)
  b.box(x, y, z, 1, 1.16, .15, lit ? glass : 0x253039, lit ? mat.lit : 0)
  for (const dx of [-.16, .16]) b.box(x + dx, y, z, .054, 1.22, .17, iron)
  b.box(x, y + .14, z, 1.04, .065, .17, iron)
  b.box(x, y - .69, z, 1.32, .09, .3, snow)
}

function door(b: Batch, x: number, y: number, z: number, width: number) {
  b.box(x, y + 1.21, z, width + .22, 2.56, .16, 0x211e1d)
  b.box(x, y + 1.17, z, width, 2.34, .19, 0x695241, mat.timber)
  for (const s of [-1, 1]) {
    const end = x + s * width / 2
    b.beam([end, y + .18, z], [x, y + 2.19, z], .105, iron, .25)
    b.box(x, y + 1.15 + s * 1.04, z, width, .095, .245, iron)
  }
  b.box(x, y + 1.15, z, .095, 2.32, .25, iron)
}

/**
 * Add a gabled shed sized to the site. The depot also gets a raised loading
 * platform, steps and a canopy facing the tracks.
 */
export function warehouse(b: Batch, site: Site) {
  const { x, z, width: w, depth: d, height: h } = site
  const depot = site.id === 'depot'
  const floor = depot ? .86 : .2
  const eave = h - 1.1
  const front = z - d / 2
  const wall = depot ? 0x817563 : 0x72685e
  if (depot) {
    b.box(x, .41, z - 1.2, w + 3, .82, d + 3.5, 0x635950, mat.brick)
    b.box(x, .85, z - 1.2, w + 3.12, .09, d + 3.6, 0x98989a)
    for (let i = 0; i < 6; i++) {
      b.box(x - w / 2 - 3.16 + i * .31, .07 + i * .07, z - 3, .34, .14 + i * .14, 2.2, 0xa39f99)
    }
  }
  b.box(x, floor / 2, z, w + .24, floor, d + .24, iron)
  b.box(x, (eave + floor) / 2, z, w, eave - floor, d, wall, mat.brick)
  for (const s of [-1, 1]) {
    const end = x + s * w / 2
    b.face([[end, eave, front], [end, eave, front + d], [end, h, z]], [s, 0, 0], wall, mat.timber)
    b.box(end, eave - 1.17, z, .2, .8, 1.1, 0x212329)
    for (const side of [-1, 1]) b.box(end, eave / 2, z + side * (d / 2 - .15), .22, eave, .35, trim)
    const length = Math.hypot(d / 2, h - eave) + .43
    const tilt = s * Math.atan2(h - eave, d / 2)
    b.box(x, (eave + h) / 2 - .07, z + s * (d / 4 + .12), w + .7, .23, length, iron, 0, 0, tilt)
    b.box(x, (eave + h) / 2 + .046, z + s * (d / 4 + .12), w + .7, .08, length, snow, mat.roof, 0, tilt)
    const sideZ = z + s * d / 2
    const count = depot ? 5 : 2
    for (let i = 0; i < count; i++) {
      const px = x + (i - (count - 1) / 2) * 6
      door(b, px - 1, floor, sideZ, depot ? 2.8 : 2.15)
      windowPane(b, px + 1.66, floor + 1.75, sideZ, (s < 0 && i === 0) || (depot && i % 2 === 0))
      b.box(px + 2.75, (eave + floor) / 2, sideZ, .24, eave - floor, .29, trim)
    }
  }
  b.box(x, h + .14, z, w + .8, .15, .26, 0x777677)
  for (const dx of [-w * .36, w * .27]) {
    b.box(x + dx, h - .18, z + .7, .53, 1.98, .51, 0x634436, mat.brick)
    b.box(x + dx, h + .8, z + .7, .66, .16, .64, iron)
    b.box(x + dx, h + .9, z + .7, .63, .07, .62, snow)
  }
  if (depot) {
    b.box(x, 4.12, front - .99, w + .5, .15, 2.32, iron, 0, 0, -.12)
    b.box(x, 4.21, front - .99, w + .5, .06, 2.32, snow, mat.roof, 0, -.12)
    for (let i = 0; i <= 5; i++) {
      const px = x - 15 + i * 6
      b.box(px, 2.42, front - 1.88, .16, 3.2, .16, iron)
      for (const s of [-1, 1]) b.beam([px, 2.9, front - 1.88], [px + s, 3.9, front - 1.88], .12, iron)
    }
  }
}

/** Add a fixed-size water tower to the batch, centred on the site's X and Z coordinates. */
export function waterTower(b: Batch, { x, z }: Site) {
  const dark = 0x44332e, tank = 0x9a7160
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4
    function leg(y: number, angle: number): XYZ {
      const r = 2.52 - y * .081
      return [x + r * Math.cos(angle), y, z + r * Math.sin(angle)]
    }
    const [px, , pz] = leg(0, a)
    b.box(px, .32, pz, .69, .64, .69, 0x68676a)
    b.beam(leg(.35, a), leg(6.78, a), .32, dark)
    for (const y of [1, 3.8]) {
      b.beam(leg(y, a), leg(y + 2.8, a + Math.PI / 4), .11, iron)
      b.beam(leg(y, a), leg(y + 2.8, a - Math.PI / 4), .11, iron)
    }
  }
  b.cylinder(x, 3.5, z, .52, 7, iron)
  b.cylinder(x, 6.78, z, 3.04, .27, dark, 'y', 24)
  b.cylinder(x, 8.67, z, 2.55, 3.72, tank, 'y', 24, 2.55, mat.timber)
  for (const y of [7.12, 7.47, 8.55, 10.1, 10.5]) b.cylinder(x, y, z, 2.61, .095, dark, 'y', 24)
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, c = Math.cos(a), s = Math.sin(a)
    const point = (angle: number): XYZ => [x + 2.97 * Math.cos(angle), 7.63, z + 2.97 * Math.sin(angle)]
    b.beam([x + c * 2.97, 6.88, z + s * 2.97], point(a), .056, iron)
    b.beam(point(a), point(a + Math.PI / 12), .06, iron)
    if (i % 3 === 0) b.beam([x + c * 2.57, 7, z + s * 2.57], [x + c * 2.57, 10.55, z + s * 2.57], .068, dark)
  }
  b.cylinder(x, 10.9, z, 2.8, .76, snow, 'y', 24, .38, mat.roof)
  b.cylinder(x, 11.45, z, .46, .42, dark)
  for (const dx of [-.32, .32]) b.box(x + dx, 3.45, z - 2.66, .07, 6.9, .07, iron)
  for (let i = 1; i < 20; i++) b.box(x, i * .33, z - 2.66, .72, .049, .07, iron)
}

/** Add fixtures to the batch at the same {@link lamps} positions the shader uses for lighting. */
export function addLamps(b: Batch) {
  for (const [x, y, z] of lamps) {
    b.box(x, y + .34, z, .08, .72, .08, iron)
    if (z < 0) b.box(x, y + .44, z + .2, .08, .08, .48, iron)
    b.cylinder(x, y + .08, z, .32, .16, iron, 'y', 8, .09)
    b.cylinder(x, y - .07, z, .155, .2, 0xffedb5, 'y', 8, .155, mat.lit)
  }
}

/**
 * Add a ruined factory centred at (x, z). Each bay spans four metres along X.
 * The seed determines which walls and trusses survive and where the rubble lies.
 */
export function factory(b: Batch, x: number, z: number, bays: number, seed: number) {
  const random = randomSequence(seed)
  const brick = 0x8c5344, stone = 0x655553, width = bays * 4
  b.box(x, .09, z, width, .18, 10, 0x807d7a)
  for (const side of [-1, 1]) {
    const wall = z + side * 5
    for (let i = 0; i <= bays; i++) {
      const px = x - width / 2 + i * 4
      const h = random() < .32 ? 1 + random() * 4 : 7 + random()
      b.box(px, h / 2, wall, .9, h, .87, brick, mat.brick)
      b.box(px, h, wall, .94, .13, .92, snow)
      if (i === bays) continue
      const base = .4 + random() * 2
      b.box(px + 2, base / 2, wall, 3.2, base, .5, brick, mat.brick)
      b.box(px + 2, base, wall, 3.2, .09, .53, snow)
      if (h > 6 && random() < .72) {
        b.box(px + 2, 6.2, wall, 3.4, 1.7, .5, brick, mat.brick)
        b.box(px + 2, 7.1, wall, 3.4, .14, .6, snow)
        for (const dx of [.52, 1.25, 2, 2.75, 3.48]) b.box(px + dx, (base + 5.4) / 2, wall, .095, 5.4 - base, .095, iron)
        for (const y of [2.4, 3.45, 4.45, 5.4]) b.box(px + 2, y, wall, 3.2, .09, .09, iron)
      } else {
        for (let j = 0; j < 5; j++) b.box(px + .68 + j * .63, base, wall, .63, random() * 1.95, .53, brick, mat.brick)
      }
    }
  }
  for (const side of [-1, 1]) {
    const end = x + side * width / 2
    for (let i = -4; i < 5; i++) {
      const h = 1 + random() * 4.5
      b.box(end, h / 2, z + i, .6, h, 1, brick, mat.brick)
      b.box(end, h, z + i, .61, .11, 1, snow)
    }
  }
  for (let i = 0; i <= bays; i++) {
    if (random() < .42) continue
    const px = x - width / 2 + i * 4
    b.box(px, 7, z, .21, .22, 10.65, iron)
    for (const s of [-1, 1]) {
      b.beam([px, 7, z + s * 5.3], [px, 9.1, z], .2, iron)
      for (let j = 0; j < 3; j++) b.beam([px, 7, z + s * (j + 1) * 1.4], [px, 9 - j * .55, z + s * j * 1.4], .11, iron)
    }
  }
  for (let i = 0; i < bays * 25; i++) {
    const r = .1 + random() * .65
    b.box(x + (random() - .5) * (width + 4), r * .27, z + (random() - .5) * 14,
      r * 1.4, r * .7, r, [iron, brick, stone, snow][i % 4], 0, random() * 3, random() * .62)
  }
}
