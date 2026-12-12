/** @file Models the yard buildings, factory ruins and lamp fixtures. */

import type { BrokenWall, Site } from '../content/yard'
import { Batch, randomSequence, surface as mat, type XYZ } from './geometry'

const iron = 0x3a3835, snow = 0xc3ced8, trim = 0x554940, glass = 0xffc477
const platformLights = [-17, -11, -5, 1, 7]
export const lamps: XYZ[] = [
  ...platformLights.map((x): XYZ => [x, 3.42, 3.35]), [18.5, 4.1, 3.25], [7.5, 2.95, -17.35], [-12, 2.8, -22],
]

// Recessed glazing sits behind a snow sill and the iron bars of a tall sash.
function windowPane(b: Batch, x: number, y: number, z: number, side: number, light: number) {
  const offset = (depth: number) => z + side * depth
  b.box(x, y, z, 1.48, 1.68, .15, trim)
  b.box(x, y, offset(.08), 1.25, 1.43, .04, light ? glass : 0x27323a, light)
  for (const dx of [-.21, .21]) b.box(x + dx, y, offset(.12), .055, 1.45, .05, iron)
  for (const dy of [-.25, .25]) b.box(x, y + dy, offset(.13), 1.26, .06, .06, iron)
  b.box(x, y + .89, z, 1.73, .19, .29, 0x6a483d, mat.brick)
  b.box(x, y - .85, z, 1.59, .15, .41, 0x766a5e)
  b.box(x, y - .74, offset(.13), 1.51, .08, .18, snow)
}

function door(b: Batch, x: number, floor: number, z: number, side: number, width: number) {
  const y = floor + 1.18
  b.box(x, y, z, width + .27, 2.45, .18, 0x232023)
  b.box(x, y, z, width, 2.31, .22, 0x705543, mat.timber)
  for (const s of [-1, 1]) {
    const end = x + s * (width / 2 - .09)
    b.beam([end, y - .99, z + side * .14], [x, y + .99, z + side * .14], .09, 0x423a33)
    b.box(x, y + s, z + side * .15, width, .1, .1, iron)
  }
  b.box(x, y, z + side * .18, .092, 2.32, .09, iron)
  b.box(x, y + 1.29, z, width + .56, .12, .43, iron)
  // Narrow panes high above the loading doors break up the long lintel.
  b.box(x, y + 1.52, z, width, .31, .1, 0x242932)
  for (const dx of [-.25, 0, .25]) b.box(x + width * dx, y + 1.52, z, .074, .32, .18, trim)
}

function gable(b: Batch, site: Site, side: number, eave: number) {
  const { x, z, width: w, depth: d, height: h } = site
  const end = x + side * w / 2
  const r = d / 2
  b.face([[end, eave, z - r], [end, eave, z + r], [end, h, z]], [side, 0, 0], trim, mat.timber)
  b.box(end, eave - .08, z, .21, .16, d, iron)
  b.box(end, (h + eave) / 2 - .06, z, .22, h - eave, .18, iron)
  for (const sign of [-1, 1]) {
    b.beam([end, eave, z + sign * .78], [end, eave + .46, z + sign * r * .55], .11, iron, .24)
    b.box(end, eave / 2, z + sign * (r - .16), .27, eave, .35, 0x744e42, mat.brick)
  }
  // The short depot walls have a service entrance. Both sheds have louvres.
  if (site.id === 'depot') {
    b.box(end, 2.08, z, .15, 2.45, 1.78, iron)
    b.box(end + side * .09, 2.04, z, .05, 2.27, 1.55, trim, mat.timber)
    b.box(end, 3.29, z, .42, .11, 2, 0x928679)
  } else {
    b.box(end, eave - 1.12, z, .17, 1.21, 1.63, iron)
    for (let i = 0; i < 4; i++) b.box(end + side * .114, eave - 1.48 + i * .24, z,
      .16, .085, 1.38, 0x64584d)
    b.box(end, eave - 1.75, z, .44, .09, 1.84, snow)
  }
}

