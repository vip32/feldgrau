/** @file Models the tracks, steam locomotive, tender and freight wagons. */

import { tracks } from '../content/yard'
import { Batch, randomSequence, surface as mat } from './geometry'

const black = 0x191d21, iron = 0x393e42, steel = 0x707278, rust = 0x703f34, snow = 0xc3cdd5

function runningGear(b: Batch, x: number, radius: number) {
  const y = .245 + radius
  b.cylinder(x, y, 0, .13, 1.75, black, 'z', 8)
  for (const s of [-1, 1]) {
    b.cylinder(x, y, s * .87, radius, .18, steel, 'z', 16)
    b.cylinder(x, y, s * .89, radius * .9, .2, black, 'z', 16)
    for (let spoke = 0; spoke < 5; spoke++) {
      const t = spoke * Math.PI / 5
      const u = radius * .84 * Math.cos(t), v = radius * .84 * Math.sin(t)
      b.beam([x - u, y - v, s], [x + u, y + v, s], .074, rust)
    }
    b.cylinder(x, y, s * 1.04, .142, .14, iron, 'z', 8)
  }
}

function wagon(b: Batch, x: number, z: number, color: number) {
  for (const s of [-1, 1]) {
    for (const dx of [-2.7, 2.7]) b.cylinder(x + dx, .67, z + s * .86, .45, .34, black, 'z', 10)
    const side = z + s * 1.39
    for (const dx of [-3.88, -2.54, -1.12, 1.12, 2.54, 3.88]) b.box(x + dx, 2.26, side, .105, 2.4, .11, iron)
    b.box(x, 2.22, side + s * .04, 2.15, 2.2, .09, 0x754c41, mat.timber)
    b.beam([x - 1, 1.23, side + s * .1], [x + 1, 3.22, side + s * .1], .1, iron)
    b.box(x, 3.56, z + s * .72, 8.15, .16, 1.54, 0x969da4, mat.roof, 0, s * .18)
    b.box(x, 2.95, z + s * 1.46, 1.2, .24, .035, 0xb8a38b)
  }
  b.box(x, .98, z, 8.56, .42, 2.68, black)
  b.box(x, 2.29, z, 7.98, 2.32, 2.72, color, mat.timber)
  for (let i = -3; i <= 3; i++) b.box(x + i * 1.2, 3.68, z, .065, .088, 2.67, iron)
}

/**
 * Add the tracks and stationary rolling stock to the batch. The rails run
 * along X, with the locomotive facing negative X on the track at Z = 0.
 */
export function railway(b: Batch) {
  const random = randomSequence(42)
  for (const z of tracks) {
    for (let x = -79; x < 79; x += .69) {
      b.box(x, .063, z, .26, .12, 2.73, random() < .72 ? 0x52423b : 0x76665b)
      if (random() > .52) b.box(x, .13, z + random() * 1.42 - .7, .246, .026, random() * 1.3, snow)
    }
    for (const side of [-.85, .85]) {
      b.box(0, .16, z + side, 159, .15, .16, iron)
      b.box(0, .247, z + side, 159, .04, .124, 0x919296, mat.steel)
    }
  }
  // Boiler and cab of the stationary steam locomotive.
  for (const x of [-2.65, -1.22, .21, 1.64]) runningGear(b, x, .69)
  for (const x of [-4.47, -3.64, 3.1]) runningGear(b, x, .39)
  b.box(-.55, 1.42, 0, 9.28, .4, 2.54, black)
  b.cylinder(-1.27, 2.43, 0, 1.03, 7.34, 0x25292e, 'x', 22, 1.03, mat.steel)
  for (const x of [-4.9, -4.5, -3.32, -2.06, -.8, .45, 1.7]) {
    b.cylinder(x, 2.43, 0, 1.078, .094, iron, 'x', 22, 1.078, mat.steel)
  }
  b.cylinder(-5.03, 2.43, 0, .95, .22, black, 'x', 22)
  b.cylinder(-5.16, 2.43, 0, .74, .11, iron, 'x', 18)
  b.cylinder(-5.26, 2.47, 0, .34, .18, 0x897255, 'x')
  b.cylinder(-5.37, 2.47, 0, .25, .085, 0xffecb2, 'x', 14, .25, mat.lit)
  b.box(-5.22, 1.13, 0, .38, .32, 2.78, rust)
  b.cylinder(-4.11, 3.88, 0, .34, 1.27, black, 'y', 16, .45)
  b.cylinder(-4.11, 4.51, 0, .51, .16, iron, 'y', 16)
  for (const x of [-2.35, -.55, .81]) {
    b.cylinder(x, 3.53, 0, .37, .62, black)
    b.cylinder(x, 3.9, 0, .37, .18, 0x4a4640, 'y', 14, .26, mat.steel)
  }
  b.box(2.94, 2.74, 0, 2.32, 2.77, 2.68, 0x303636)
  b.box(2.94, 4.23, 0, 2.72, .24, 3.05, 0x777e81, mat.roof)
  for (const s of [-1, 1]) {
    b.box(-.45, 1.58, s * 1.25, 9.42, .12, .29, 0x544e48)
    b.box(-.58, 1.08, s * 1.17, 4.51, .13, .11, 0x957366)
    b.beam([-4.4, .67, s * 1.16], [-.65, 1.18, s * 1.16], .13, steel)
    b.box(-1.5, 2.6, s * 1.075, 6.38, .052, .07, steel)
    for (const x of [2.4, 3.39]) {
      b.box(x, 3.31, s * 1.355, .81, 1.04, .08, black)
      b.box(x, 3.31, s * 1.41, .61, .8, .05, x < 3 ? 0xffb263 : 0x504639, x < 3 ? mat.lit : 0)
    }
    b.cylinder(-5.56, 1.1, s * .89, .245, .46, black, 'x')
  }
  for (const x of [5.26, 6.37, 7.96]) runningGear(b, x, .46)
  b.box(6.6, 1.15, 0, 4.61, .51, 2.6, black)
  b.box(6.59, 2.15, 0, 4.28, 1.65, 2.75, 0x383432, mat.timber)
  for (let i = 0; i < 80; i++) b.box(4.78 + random() * 3.56, 3, random() * 2.29 - 1.15,
    .4, random() * .61, .42, black, 0, random(), random())
  wagon(b, 13.18, 0, 0x844c3c)
  wagon(b, 21.76, 0, 0x6a483d)
  wagon(b, -39, -3.6, 0x716054)
  wagon(b, -47.6, -3.6, 0x694939)
}
