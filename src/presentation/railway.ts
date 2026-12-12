/** @file Builds snowbound rails and the arriving freight train in separate batches. */

import { station } from '../content/field'
import { tracks } from '../content/yard'
import { Batch, randomSequence, surface as mat, type XYZ } from './geometry'

const black = 0x191d21, iron = 0x3c4043, steel = 0x807d76, rust = 0x8e4733, snow = 0xc3cdd5
const railTop = .267
export const lastWagonX = 21.76
export const semaphore: XYZ = [-13.9, 5.3, -1.84]

// Timber extension between the masonry deck and the rear wagon. Leave the
// track side open so the boarding figures can step right up to the doorway.
function boardingDeck(b: Batch) {
  for (let i = 0; i < 36; i++) {
    const x = 12.23 + i * .33
    b.box(x, .815, 3.32, .324, .16, 2.22, i % 3 ? 0x806854 : 0x6a5948)
    if (i % 5 === 0) {
      for (const z of [2.4, 4.26]) b.box(x, .38, z, .23, .76, .23, iron)
      b.box(x, 1.49, 4.32, .128, 1.31, .128, iron)
      b.box(x, 2.19, 4.32, .165, .16, .165, snow)
    }
  }
  for (const z of [2.4, 4.26]) b.box(18, .66, z, 11.88, .18, .18, 0x4e3e32)
  for (const y of [1.46, 2.04]) b.box(18, y, 4.32, 11.88, .11, .131, 0x716356)
  b.box(18, 2.12, 4.32, 11.88, .062, .145, snow)
}

// The silhouette of the raised arm also tells colour-blind players when the
// railway has cleared the train. Its pivot and halo share one world position.
function departureSignal(b: Batch, moving: Batch) {
  const [x, y, z] = semaphore
  b.box(x, .28, z, .48, .56, .48, 0x776a57)
  b.box(x, y / 2, z, .2, y, .23, iron)
  b.box(x, y - .37, z, .63, 1.44, .42, black)
  b.box(x, y + .41, z, .76, .13, .57, snow)
  for (const sign of [-1, 1]) {
    for (const [dy, kind] of [[0, mat.signalStop], [-.72, mat.signalGo]]) {
      b.cylinder(x, y + dy, z + sign * .226, .269, .099, iron, 'z', 12)
      b.cylinder(x, y + dy, z + sign * .288, .207, .083, 0xffffce, 'z', 12, .207, kind)
    }
    b.box(x + sign * .2, 2.25, z, .058, 4.5, .067, iron)
  }
  for (let i = 0; i < 11; i++) b.box(x, .61 + i * .35, z + .076, .5, .071, .07, iron)
  moving.box(x - 1.4, y, z, 2.35, .39, .142, 0xb1503a, mat.signalArm)
  for (const dx of [.64, 2]) moving.box(x - dx, y, z, .46, .4, .149, 0xffe6c6, mat.signalArm)
  // A plain railway wind pennant waves on the exposed end of the rear deck.
  b.box(23.78, 3.05, 4.29, .094, 4.34, .094, iron)
  for (let i = 0; i < 6; i++) {
    const x = 23.88 + i * .31
    moving.box(x, 4.68 - i * .032, 4.29, .329, .78 - i * .07, .065,
      i === 1 ? 0xe7daba : 0xb84937, mat.pennant)
  }
}

function trackBed(b: Batch) {
  const random = randomSequence(42)
  for (const z of tracks) {
    for (let x = -79; x < 79; x += .69) {
      b.box(x, .063, z, .26, .12, 2.73, random() < .72 ? 0x52423b : 0x76665b)
      // Thin, uneven snow trapped between the rails needs only its exposed face.
      if (random() > .52) {
        const a = z - .75 + random() * .81, c = Math.min(z + .75, a + .2 + random() * 1.1)
        b.face([[x - .12, .128, a], [x + .12, .128, a + .08], [x + .12, .128, c],
          [x - .12, .128, c - .04]], [0, 1, 0], snow)
      }
    }
    for (const side of [-.85, .85]) {
      const rail = z + side
      b.box(0, .138, rail, 159, .03, .2, iron)
      b.box(0, .193, rail, 159, .085, .065, 0x6b4739)
      b.box(0, .247, rail, 159, .04, .124, 0x9b9b97, mat.steel)
      for (let x = -60; x <= 60; x += 12) b.box(x, .192, rail, .55, .082, .13, iron)
    }
  }
}