// Work in distances down the pitch. Every patch, seam and roof light follows
// the same incline as the sheet beneath it, including on the reverse slope.
function roofSlope(b: Batch, site: Site, side: number, random: () => number) {
  const { x, z, width: w, depth: d, height: h } = site
  const rise = 1.1
  const angle = Math.atan2(rise, d / 2)
  const c = Math.cos(angle), s = Math.sin(angle)
  const run = Math.hypot(d / 2, rise) + .36
  const width = w + .62
  const normal: XYZ = [0, c, side * s]
  const point = (dx: number, down: number, up: number): XYZ =>
    [x + dx, h - down * s + up * c, z + side * (down * c + up * s)]
  const panel = (dx: number, down: number, up: number, size: XYZ, color: number, kind = 0) =>
    b.box(...point(dx, down, up), ...size, color, kind, 0, side * angle)
  panel(0, run / 2, -.065, [width, .22, run], 0x433e3c)
  panel(0, run / 2, .08, [width, .07, run], snow, mat.roof)
  // Wind has scoured the ridge, revealing strips of old sheet metal.
  const count = Math.ceil(width / .89)
  const spacing = width / count
  for (let i = 0; i < count; i++) {
    const a = i * spacing - width / 2
    const end = a + spacing * (.16 + random() * .81)
    const streakLength = .12 + run * random() ** 2 * .91
    b.face([point(a, 0, .125), point(end, 0, .125),
      point(end, streakLength * .68, .125), point(a, streakLength, .125)], normal,
      random() < .4 ? 0x8c827c : 0x72747a, mat.roof)
    if (i % 2 === 0) panel(a, run / 2, .132, [.043, .048, run], 0x75797c)
  }
  panel(0, run, -.044, [width, .175, .16], iron)
  // Raised iron glazing illuminates the workshop benches. The warehouse
  // has a boarded repair on the same exposed pitch instead.
  if (site.id === 'workshop') {
    panel(-.68, 1.43, .16, [3.58, .22, 1.4], iron)
    // After both walls, the four roof bays light in sequence on both pitches.
    for (let i = 0; i < 4; i++) {
      panel(-.68 + (i - 1.5) * .84, 1.43, .275, [.84, .05, 1.17], glass, mat.workshop + 3 + i)
    }
    for (const dx of [-1, 0, 1]) panel(-.68 + dx * .84, 1.43, .31, [.08, .09, 1.22], iron)
    panel(-.68, 1.43, .33, [3.45, .06, .075], iron)
    panel(-.68, 2.09, .29, [3.65, .12, .21], snow)
  } else if (site.id === 'store' && side < 0) {
    panel(2.4, 1.85, .155, [2.78, .08, 1.78], 0x2a292c)
    for (const dx of [-1, 0, 1]) panel(2.4 + dx * .84, 1.85, .23, [.11, .13, 1.95], 0x886551)
    for (const dy of [-.7, .27, .61]) panel(2.42, 1.85 + dy, .32, [2.86, .087, .27], 0x756457)
  }
}

