/** @file Builds the unarmed flying miniatures for the elevated rail yard scene. */

import type { Material } from '@babylonjs/core/Materials/material'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import { Batch, surface, type XYZ } from './geometry'

const charcoal = 0x252a2c, seam = 0x353d40, slate = 0x525e60, green = 0x60695e
const rim = 0xa2adaa, underside = 0x8c9898, glass = 8
type Oval = [x: number, y: number, height: number, width: number, color: number]
type WingSection = [span: number, y: number, front: number, back: number, thickness: number, color: number]

// Connect consecutive outlines. Each strip has its own flat normal so that
// the bevels catch the sky even when the miniature is only a few pixels wide.
function strip(b: Batch, a: XYZ[], c: XYZ[], colors: number[], kind: number = surface.steel) {
  for (let i = 0; i < a.length - 1; i++) {
    const origin = new Vector3(...a[i])
    const u = new Vector3(...a[i + 1]).subtract(origin)
    const v = new Vector3(...c[i]).subtract(origin)
    const normal = Vector3.Cross(u, v).normalize().asArray() as XYZ
    b.face([a[i], a[i + 1], c[i + 1], c[i]], normal, colors[i], kind)
  }
}

// Elliptical sections, with one colour per band along the length.
function shell(b: Batch, z: number, bands: Oval[]) {
  let previous: XYZ[] = []
  for (const [x, y, height, width, color] of bands) {
    const ring = Array.from({ length: 13 }, (_, i): XYZ => {
      const angle = i * Math.PI / 6
      return [x, y + height * Math.cos(angle), z + width * Math.sin(angle)]
    })
    if (!previous.length) b.face(ring.slice(0, -1), [-1, 0, 0], color)
    else {
      const paint = Array<number>(12).fill(color)
      if (z === 0) paint.fill(underside, 4, 8)
      strip(b, previous, ring, paint)
    }
    previous = ring
  }
  b.face(previous.slice(0, -1), [1, 0, 0], seam)
}

function canopy(b: Batch) {
  let previous: XYZ[] = []
  for (const [x, height, width] of [
    [-2.04, .26, .36], [-1.57, .81, .47], [-1.13, .87, .48], [-.56, .87, .48],
    [-.12, .84, .48], [.49, .78, .45], [.94, .64, .4], [1.32, .19, .28],
  ]) {
    const frame = [-1, -.86, -.54, .54, .86, 1].map((fraction, i): XYZ =>
      [x, .36 + height * [0, .74, 1, 1, .74, 0][i], width * fraction])
    if (previous.length) {
      strip(b, previous, frame, [0x526576, 0x93adba, 0xc3d1d2, 0x93adba, 0x526576], glass)
      for (const i of [0, 2, 3, 5]) b.beam(previous[i], frame[i], .058, seam)
    }
    for (let i = 1; i < frame.length; i++) b.beam(frame[i - 1], frame[i], .072, charcoal)
    previous = frame
  }
}

// The dipped wing roots and slim, upturned tips define the silhouette.
// Both wings and the smaller tail surfaces use the same faceted profile.
function wing(b: Batch, side: number, bands: WingSection[]) {
  let previous: XYZ[] = []
  for (const [span, y, front, back, thickness, color] of bands) {
    const point = (t: number, h: number): XYZ => [front + (back - front) * t, y + h * thickness, span * side]
    const section = [point(0, 0), point(.045, .58), point(.32, 1), point(.79, .37), point(.81, .34),
      point(1, 0), point(.97, -.21), point(.33, -.62), point(.065, -.55), point(0, 0)]
    if (previous.length) {
      const paint = [rim, color, color, seam, slate, seam, underside, underside, slate]
      if (side > 0) strip(b, section, previous, paint)
      else strip(b, previous, section, paint)
    }
    previous = section
  }
  b.face(previous.slice(0, -1), [0, 0, side], seam)
}