// The road ends at the gate apron. A pair of striped lantern posts marks
// the way onto a timber crossing over the siding, clear of the train.
function stationGate(b: Batch) {
  const { x, z } = station
  for (const side of [-1, 1]) {
    const post = x + side * 2.85
    const front = z + 2.12
    b.box(post, .26, front, .75, .52, .75, 0x665c52)
    b.box(post, 1.57, front, .3, 2.17, .3, 0xa04028)
    for (let i = 0; i < 3; i++) b.box(post, .89 + .68 * i, front, .31, .33, .31, 0xf1dfba)
    b.box(post, 2.7, front, .62, .18, .62, black)
    b.box(post, 3.04, front, .45, .54, .45, 0xffc364, mat.lit)
    b.box(post, 3.38, front, .68, .14, .68, iron)
    b.box(post, 3.48, front, .71, .07, .71, snow)
    for (const y of [.68, 1.18]) b.box(post + side * 1.8, y, front, 3.6, .16, .15, 0x684433, mat.timber)
    b.box(post + side * 3.5, .76, front, .23, 1.52, .23, iron)
  }
  for (let i = -5; i <= 5; i++) {
    for (const [offset, width] of [[0, 1.32], [-1.47, 1.01], [1.47, 1.01]]) {
      b.box(x + i * .42, .19, tracks[0] + offset, .405, .12, width, i % 2 ? 0x725542 : 0x846952, mat.timber)
    }
  }
}

// A shallow camber catches the winter light. Each seam follows the same arch
// as its roof sheet instead of cutting through the crown or floating at the eaves.
function barrelRoof(b: Batch, x: number, y: number, z: number, length: number, rise: number, color: number) {
  const half = length / 2, width = 1.51
  const seams = Math.round(length / 1.2)
  function point(dx: number, t: number, lift = 0): XYZ {
    return [x + dx, y + rise * (1 - t * t) + lift, z + width * t]
  }
  for (const s of [-1, 1]) {
    const arch = Array.from({ length: 9 }, (_, i) => point(s * half, i / 4 - 1))
    b.face([point(s * half, -1, -.1), ...arch, point(s * half, 1, -.1)], [s, 0, 0], iron)
    b.box(x, y - .055, z + s * width, length, .11, .073, 0x555151)
  }
  for (let i = 0; i < 8; i++) {
    const a = i / 4 - 1, c = a + .25
    const normal: XYZ = [0, 1, rise * (a + c) / width]
    b.face([point(-half, a), point(half, a), point(half, c), point(-half, c)], normal, color, mat.roof)
    for (let j = 1; j < seams; j++) {
      const dx = length * j / seams - half
      b.face([point(dx - .045, a, .015), point(dx + .045, a, .015),
        point(dx + .045, c, .015), point(dx - .045, c, .015)], normal, 0x505054)
    }
  }
}

function wagon(b: Batch, x: number, z: number, color: number) {
  b.box(x, .99, z, 8.46, .38, 2.68, black)
  b.box(x, .97, z, 8.6, .18, .24, iron)
  b.box(x, 2.29, z, 7.98, 2.32, 2.72, color, mat.timber)
  barrelRoof(b, x, 3.47, z, 8.17, .39, 0xa2adb8)
  for (const s of [-1, 1]) {
    const side = z + s * 1.39
    for (const dx of [-2.7, 2.7]) {
      b.cylinder(x + dx, railTop + .44, z + s * .85, .44, .23, black, 'z', 10)
      b.box(x + dx, .72, z + s * 1.12, .36, .34, .27, iron)
      b.box(x + dx, 2.93, side, .86, .44, .1, black)
      b.box(x + dx, 2.95, side, .92, .075, .16, steel)
    }
    for (const dx of [-3.88, -2.04, -1.12, 1.12, 2.04, 3.88]) {
      b.box(x + dx, 2.26, side, .105, 2.4, .11, iron)
    }
    for (const end of [-1, 1]) {
      b.beam([x + end * 3.88, 1.18, side], [x + end * 1.12, 3.33, side], .1, iron, .13)
      b.box(x + end * 4.01, 2.24, z + s * 1.27, .11, 2.4, .13, iron)
    }
    b.box(x, 1.16, side, 8.15, .16, .15, iron)
    b.box(x + .9, 3.35, side, 4.34, .1, .24, iron)
    if (x === lastWagonX) {
      b.box(x, 2.25, side + s * .016, 2.12, 2.06, .026, black)
    } else {
      b.box(x, 2.25, side + s * .04, 2.12, 2.06, .09, 0x875648, mat.timber)
      b.beam([x - 1, 1.23, side + s * .1], [x + 1, 3.22, side + s * .1], .1, iron)
      b.box(x - .86, 2.15, side + s * .13, .09, .52, .085, steel)
    }
  }
}