function loadingPlatform(b: Batch, x: number, z: number, w: number, d: number) {
  const front = z - d / 2
  b.box(x, .41, z - 1.2, w + 3, .82, d + 3.5, 0x635950, mat.brick)
  b.box(x, .85, z - 1.2, w + 3.12, .09, d + 3.6, 0x98989a)
  for (let i = 0; i < 6; i++) {
    b.box(x - w / 2 - 3.16 + i * .31, .07 + i * .07, z - 3, .34, .14 + i * .14, 2.2, 0xa39f99)
  }
  // The heavy coping stones and recessed joints read as one line from afar.
  for (let i = -8; i <= 8; i++) {
    b.box(x + i * 2, .78, front - 2.9, 1.95, .25, .42, i % 3 ? 0x968b7e : 0x786f69)
    b.box(x + i * 2 - .96, .39, front - 2.94, .14, .77, .23, iron)
  }
  const cover = front - 1.12
  b.box(x, 3.91, cover, w + .54, .16, 2.47, iron, 0, 0, -.12)
  b.box(x, 4.02, cover, w + .56, .065, 2.47, 0xafbbc7, mat.roof, 0, -.12)
  b.box(x, 3.65, front - 2.28, w + .59, .21, .15, trim)
  for (let i = 0; i <= 5; i++) {
    const px = x - 15 + i * 6
    const edge = front - 1.95
    b.box(px, 2.33, edge, .16, 2.93, .16, iron)
    b.box(px, 1.14, edge, .26, .52, .26, 0x484441)
    b.box(px, 3.7, cover, .16, .17, 2.47, iron, 0, 0, -.12)
    b.beam([px, 2.8, edge], [px, 3.73, front - .16], .116, iron)
    for (const s of [-1, 1]) {
      if (i + s >= 0 && i + s <= 5) b.beam([px, 2.67, edge], [px + s * 1.26, 3.62, edge], .14, iron)
    }
  }
}

/**
 * Add the gabled workshop, patched warehouse or covered freight platform.
 * The three models use the same site dimensions as camera framing and picks.
 */
export function warehouse(b: Batch, site: Site) {
  const { x, z, width: w, depth: d, height: h } = site
  const depot = site.id === 'depot'
  const floor = depot ? .895 : .2
  const eave = h - 1.1
  const wall = depot ? 0x968775 : site.id === 'workshop' ? 0x8d7e71 : 0x7f574b
  const random = randomSequence(w * 31 + x)
  if (depot) loadingPlatform(b, x, z, w, d)
  if (!depot) b.box(x, floor / 2, z, w + .24, floor, d + .24, iron)
  b.box(x, (eave + floor) / 2, z, w, eave - floor, d, wall, mat.brick)
  b.box(x, floor + .19, z, w + .12, .38, d + .12, 0x5d5552, mat.brick)
  for (const side of [-1, 1]) {
    gable(b, site, side, eave)
    roofSlope(b, site, side, random)
    const sideZ = z + side * d / 2
    const count = depot ? 5 : 2
    for (let i = 0; i < count; i++) {
      const px = x + (i - (count - 1) / 2) * 6
      const workshop = site.id === 'workshop'
      if (workshop && i === 1) windowPane(b, px - 1.04, floor + 1.64, sideZ, side, mat.workshop + 1)
      else door(b, px - 1, floor, sideZ, side, depot ? 2.8 : 2.15)
      // Only the caretaker's south window follows ordinary dusk lighting.
      const light = (side < 0 && i === 0) || (depot && i % 2 === 0)
        ? mat.switched : workshop ? mat.workshop + 2 * i : 0
      windowPane(b, px + 1.66, floor + 1.64, sideZ, side, light)
      if (i < count - 1) b.box(px + 2.84, (eave + floor) / 2, sideZ, .3, eave - floor, .32, 0x775042, mat.brick)
    }
    const pipe = x - w / 2 + .4
    b.cylinder(pipe, (eave + floor) / 2, sideZ + side * .21, .083, eave - floor, 0x524b46, 'y', 7)
  }
  b.box(x, h + .14, z, w + .75, .15, .26, 0x67696b)
  for (const dx of [-w * .36, w * .27]) {
    const cx = x + dx
    if (depot) {
      b.cylinder(cx, h + .13, z + .7, .19, 1.21, iron, 'y', 8)
      b.cylinder(cx, h + .66, z + .7, .26, .12, trim, 'y', 8)
    } else {
      b.box(cx, h - .18, z + .7, .53, 1.98, .51, 0x634436, mat.brick)
      b.box(cx, h + .69, z + .7, .66, .16, .64, iron)
      b.box(cx, h + .8, z + .7, .63, .07, .62, snow)
      b.box(cx, h + .84, z + .7, .32, .036, .28, 0x282425)
    }
  }
}

