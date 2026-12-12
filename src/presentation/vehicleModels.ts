/** @file Builds the four rail yard miniatures, with local X forward and Y up. */

import { Batch, type XYZ } from './geometry'

const iron = 0x323331, rubber = 0x27272a, glass = 0x3e5362, frost = 0xbfc4c1
const sides = [-1, 1], shellRise = .55
// Paint tags distinguish the moving parts and lamps in vehicles.vert.
const headlight = 1, tail = 2, canvas = 3, pennant = 4, track = 5, crew = 6

// Join two chamfered decks. The offset and taper give the car, cab and tank
// distinct profiles even when the camera looks almost along the road.
function shell(b: Batch, bottom: XYZ, top: XYZ, height: number, colour: number, cut = .22) {
  function rim([x, length, width]: XYZ, y: number): XYZ[] {
    const rear = x - length / 2, nose = x + length / 2, z = width / 2
    return [
      [rear + cut, y, -z], [nose - cut, y, -z], [nose, y, -z + cut], [nose, y, z - cut],
      [nose - cut, y, z], [rear + cut, y, z], [rear, y, z - cut], [rear, y, -z + cut],
    ]
  }
  const low = rim(bottom, height), high = rim(top, height + shellRise)
  b.face(high, [0, 1, 0], colour)
  b.face(low, [0, -1, 0], colour)
  for (let i = 0; i < low.length; i++) {
    const j = (i + 1) % low.length
    const a = low[i], c = high[i]
    const nx = low[j][2] - a[2], nz = a[0] - low[j][0]
    const ny = (nx * (a[0] - c[0]) + nz * (a[2] - c[2])) / shellRise
    b.face([a, low[j], high[j], c], [nx, ny, nz], colour)
  }
}

function lights(b: Batch, nose: number, rear: number, offset: number, height: number) {
  for (const sign of sides) {
    const z = sign * offset
    b.cylinder(nose, height, z, .185, .3, iron, 'x', 8)
    b.cylinder(nose + .155, height, z, .148, .06, 0xffe6a3, 'x', 8, .14, headlight)
    b.box(rear, .85, z, .06, .147, .218, 0xff4215, tail)
  }
}

function chassis(b: Batch, length: number, offset: number, axles: number[], colour: number) {
  b.box(0, .635, 0, length, .325, offset * 1.77, iron)
  b.box(length * .5, .61, 0, .165, .16, offset * 2.4, 0x676863)
  for (const side of sides) {
    for (const x of axles) {
      // The paint tag stores the axle centre so the shader can turn each
      // wheel as a rigid unit using distance travelled, including slowdowns.
      const hub = 10 + x
      const z = offset * side
      b.cylinder(x, .451, z, .45, .353, rubber, 'z', 12, .45, hub)
      b.cylinder(x, .451, z + .185 * side, .27, .046, colour, 'z', 8, .27, hub)
      b.cylinder(x, .451, z + .218 * side, .118, .068, iron, 'z', 6, .118, hub)
      b.box(x + .183, .451, z + .213 * side, .077, .081, .025, 0xa89977, hub)
      b.box(x, .974, z, .92, .112, .455, colour)
    }
  }
  lights(b, length / 2 - .135, -length / 2, offset * .9, 1.073)
}

function bonnet(b: Batch, nose: number, length: number, colour: number) {
  b.box(nose - length * .5, 1.081, 0, length, .693, 1.187, colour)
  b.box(nose - length * .5, 1.44, 0, length, .044, .079, 0x9a967e)
  b.box(nose, 1.084, 0, .058, .568, 1.05, 0x242625)
  for (let i = -3; i <= 3; i++) b.box(nose + .04, 1.08, i * .151, .04, .54, .046, 0x93907b)
}