// Yard vertices use negative material codes for moving parts. A driving
// wheel stores its axle's local X minus ten, a coupling rod uses minus one.
function wheelset(b: Batch, x: number, radius: number, driving = false) {
  const y = railTop + radius
  b.cylinder(x, y, 0, .13, 1.75, black, 'z', 8)
  for (const s of [-1, 1]) {
    b.cylinder(x, y, s * .85, radius, .19, steel, 'z', driving ? 16 : 10)
    b.cylinder(x, y, s * .949, radius * .9, .06, black, 'z', driving ? 16 : 10)
    if (driving) {
      for (let spoke = 0; spoke < 5; spoke++) {
        const t = spoke * Math.PI / 5
        const u = radius * .85 * Math.cos(t), v = radius * .85 * Math.sin(t)
        b.beam([x - u, y - v, s], [x + u, y + v, s], .082, rust, .082, x - 10)
      }
      b.cylinder(x, y - .18, s * 1.21, .105, .31, steel, 'z', 8, .105, x - 10)
    }
    b.cylinder(x, y, s * 1.04, .148, .14, driving ? rust : iron, 'z', 8)
  }
}

function engine(b: Batch) {
  for (const x of [-2.65, -1.22, .21, 1.64]) wheelset(b, x, .69, true)
  for (const x of [-4.47, -3.64, 3.1]) wheelset(b, x, .39)
  b.box(-.55, 1.42, 0, 9.28, .4, 2.54, black)
  b.cylinder(-1.27, 2.43, 0, 1.03, 7.34, 0x303338, 'x', 22, 1.03, mat.steel)
  for (const x of [-4.9, -4.5, -3.32, -2.06, -.8, .45, 1.7]) {
    b.cylinder(x, 2.43, 0, 1.075, .088, 0x525253, 'x', 22, 1.075, mat.steel)
  }
  // Smokebox door with a brass-rimmed headlamp and a slatted pilot.
  b.cylinder(-5.03, 2.43, 0, .95, .22, black, 'x', 22)
  b.cylinder(-5.16, 2.43, 0, .8, .11, 0x504b42, 'x', 18)
  b.cylinder(-5.23, 2.43, 0, .73, .08, 0x25282b, 'x', 18)
  b.cylinder(-5.3, 2.47, 0, .34, .16, 0xb18a54, 'x')
  b.cylinder(-5.37, 2.47, 0, .25, .085, 0xffecb2, 'x', 14, .25, mat.lit)
  b.box(-5.22, 1.13, 0, .38, .32, 2.78, rust)
  b.box(-5.74, .44, 0, .15, .13, 2.58, iron)
  for (let i = -5; i <= 5; i++) b.beam([-5.74, .44, i * .235], [-5.24, 1.09, i * .2], .098, iron)

  // Flared stack and dissimilar cast housings along the boiler crown.
  b.cylinder(-4.11, 3.45, 0, .56, .28, iron, 'y', 16, .34)
  b.cylinder(-4.11, 3.99, 0, .32, 1, black, 'y', 16, .45)
  b.cylinder(-4.11, 4.49, 0, .51, .16, 0x494442, 'y', 16)
  b.cylinder(-4.11, 4.57, 0, .39, .04, 0x090b0e, 'y', 16)
  for (const [x, r, h] of [[-2.55, .26, .41], [-1.45, .45, .56], [.36, .5, .61]]) {
    b.cylinder(x, 3.43, 0, r + .115, .23, iron, 'y', 14, r)
    b.cylinder(x, 3.5 + h / 2, 0, r, h, black)
    b.cylinder(x, 3.54 + h, 0, r, .15, 0x615954, 'y', 14, r * .68, mat.steel)
  }
  b.cylinder(1.34, 3.66, 0, .135, .58, 0x876846, 'y', 8)
  b.cylinder(1.34, 3.98, 0, .21, .095, steel, 'y', 8)

  b.box(2.94, 2.74, 0, 2.32, 2.77, 2.68, 0x394040)
  barrelRoof(b, 2.94, 4.09, 0, 2.79, .35, 0x69757c)
  b.box(3.21, 4.45, 0, .72, .15, .78, iron)
  b.box(3.21, 4.55, 0, .76, .07, .83, 0x8b949b, mat.roof)
  for (const s of [-1, 1]) {
    b.box(-.45, 1.58, s * 1.25, 9.42, .12, .29, 0x544e48)
    b.box(-.55, 1.51, s * 1.39, 9.15, .085, .075, rust)
    b.box(-.51, .78, s * 1.2, 4.52, .13, .11, 0xc39c7c, -1)
    b.cylinder(-3.92, .97, s * 1.12, .31, 1.16, iron, 'x', 10)
    b.beam([-3.8, .99, s * 1.29], [.21, .78, s * 1.29], .12, steel)
    b.box(-1.56, 2.77, s * 1.14, 6.69, .069, .074, 0x9b9383)
    for (const x of [-4.74, -3.32, -2.06, -.8, .45, 1.7]) {
      b.box(x, 2.77, s * 1.035, .09, .1, .27, iron)
    }
    b.beam([-2.55, 3.7, s * .19], [-2.84, 3.02, s * 1.04], .09, 0x86654e)
    b.beam([-2.84, 3.02, s * 1.04], [-3.71, 1.6, s * 1.12], .09, 0x86654e)
    for (const x of [2.4, 3.39]) {
      b.box(x, 3.31, s * 1.355, .81, 1.04, .08, black)
      b.box(x, 3.31, s * 1.41, .61, .8, .05, x < 3 ? 0xffb263 : 0x504639, x < 3 ? mat.switched : 0)
      b.box(x, 3.45, s * 1.45, .69, .07, .055, iron)
    }
    b.box(1.753, 3.46, s * .91, .08, .73, .51, black)
    b.box(1.698, 3.46, s * .91, .05, .57, .36, 0xf3a35b, mat.switched)
    b.box(3.98, 2.45, s * 1.37, .076, 1.73, .087, steel)
    for (const y of [.72, 1.04, 1.36]) b.box(3.68, y, s * 1.36, .68, .067, .28, iron)
    b.cylinder(-5.56, 1.1, s * .89, .245, .46, black, 'x')
    b.cylinder(-5.81, 1.1, s * .89, .254, .06, iron, 'x', 10)
  }
}