/** Add a fixed-size water tower to the batch, centred on the site's X and Z coordinates. */
export function waterTower(b: Batch, { x, z }: Site) {
  const dark = 0x44332e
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
  // A banded tank with unevenly oxidised plates, rust streaks and a
  // snow-capped conical lid. Each face spans one segment of the catwalk.
  b.cylinder(x, 6.78, z, 3.04, .27, dark, 'y', 24)
  b.cylinder(x, 6.12, z, 1.05, 1.19, 0x5e4439, 'y', 16, 2.11)
  const random = randomSequence(1942)
  const step = Math.PI / 12
  const rim = (angle: number, radius: number, y: number): XYZ =>
    [x + radius * Math.cos(angle), y, z + radius * Math.sin(angle)]
  for (let i = 0; i < 24; i++) {
    const a = i * step
    const next = a + step
    const normal: XYZ = [Math.cos(a + step / 2), 0, Math.sin(a + step / 2)]
    const plate = [0x9b8270, 0x918479, 0xa39b8d, 0x947968][Math.floor(random() * 4)]
    b.face([rim(a, 2.55, 6.86), rim(next, 2.55, 6.86), rim(next, 2.55, 10.51), rim(a, 2.55, 10.51)],
      normal, plate, mat.steel)
    for (const y of [8.52, 10.45]) {
      // Interpolate along the chord to keep the stain against the flat plate.
      const left = rim(a, 2.56, y), right = rim(next, 2.56, y)
      const stain = (t: number, drop: number): XYZ =>
        [left[0] + (right[0] - left[0]) * t, y - drop, left[2] + (right[2] - left[2]) * t]
      const start = random() * .66, width = .18 + random() * .16
      b.face([stain(start, 0), stain(start + width, 0), stain(start + width * .4, .18 + random() * 1.48)],
        normal, random() > .5 ? 0x745143 : 0x81604a)
    }
    b.beam(rim(a, 2.97, 6.88), rim(a, 2.97, 7.72), .061, iron)
    b.beam(rim(a, 2.97, 7.72), rim(next, 2.97, 7.72), .067, iron)
    if (i % 2 === 0) {
      b.beam(rim(a, 2.57, 7), rim(a, 2.57, 10.55), .059, 0x67493e)
      b.beam(rim(a, 2.76, 10.59), rim(a, .34, 11.34), .066, 0x655951)
    }
  }
  for (const y of [7.05, 7.47, 8.55, 10.1, 10.5]) b.cylinder(x, y, z, 2.61, .095, dark, 'y', 24)
  b.cylinder(x, 10.94, z, 2.8, .76, snow, 'y', 24, .38, mat.roof)
  b.cylinder(x, 11.46, z, .33, .42, dark)
  b.cylinder(x, 11.72, z, .46, .14, iron, 'y', 12, .12)
  for (const dx of [-.32, .32]) b.box(x + dx, 3.45, z - 2.66, .07, 6.9, .07, iron)
  for (let i = 1; i < 20; i++) b.box(x, i * .33, z - 2.66, .72, .049, .07, iron)
}

/** Place shaded pendant lamps and wall brackets at the shader's {@link lamps} positions. */
export function addLamps(b: Batch) {
  for (const [index, [x, y, z]] of lamps.entries()) {
    if (x === 18.5) {
      b.box(x, 2.71, 4.24, .145, 3.67, .145, iron)
      b.box(x, 4.52, 3.75, .145, .145, 1.19, iron)
      b.beam([x, 3.76, 4.24], [x, 4.5, 3.45], .097, iron)
    }
    b.box(x, y + .24, z, .08, .42, .08, iron)
    if (z < 0) b.box(x, y + .32, z + .2, .08, .08, .48, iron)
    b.cylinder(x, y + .08, z, .32, .16, iron, 'y', 8, .09)
    b.cylinder(x, y - .07, z, .155, .2, 0xffedb5, 'y', 8, .155, mat.bulb + index)
    b.cylinder(x, y - .21, z, .098, .08, iron, 'y', 8, .16)
  }
}