/** Build the troop carrier with a bowed roof, paired rear wheels and a canvas flap. */
function truck() {
  const b = new Batch()
  const olive = 0x78764f
  chassis(b, 5.86, 1, [-2.12, -1.13, 2.07], olive)
  bonnet(b, 2.84, 1.286, olive)
  b.box(.954, 1.15, 0, 1.331, .87, 2.01, olive)
  shell(b, [.958, 1.34, 1.981], [.865, 1.13, 1.845], 1.57, glass, .09)
  for (const side of sides) {
    const z = side * .934
    b.box(.374, 1.858, z, .168, .634, .138, olive)
    b.beam([1.62, 1.55, z], [1.391, 2.142, z], .096, olive)
    b.box(.585, 1.406, side * 1.013, .248, .065, .038, iron)
    b.box(.808, .691, side * 1.085, 1.15, .12, .31, 0x545346)
  }
  b.beam([1.638, 1.556, 0], [1.434, 2.13, 0], .068, olive)
  b.box(.854, 2.162, 0, 1.394, .124, 2.056, olive)
  b.box(.805, 2.24, 0, 1.283, .044, 1.882, frost)
  b.box(-1.39, 1.094, 0, 3.067, .41, 2.225, 0x685340)
  // The bowed canvas encloses a shadowed rear opening. Tension straps and
  // a narrow band of windblown snow pick out the roof at low resolution.
  b.box(-1.412, 1.64, 0, 2.963, .92, 1.986, 0x3c362b)
  b.box(-1.389, 2.417, 0, 3.062, .2, 1.496, 0xb1a178, canvas)
  for (const sign of sides) {
    b.box(-1.389, 1.737, sign * 1.033, 3.086, .996, .149, 0xa18b61, canvas)
    b.box(-1.389, 2.331, sign * .867, 3.085, .201, .471, 0xab936c, canvas, 0, sign * .65)
    b.box(-1.398, 2.519, sign * .568, 3.01, .042, .251, frost, canvas)
  }
  for (const x of [-2.826, -1.866, -.91, .047]) {
    b.box(x, 2.539, 0, .084, .048, 1.49, 0x766346, canvas)
    for (const sign of sides) {
      b.beam([x, 2.537, sign * .722], [x, 2.259, sign * 1.113], .083, 0x766346, .071, canvas)
      b.box(x, 1.636, sign * 1.121, .079, 1.301, .055, 0x685637, canvas)
    }
  }
  return b
}

/** Build the smaller escort silhouette with a flexible two-sided pennant. */
function commandCar() {
  const b = new Batch()
  const olive = 0x777855
  chassis(b, 4.12, .963, [-1.34, 1.31], olive)
  shell(b, [0, 4.02, 1.682], [-.165, 3.688, 1.938], .735, olive)
  shell(b, [-.244, 2.568, 1.948], [-.384, 1.826, 1.531], 1.285, 0x888469)
  b.box(-.421, 1.867, 0, 1.43, .115, 1.21, 0x464c41)
  b.cylinder(-.478, 1.949, 0, .491, .105, 0x8c896d, 'y', 8)
  for (const sign of sides) {
    b.box(-.287, 1.552, sign * .876, .822, .149, .104, 0x222b30)
    b.box(1.244, 1.302, sign * .519, .733, .053, .204, frost)
  }
  b.box(-.942, 2.47, -.521, .081, 1.419, .081, iron)
  // A folded triangular pennant with an unmarked gold hoist.
  const tip: XYZ = [-2.426, 2.855, -.811]
  for (const sign of sides) {
    b.face([[-.972, 3.175, -.521], [-.972, 2.49, -.521], tip], [0, 0, sign], 0xeb3220, pennant)
  }
  b.box(-1.058, 2.84, -.548, .16, .683, .062, 0xffca65, pennant, .19)
  return b
}