function tender(b: Batch) {
  for (const x of [5.26, 6.37, 7.96]) wheelset(b, x, .46)
  b.box(4.19, 1.28, 0, .54, .16, .29, iron)
  b.box(6.6, 1.15, 0, 4.61, .51, 2.6, black)
  b.box(6.59, 2.15, 0, 4.28, 1.65, 2.75, 0x3e4141, mat.steel)
  for (const s of [-1, 1]) {
    b.box(6.59, 3.12, s * 1.27, 4.28, .48, .15, iron)
    b.box(6.59, 3.38, s * 1.27, 4.31, .06, .18, 0x919ba2)
    b.box(6.59, 1.44, s * 1.39, 4.32, .12, .09, rust)
    b.box(6.59 + s * 2.08, 3.12, 0, .12, .48, 2.54, iron)
    for (const dx of [-1.87, -.65, .65, 1.87]) b.box(6.59 + dx, 2.17, s * 1.39, .082, 1.4, .093, iron)
  }
  // Keep the coal inside the bunker with a broken, higher ridge at its centre.
  const random = randomSequence(93)
  for (let i = -4; i <= 4; i++) {
    for (let j = -2; j <= 2; j++) {
      const y = 3.06 + random() * .19 - i * i * .009 - j * j * .045
      b.box(6.59 + i * .41, y, j * .39, .49, .62, .5, random() > .5 ? 0x242527 : 0x171a20,
        0, random(), random() * .76)
    }
  }
}

/**
 * Separate the arriving consist from the stationary track and siding. The rails run
 * along X, with the locomotive facing negative X on the track at Z = 0.
 * A third batch holds the wind pennant and moving signal arm.
 */
export function railway(b: Batch, train: Batch, moving: Batch) {
  trackBed(b)
  stationGate(b)
  boardingDeck(b)
  departureSignal(b, moving)
  engine(train)
  tender(train)
  wagon(train, 13.18, 0, 0x844c3c)
  wagon(train, lastWagonX, 0, 0x6a483d)
  wagon(b, -39, -3.6, 0x716054)
  wagon(b, -47.6, -3.6, 0x694939)
}