function tail(b: Batch) {
  const edge = [[3.02, .35], [3.8, .91], [4.23, 1.77], [4.52, 1.93],
    [4.87, 1.91], [5.05, 1.7], [5.16, .24], [5.03, .04], [3.15, .12]]
  const outline = (side: number) => edge.map(([x, y]): XYZ => [x, y, side * .075])
  const left = outline(-1), right = outline(1)
  strip(b, right, left, [rim, rim, rim, slate, slate, seam, seam, seam])
  for (const side of [-1, 1]) {
    const face = outline(side)
    const normal: XYZ = [0, 0, side]
    b.face([face[0], face[1], face[5], face[6], face[7], face[8]], normal, green)
    b.face(face.slice(1, 6), normal, slate)
    b.beam([4.76, 1.9, side * .08], [4.84, .23, side * .08], .047, seam)
    wing(b, side, [[0, .28, 3.2, 4.93, .12, slate], [1.72, .29, 3.83, 5, .08, green],
      [2.05, .3, 4.04, 4.87, .06, slate], [2.13, .3, 4.22, 4.7, .04, rim]])
  }
  b.beam([4.12, .16, 0], [4.4, -.4, 0], .093, seam)
  b.cylinder(4.4, -.42, 0, .17, .14, charcoal, 'z', 10)
}

function model(b: Batch) {
  shell(b, 0, [
    [-4.28, .05, .41, .43, seam], [-4.02, .01, .56, .5, slate], [-3.95, 0, .58, .52, rim],
    [-3.27, -.02, .64, .61, slate], [-3.21, -.02, .64, .61, seam], [-2.33, 0, .67, .64, green],
    [-2.25, 0, .68, .64, seam], [-1.32, 0, .68, .67, slate], [.94, 0, .64, .59, green],
    [1.04, 0, .63, .58, seam], [2.39, .07, .48, .43, slate], [3.8, .16, .3, .26, green],
    [4.89, .22, .13, .1, slate],
  ])
  canopy(b)
  tail(b)
  for (const side of [-1, 1]) {
    wing(b, side, [
      [.35, -.15, -2.29, 1.1, .32, green], [1.7, -.63, -2.24, .97, .27, green],
      [1.79, -.63, -2.23, .95, .27, seam], [2.91, -.45, -2.03, .93, .24, slate],
      [3, -.43, -2.01, .93, .24, seam], [4.6, -.16, -1.7, .88, .18, green],
      [4.68, -.15, -1.68, .88, .18, seam], [5.96, .08, -1.36, .8, .14, slate],
      [6.15, .11, -1.29, .77, .14, 0xb9ac82], [6.48, .17, -1.14, .67, .11, slate],
      [6.7, .2, -.92, .48, .09, slate], [6.77, .21, -.71, .31, .06, rim],
    ])
    const z = 1.78 * side
    b.beam([-1.61, -.59, z], [-1.74, -1.62, z], .34, slate, .47)
    shell(b, z, [[-2.27, -1.66, .16, .16, slate], [-2, -1.67, .36, .27, slate],
      [-1.62, -1.64, .34, .27, green], [-.97, -1.57, .12, .1, slate]])
    b.cylinder(-1.82, -1.86, z, .34, .32, charcoal, 'z', 12)
    b.box(-3.35, -.03, side * .59, 1.02, .17, .095, charcoal)
    for (let i = 0; i < 6; i++) b.box(-3.74 + i * .16, -.01, side * .65, .092, .12, .1, 0x806d5d)
  }
}

function blades(b: Batch) {
  b.cylinder(-.26, 0, 0, .09, .44, slate, 'x', 12, .34, surface.steel)
  b.cylinder(.03, 0, 0, .34, .14, charcoal, 'x', 12, .37)
  for (let i = 0; i < 3; i++) {
    const angle = i * 2 * Math.PI / 3
    const c = Math.cos(angle), s = Math.sin(angle)
    const point = (r: number, w: number): XYZ => [w * .36, r * c - w * s, r * s + w * c]
    for (const sign of [-1, 1]) {
      const normal: XYZ = [sign, 0, 0]
      b.face([point(.18, -.07), point(.89, -.17), point(1.52, -.08),
        point(1.52, .08), point(.96, .12), point(.18, .07)], normal, charcoal)
      b.face([point(1.52, -.08), point(1.64, -.04), point(1.64, .05), point(1.52, .08)], normal, rim)
    }
  }
}

/**
 * Add a movable miniature facing negative X to the yard. The supplied material
 * should shade plain paint, steel and glass (code 8). Move the body in yard
 * coordinates and spin its child propeller around local X. Neither accepts picks.
 */
export function aircraft(scene: Scene, material: Material) {
  const frame = new Batch(), rotor = new Batch()
  model(frame)
  blades(rotor)
  const body = frame.createMesh('aircraft', scene, material)
  const propeller = rotor.createMesh('propeller', scene, material)
  for (const mesh of [body, propeller]) {
    mesh.unfreezeWorldMatrix()
    mesh.isPickable = false
  }
  propeller.parent = body
  propeller.position.set(-4.37, .05, 0)
  return { body, propeller }
}