/** Build the wide tracked miniature with a low, chamfered upper hull. */
function tank() {
  const b = new Batch()
  const olive = 0x6a7259
  for (const sign of sides) {
    const z = sign * 1.231
    b.box(0, .573, z, 4.895, 1.028, .65, rubber)
    for (let i = -3; i <= 3; i++) {
      const x = .739 * i
      b.cylinder(x, .541, z, .466, .665, rubber, 'z', 10)
      b.cylinder(x, .532, z + sign * .349, .352, .071, olive, 'z', 10)
      b.cylinder(x, .532, z + sign * .393, .153, .067, 0x404237, 'z', 8)
    }
    for (const y of [.092, 1.033]) b.box(0, y, z, 4.736, .173, .744, 0x515352, track)
    for (const end of sides) {
      const x = end * 2.358
      b.beam([x, .1, z], [end * 2.827, .608, z], .731, 0x515352, .182, track)
      b.beam([x, 1.033, z], [end * 2.827, .608, z], .731, 0x515352, .182, track)
    }
    b.box(0, 1.169, z, 5.686, .187, .779, olive)
    b.box(-1.918, 1.288, z, 1.351, .064, .55, frost)
    b.box(.897, 1.29, z, .246, .068, .718, 0xe9deca)
  }
  shell(b, [0, 5.417, 2.199], [-.266, 4.626, 1.965], .963, olive)
  b.box(-1.908, 1.542, 0, 1.235, .084, 1.43, 0x45473c)
  for (let i = 0; i < 5; i++) b.box(-2.427 + i * .219, 1.591, 0, .086, .062, 1.386, 0x797861)
  b.cylinder(-.053, 1.578, 0, 1.076, .196, iron, 'y', 10)
  shell(b, [-.074, 2.455, 2.056], [-.215, 2.136, 1.696], 1.659, 0x898963, .38)
  b.cylinder(-.394, 2.268, .213, .533, .151, 0x494e3d, 'y', 8)
  b.cylinder(-.394, 2.351, .213, .438, .051, frost, 'y', 8)
  b.box(.312, 2.254, -.406, .321, .154, .565, olive)
  b.cylinder(2.472, 1.924, 0, .195, 3.173, 0x46483e, 'x', 8, .117)
  lights(b, 2.362, -2.569, 1.215, 1.412)
  return b
}

/** Build the open reserve car with a two-person field-grey winter crew. */
function staffCar() {
  const b = new Batch()
  const grey = 0x39464a
  chassis(b, 4.591, .935, [-1.502, 1.502], grey)
  bonnet(b, 2.231, 1.699, grey)
  b.box(-.791, .885, 0, 2.917, .333, 1.797, grey)
  b.box(-1.712, 1.196, 0, .974, .541, 1.743, grey)
  b.box(-1.712, 1.481, 0, .465, .039, 1.705, 0xe3bd67)
  b.box(.505, 1.714, 0, .075, .542, 1.729, glass)
  b.box(.505, 2.012, 0, .091, .065, 1.758, frost)
  b.cylinder(-2.255, 1.198, 0, .482, .258, rubber, 'x', 12)
  b.cylinder(-2.394, 1.198, 0, .294, .064, grey, 'x', 8)
  for (const sign of sides) {
    b.box(-.373, 1.198, sign * .874, 1.795, .489, .097, grey)
    b.box(-.373, 1.442, sign * .875, 1.815, .069, .118, 0xcda361)
    b.box(-.74, 1.32, sign * .423, .233, .657, .689, 0x49352c)
    const coat = sign < 0 ? 0x65756b : 0x516258
    const z = sign * .426
    b.cylinder(-.35, 1.443, z, .258, .585, coat, 'y', 8, .301)
    b.cylinder(-.304, 1.762, z, .241, .135, 0xa5987c, 'y', 8)
    b.cylinder(-.234, 1.903, z, .161, .211, 0xc59874, 'y', 8, .161, crew)
    b.cylinder(-.256, 2.012, z, .244, .094, iron, 'y', 8, .244, crew)
    b.box(-.071, 2.012, z, .218, .046, .331, iron, crew)
    b.cylinder(-.285, 2.107, z, .222, .156, coat, 'y', 8, .154, crew)
    for (const arm of sides) {
      b.beam([-.297, 1.597, z + .219 * arm], [.237, 1.456, z + .182 * arm], .169, coat)
    }
  }
  return b
}

/** Geometry factories and matching ground decal dimensions in yard metres. */
export const vehicleModels = {
  truck: { build: truck, nose: 2.93, offset: 1, trail: .36 },
  car: { build: commandCar, nose: 2.06, offset: .963, trail: .36 },
  tank: { build: tank, nose: 2.78, offset: 1.231, trail: .75 },
  reserve: { build: staffCar, nose: 2.29, offset: .935, trail: .36 },
}