/**
 * Add a ruined factory centred at (x, z). Each bay spans four metres along X.
 * Damage opens a view of the road through broken piers. The seed varies the remaining walls and rubble.
 */
export function factory(b: Batch, x: number, z: number, bays: number, seed: number, damage?: BrokenWall) {
  const random = randomSequence(seed)
  const brick = 0x8c5344, stone = 0x655553, width = bays * 4
  // The eastern shed has an open aisle through both gables. Keep its
  // outside walls and trusses, but let the column emerge through a doorway.
  const passage = damage?.aisle
  b.box(x, passage ? -.086 : .09, z, width, .18, 10, 0x807d7a)
  for (const side of [-1, 1]) {
    const wall = z + side * 5
    for (let i = 0; i <= bays; i++) {
      const px = x - width / 2 + i * 4
      const broken = damage?.side === side && i >= damage.first && i <= damage.last
      const h = broken ? .6 + random() * 1.15 : random() < .32 ? 1 + random() * 4 : 7 + random()
      b.box(px, h / 2, wall, .9, h, .87, brick, mat.brick)
      b.box(px, h, wall, .94, .13, .92, snow)
      if (i === bays) continue
      const base = broken ? .22 + random() * .28 : .4 + random() * 2
      b.box(px + 2, base / 2, wall, 3.2, base, .5, brick, mat.brick)
      b.box(px + 2, base, wall, 3.2, .09, .53, snow)
      if (h > 6 && random() < .72) {
        b.box(px + 2, 6.2, wall, 3.4, 1.7, .5, brick, mat.brick)
        b.box(px + 2, 7.1, wall, 3.4, .14, .6, snow)
        for (const dx of [.52, 1.25, 2, 2.75, 3.48]) b.box(px + dx, (base + 5.4) / 2, wall, .095, 5.4 - base, .095, iron)
        for (const y of [2.4, 3.45, 4.45, 5.4]) b.box(px + 2, y, wall, 3.2, .09, .09, iron)
      } else {
        for (let j = 0; j < 5; j++) b.box(px + .68 + j * .63, base, wall, .63, random() * (broken ? .81 : 1.95), .53, brick, mat.brick)
      }
    }
  }
  for (const side of [-1, 1]) {
    const end = x + side * width / 2
    for (let i = -4; i < 5; i++) {
      const h = 1 + random() * 4.5
      if (passage && Math.abs(i) < 3) continue
      b.box(end, h / 2, z + i, .6, h, 1, brick, mat.brick)
      b.box(end, h, z + i, .61, .11, 1, snow)
    }
  }
  for (let i = 0; i <= bays; i++) {
    if (random() < .42 || (damage && i >= damage.first && i <= damage.last)) continue
    const px = x - width / 2 + i * 4
    b.box(px, 7, z, .21, .22, 10.65, iron)
    for (const s of [-1, 1]) {
      b.beam([px, 7, z + s * 5.3], [px, 9.1, z], .2, iron)
      for (let j = 0; j < 3; j++) b.beam([px, 7, z + s * (j + 1) * 1.4], [px, 9 - j * .55, z + s * j * 1.4], .11, iron)
    }
  }
  for (let i = 0; i < bays * 25; i++) {
    const r = .1 + random() * .65
    const px = x + (random() - .5) * (width + 4)
    const dz = (random() - .5) * 14
    const verge = passage && Math.abs(dz) < 2.8 ? Math.sign(dz) * (2.8 + Math.abs(dz) * .5) : dz
    b.box(px, r * .27, z + verge,
      r * 1.4, r * .7, r, [iron, brick, stone, snow][i % 4], 0, random() * 3, random() * .62)
  }
}
