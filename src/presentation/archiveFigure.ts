/** @file Sculpts the station archive's winter figures in four independently poseable parts. */

import { Batch, type XYZ } from './geometry'

type Cut = 'line' | 'runner' | 'guard' | 'crew'
type Row = [height: number, x: number, depth: number, width: number, colour: number]
type Point = (x: number, y: number, z: number) => XYZ

const sole = 0x282428, boot = 0x403936, welt = 0x635043, hide = 0x47332a, buckle = 0xb19d78
const frost = 0xced3cf, ice = 0xe7e6db
const shapes = [
  [1, .32], [.75, .8], [.28, 1], [-.28, 1], [-.75, .8], [-1, .32],
  [-1, -.32], [-.75, -.8], [-.28, -1], [.28, -1], [.75, -.8], [1, -.32],
]

function tint(a: number, b: number, mix: number) {
  function channel(shift: number) {
    return Math.round(((a >> shift) & 255) * (1 - mix) + ((b >> shift) & 255) * mix) << shift
  }
  return channel(16) | channel(8) | channel(0)
}

function offset(x: number, y: number, z: number): Point {
  return (a, b, c) => [a + x, b + y, c + z]
}

// A ring describes a horizontal cross section. Its colour runs up to the
// next ring. Broad front facets leave room for eyes, seams and fastenings.
function shape(b: Batch, rows: Row[], point: Point = offset(0, 0, 0)) {
  function face(points: XYZ[], colour: number) {
    const [[x, y, z], [a, c, d], [e, f, g]] = points
    const u = (c-y)*(g-z) - (d-z)*(f-y)
    const v = (d-z)*(e-x) - (a-x)*(g-z)
    const w = (a-x)*(f-y) - (c-y)*(e-x)
    const size = Math.hypot(u, v, w)
    b.face(points, [u / size, v / size, w / size], colour)
  }
  let previous: XYZ[] = []
  rows.forEach(([y, x, rx, rz, colour], index) => {
    const ring = shapes.map(([a, c]) => point(x + rx * a, y, rz * c))
    if (!index) face(ring, colour)
    else ring.forEach((p, i) => {
      const j = (i + 1) % ring.length
      face([previous[i], p, ring[j], previous[j]], rows[index - 1][4])
    })
    previous = ring
  })
  face(previous.reverse(), rows[rows.length - 1][4])
}

function snow(b: Batch, x: number, y: number, z: number, r: number) {
  shape(b, [
    [y-.015, 0, r, r*.79, frost], [y+.004, .002, r*.86, r*.55, ice],
  ], (a, h, c) => [x+a+c*.23, h-a*.045, z+c-a*.26])
  b.box(x-r*.86, y, z+r*.55, r*.57, .013, r*.42, frost, 0, -.38)
  b.box(x+r*.75, y-.003, z-r*.63, r*.38, .015, r*.53, frost, 0, .58)
}

function leg(b: Batch, side: number, stride: number, trousers: number) {
  const x = stride * side, z = side * .14
  // The foot turns out from the ankle. A raised toe breaks the line of the welt.
  shape(b, [
    [0, .054, .162, .083, sole], [.032, .054, .18, .094, welt],
    [.047, .054, .18, .094, boot], [.091, .056, .17, .092, 0x51453e],
    [.123, .04, .143, .089, boot], [.176, .004, .106, .086, sole],
    [.192, 0, .101, .083, boot], [.227, .001, .105, .087, 0x4c403b],
    [.365, -.01, .108, .095, sole], [.391, -.011, .111, .099, welt],
    [.405, -.011, .108, .098, boot],
  ], (a, y, c) => [x+a, y, z+c+a*.155*side])
  b.beam([x-.087, .198, z+.055*side], [x-.105, .375, z+.046*side], .011, welt)
  if (x > 0) snow(b, x+.172, .122, z+side*.029, .031)
  const fold = tint(trousers, boot, .24)
  shape(b, [
    [.38, 0, .093, .092, fold], [.428, 0, .126, .112, trousers], [.467, 0, .12, .107, fold],
    [.487, .004, .116, .099, trousers], [.552, .018, .131, .117, trousers],
    [.61, .011, .123, .114, fold], [.65, .006, .136, .122, trousers], [.805, 0, .105, .094, trousers],
  ], (a, y, c) => [a+x*(.82-y)/.44, y, z+c])
}

function baggage(b: Batch, cut: Cut, trim: number) {
  const heavy = cut === 'guard'
  const canvas = tint(trim, 0x8c7953, .34)
  const back = heavy ? -.345 : -.287
  const depth = heavy ? .113 : .083
  shape(b, [
    [1.023, back+depth, .056, .15, hide], [1.055, back+depth, depth, .181, canvas],
    [1.301, back+depth, depth, .19, hide], [1.316, back+depth, depth+.011, .193, trim],
    [1.402, back+depth, depth+.009, .191, canvas], [1.44, back+depth, .064, .175, canvas],
  ])
  for (const s of [-1, 1]) {
    const z = .114*s
    b.box(back-.012, 1.254, z, .018, .299, .033, hide)
    b.box(back-.025, 1.223, z, .019, .052, .054, buckle)
    b.box(back-.036, 1.223, z, .007, .031, .034, hide)
    b.beam([back, 1.397, z], [-.141, 1.454, .159*s], .038, hide, .028)
  }
  if (!heavy) return
  // The rolls and the dark hem distinguish the heavy winter silhouette.
  b.cylinder(-.247, 1.521, 0, .126, .65, 0xac906b, 'z', 12)
  for (const s of [-1, 1]) {
    b.cylinder(-.247, 1.521, .326*s, .099, .009, 0x786146, 'z', 12)
    b.cylinder(-.247, 1.521, .333*s, .084, .009, 0xb79e7a, 'z', 12)
    b.cylinder(-.247, 1.521, .34*s, .045, .009, 0x886f53, 'z', 12)
    b.cylinder(-.247, 1.521, .202*s, .133, .044, hide, 'z', 12)
    b.beam([-.364, 1.516, .202*s], [back, 1.369, .141*s], .034, hide)
    snow(b, -.244, 1.644, s*.258, .042)
  }
  snow(b, -.246, 1.646, .023, .085)
}

function coat(b: Batch, cut: Cut, cloth: number, trim: number, member: number) {
  const crew = cut === 'crew', short = cut === 'line' || cut === 'runner'
  const low = crew ? .395 : short ? .723 : .43
  const flare = short ? .221 : .269, width = short ? .265 : crew ? .289 : .321
  const seam = tint(cloth, sole, .35), edge = tint(cloth, ice, .16)
  const wet = tint(cloth, boot, .41)
  shape(b, [
    [low, 0, flare, width, wet], [low+.032, 0, flare+.005, width+.004, seam],
    [low+.054, 0, flare, width, cloth], [.882, .007, .214, .247, cloth],
    [.976, .013, .188, .215, seam], [1.055, .019, .189, .224, cloth],
    [1.248, .041, .217, .254, cloth], [1.359, .047, .212, .274, cloth],
    [1.411, .038, .193, .263, edge], [1.466, .065, .132, .179, seam],
  ])
  // The lapped front, pleated sides and vent continue below the belt.
  for (const s of [-1, 1]) {
    b.beam([s*flare, low+.014, .034], [s*.22, .881, .034], .014, seam)
    b.beam([.012, low+.036, s*width], [.024, .884, s*.245], .019, edge)
    b.beam([.202, .797, s*.121], [.16, .879, s*.189], .04, seam, .027)
    b.beam([.211, .808, s*.119], [.168, .891, s*.185], .035, edge, .024)
    if (cut === 'line') {
      // Channels sewn into the padded jacket.
      for (const z of [.052, .127]) {
        const d = z < .1 ? 0 : .026
        b.beam([.217-d, 1.027, s*z], [.26-d, 1.242, s*z], .009, seam)
        b.beam([.26-d, 1.242, s*z], [.261-d, 1.34, s*z], .009, seam)
        b.beam([.224-d, .781, s*z], [.213-d, .944, s*z], .009, seam)
      }
    }
    // Shoulder straps follow the slope of each shoulder and rejoin the pack.
    b.beam([-.148, 1.427, .16*s], [.156, 1.449, .191*s], .05, hide, .032)
    shape(b, [
      [1.029, .184, .015, .022, hide], [1.242, .234, .014, .022, hide],
      [1.358, .23, .015, .023, hide], [1.411, .204, .014, .024, hide],
      [1.447, .151, .02, .025, hide],
    ], (x, y, z) => [x-z*s*.4, y, z+s*(.128+(y-1.029)*.119)])
    b.box(.244, 1.223, s*.152, .02, .049, .061, buckle, 0, s*.38)
    b.box(.254, 1.223, s*.156, .007, .031, .037, hide, 0, s*.38)
    // Raised lapels with a narrow turned edge.
    const tip = crew ? 1.261 : 1.342
    shape(b, [
      [tip, .266, .013, .012, seam], [1.4, .267, .018, .055, seam],
      [1.442, .252, .023, .064, edge], [1.45, .247, .023, .063, seam],
    ], (x, y, z) => [x-z*s*.32, y, z+s*(.044+.061*(y-tip)/(1.45-tip))])
    if (!short) b.beam([.242, 1.43, .148*s], [.211, 1.493, .158*s], .026, seam, .061)
  }
  for (const z of crew ? [-.06, .06] : [0]) {
    for (const [x, y] of [[.216, 1.079], [.239, 1.164], [.26, crew ? 1.258 : 1.291]]) {
      b.cylinder(x, y, z, .018, .018, seam, 'x', 8)
      b.cylinder(x+.009, y, z, .013, .012, buckle, 'x', 8)
    }
  }
  shape(b, [
    [.948, .012, .218, .242, welt], [.961, .012, .22, .243, hide],
    [1.026, .012, .22, .243, welt], [1.039, .012, .216, .239, hide],
  ])
  b.box(.237, .994, 0, .025, .085, .116, buckle)
  b.box(.252, .994, 0, .012, .054, .083, welt)
  b.box(.261, .994, .021, .009, .011, .052, buckle)
  const s = member % 2 ? -1 : 1
  b.box(.086, .924, .232*s, .164, .175, .091, hide)
  b.box(.086, .979, .241*s, .169, .069, .101, welt)
  b.box(.086, .929, .292*s, .032, .107, .015, hide)
  b.cylinder(.086, .902, .301*s, .011, .01, buckle, 'z', 8)
  if (!short && member % 2 === 0) {
    b.box(.259, low+.139, -.04, .024, .103, .096, seam)
    for (let i=0; i<4; i++) b.box(.272, low+.101+i*.024, -.081, .008, .006, .022, edge)
  }
  baggage(b, cut, crew ? seam : trim)
}

function scarf(b: Batch, wool: number, member: number) {
  const shadow = tint(wool, sole, .36), fibre = tint(wool, ice, .22)
  shape(b, [
    [1.392, .088, .182, .162, shadow], [1.415, .094, .186, .181, wool],
    [1.46, .107, .194, .19, fibre], [1.469, .108, .192, .191, shadow],
    [1.478, .109, .189, .189, wool], [1.506, .117, .18, .176, fibre],
    [1.519, .119, .172, .161, wool],
  ], (x, y, z) => [x, y+.096*z, z])
  const s = member % 2 ? -1 : 1
  shape(b, [
    [1.314, .276, .016, .034, wool], [1.341, .292, .019, .039, fibre],
    [1.35, .294, .02, .04, wool], [1.362, .295, .021, .041, fibre],
    [1.369, .298, .02, .042, wool], [1.406, .306, .02, .043, shadow],
    [1.421, .31, .023, .054, wool], [1.462, .298, .026, .057, wool],
    [1.488, .277, .016, .052, shadow],
  ], (x, y, z) => [x, y, z+s*(1.412-y)*.83])
}

function face(b: Batch, member: number) {
  // The same portrait palette and jaw shapes are used on both sides.
  const skin = [0xc59372, 0xaf7959, 0xc58b66, 0xbd8569, 0xd19d7f][member]
  const hair = [0x49332b, 0x44332a, 0x6a4830, 0x5e493d, 0x77553b][member]
  const jaw = [.089, .106, .08, .096, .088][member]
  const beard = tint(skin, hair, member === 3 ? .49 : .21)
  const blush = tint(skin, 0xb45a43, .43)
  shape(b, [
    [1.462, .138, .101, .078, beard], [1.502, .166, .11, jaw*.78, beard],
    [1.537, .162, .126, jaw, skin], [1.591, .155, .137, .124, skin],
    [1.631, .15, .135, .123, tint(skin, hide, .16)], [1.681, .147, .14, .132, skin],
    [1.755, .142, .112, .119, skin],
  ])
  // A short crop remains visible at the nape under both open-backed caps.
  shape(b, [
    [1.544, .073, .042, .062, hair], [1.581, .066, .059, .091, hair],
    [1.701, .051, .056, .117, hair],
  ])
  // Cold cheeks and a warmer bridge to the nose. Leave the eyes in the shade.
  shape(b, [
    [1.562, .298, .012, .02, blush], [1.578, .304, .024, .027, blush],
    [1.591, .304, .022, .021, skin], [1.641, .282, .012, .014, skin],
  ])
  const tilt = [.002, .007, -.003, .004, .003][member]
  for (const s of [-1, 1]) {
    const z = .049*s
    b.face([[.294, 1.584, z*.8], [.29, 1.596, z], [.268, 1.588, z*1.65],
      [.273, 1.571, z*1.5], [.29, 1.57, z*1.06]], [1, 0, s*.34], blush)
    b.beam([.29, 1.617, z*.52], [.272, 1.617, z*1.52], .013, 0xb48e71, .011)
    b.beam([.29, 1.623, z*.52], [.272, 1.622, z*1.52], .007, 0x674737)
    b.box(.286, 1.616, z, .014, .018, .018, 0x342726, 0, s*.29)
    b.beam([.291, 1.641, z*.46], [.28, 1.64+tilt, z*1.39], .014, hair)
    b.beam([.28, 1.64+tilt, z*1.39], [.263, 1.64, z*1.87], .011, hair)
    b.beam([.292, 1.545, 0], [.289, 1.543-s*.002, z*.81], .008, 0x774739, .006)
    if (member === 1 || member === 4)
      b.beam([.295, 1.556, 0], [.287, 1.546, z], .017, hair, .012)
  }
}

function hat(b: Batch, cut: Cut, cloth: number, cap: number, member: number) {
  const crew = cut === 'crew', hood = cut === 'runner', heavy = cut === 'guard'
  const wool = crew ? cloth : cap, lining = tint(cap, sole, .34), seam = tint(wool, ice, .18)
  const top = hood ? 1.895 : crew ? 1.873 : 1.862
  if (hood) {
    // The white shell gathers behind the neck and returns around the face.
    shape(b, [
      [1.439, .031, .173, .181, lining], [1.478, .037, .19, .207, wool],
      [1.58, .032, .218, .221, wool], [1.742, .039, .218, .21, wool],
      [1.817, .063, .17, .203, wool],
    ])
  }
  for (const s of [-1, 1]) {
    const z = s * (hood ? .161 : .146)
    const length = heavy ? .048 : crew ? -.052 : 0
    const width = hood ? .056 : crew ? .028 : .043
    const colour = crew ? lining : hood ? seam : tint(cap, 0xae9472, .18)
    shape(b, [
      [1.474-length, .084, .063, width*.68, lining], [1.5-length, .106, .107, width, colour],
      [1.601, .115, hood ? .166 : .116, width*1.04, colour],
      [1.706, .124, hood ? .172 : .13, width, colour],
    ], (x, y, c) => [x, y, z+c+s*(1.703-y)*.09])
    if (hood) {
      b.beam([.273, 1.682, .141*s], [.247, 1.53, .129*s], .027, lining)
      b.beam([.26, 1.553, .135*s], [.273, 1.359, .128*s], .009, welt)
      b.box(.274, 1.37, s*.127, .02, .046, .023, hide)
    } else {
      b.beam([.201, 1.519-length, z+.024*s], [.22, 1.66, z+.021*s], .013, lining)
      if (!crew) b.beam([.136, 1.489-length, z+.015*s], [.109, 1.429-length, z+.037*s], .013, cap)
    }
  }
  shape(b, [
    [1.654, .123, .177, .167, lining], [1.674, .121, .189, .184, cap],
    [1.709, .117, .191, .187, wool], [1.792, .107, .178, .182, wool],
    [top-.021, .101, .151, crew ? .102 : .143, seam], [top, .102, .107, crew ? .051 : .096, wool],
  ], (x, y, z) => [x, y+(x-.12)*(crew ? .105 : -.04), z])
  if (crew) {
    // A soft field cap with a swept fold and a narrow, pinched crown.
    shape(b, [
      [1.688, .118, .185, .179, cap], [1.71, .12, .195, .196, wool],
      [1.761, .12, .187, .192, seam], [1.77, .12, .184, .19, wool],
      [1.775, .12, .175, .172, wool],
    ], (x, y, z) => [x, y+(x-.12)*.095+z*.094, z])
    b.beam([.009, top-.011, 0], [.2, top+.011, 0], .014, lining)
    b.cylinder(.315, 1.751, 0, .013, .012, buckle, 'x', 9)
  } else {
    const fur = hood ? seam : tint(cap, 0xc9ae88, heavy ? .16 : .42)
    shape(b, [
      [1.66, .301, .014, .121, lining], [1.675, .294, .034, .15, fur],
      [hood ? 1.705 : 1.771, .289, .039, .151, fur],
      [hood ? 1.727 : 1.806, .268, .035, .126, seam],
    ])
    if (!hood) {
      for (let i=-2; i<=2; i++) {
        const h = Math.sin(i*7+member) * .013
        b.beam([.33, 1.69+h, .04*i], [.325, 1.756+h, .04*i+.011], .011, fur)
      }
    }
  }
  snow(b, .113, top, .014*(member-2), crew ? .042 : .069)
}

// Turn a sleeve pattern so its centre line follows the arm. Keep distances
// along that axis in metres to preserve the depth of the turn-back cuff.
function axis([x, y, z]: XYZ, [a, b, c]: XYZ) {
  const size = Math.hypot(a-x, b-y, c-z)
  const dx = (a-x)/size, dy = (b-y)/size, dz = (c-z)/size
  const flat = Math.hypot(dx, dy)
  const point: Point = (u, h, w) => [
    x + dx*h + (dy*u - dx*dz*w)/flat,
    y + dy*h - (dx*u + dy*dz*w)/flat,
    z + dz*h + flat*w,
  ]
  return { size, point }
}

function arm(cut: Cut, cloth: number, member: number, solo: boolean, s: number) {
  const b = new Batch()
  const shoulder: XYZ = [.048, 1.35, .253*s]
  const seam = tint(cloth, sole, .36), edge = tint(cloth, frost, .18)
  const crew = cut === 'crew', lead = s === (member % 2 ? -1 : 1)
  let elbow: XYZ, hand: XYZ
  if (solo) {
    elbow = [lead ? .017 : -.028, 1.037, .338*s]
    hand = [lead ? .155 : .071, .731, .342*s]
  } else if (crew && member === 2) {
    // The relief member grips both straps above the snow on the wall.
    elbow = [.106, 1.1, .332*s]
    hand = [.285, lead ? 1.306 : 1.23, .149*s]
  } else if (crew) {
    elbow = [.231, 1.043, .302*s]
    hand = [.389, 1.271, .181*s]
  } else {
    // One arm gathers the strap. The other mitten settles near the belt.
    elbow = [lead ? .116 : .093, 1.065, .333*s]
    hand = lead ? [.285, 1.306, .149*s] : [.296, 1.016, .098*s]
  }
  const upper = axis(shoulder, elbow)
  const h = upper.size
  shape(b, [
    [-.091, 0, .056, .046, edge], [-.065, 0, .103, .08, cloth],
    [.006, 0, .135, .109, cloth], [.071, 0, .126, .112, cloth],
    [h-.093, 0, .11, .099, seam], [h-.08, 0, .114, .098, cloth],
    [h-.052, 0, .112, .104, cloth], [h, 0, .107, .099, seam],
    [h+.066, 0, .079, .068, seam],
  ], upper.point)
  const p = upper.point
  b.beam(p(.006, .002, .107*s), p(.003, h-.104, .099*s), .012, edge)
  if (lead || cut === 'line') {
    // A sewn repair goes with its wearer between the group and the portrait.
    shape(b, [
      [h-.139, 0, .049, .015, seam], [h-.047, 0, .048, .014, seam],
    ], (a, t, c) => p(a, t, c+s*.1))
    for (let i=0; i<4; i++) {
      const t = h-.128+i*.024
      b.beam(p(-.032, t, .111*s), p(-.016, t+.007, .115*s), .006, edge)
    }
  }
  const lower = axis(elbow, hand)
  const w = lower.size-.071
  shape(b, [
    [-.077, 0, .075, .069, seam], [-.012, 0, .102, .097, cloth],
    [.043, 0, .099, .098, cloth], [w-.079, 0, .089, .083, seam],
    [w-.065, 0, .094, .091, cloth], [w-.049, 0, .095, .089, edge],
    [w-.04, 0, .096, .09, cloth], [w, 0, .09, .087, seam],
    [w+.011, 0, .084, .085, sole], [w+.034, 0, .067, .063, welt],
    [w+.088, 0, .077, .059, hide], [w+.136, 0, .06, .049, hide],
    [w+.153, 0, .037, .03, boot],
  ], lower.point)
  const q = lower.point
  // Raised thumbs turn inwards over the palms.
  shape(b, [
    [w+.031, .022, .023, .021, hide], [w+.069, .043, .036, .031, welt],
    [w+.107, .036, .023, .018, hide],
  ], (a, y, c) => q(a, y, c-s*.053))
  b.beam(q(0, w+.047, .063*s), q(0, w+.119, .055*s), .009, welt)
  if (lead || member !== 1) snow(b, .044, 1.434, .296*s, lead ? .046 : .031)
  return b
}

/**
 * Build a winter miniature in local metres, feet at Y=0, facing +X.
 * Pass the yard outfit colours, or the crew coat, scarf and cap band.
 * Use the same zero-based member (0–4) for the group and relaxed portrait.
 * Each returned batch shares the figure origin and belongs to the caller.
 * Throws a RangeError for an unknown member.
 */
export function archiveFigure(cloth: number, trim: number, cap: number, variant: Cut, member: number, solo: boolean) {
  if (!Number.isInteger(member) || member < 0 || member > 4) throw new RangeError('Unknown winter figure')
  const body = new Batch(), head = new Batch()
  const crew = variant === 'crew', runner = variant === 'runner'
  const short = runner || variant === 'line'
  const step = solo ? (short ? .046 : .025) : (runner ? .137 : short ? .098 : .032)
  const stride = member % 2 ? -step : step
  for (const s of [-1, 1]) leg(body, s, stride, crew ? cap : runner ? cloth : trim)
  coat(body, variant, cloth, trim, member)
  const wool = crew || runner ? trim : [0x9b896d, 0x826550, 0xb8a17b, 0x827958, 0x988979][member]
  scarf(body, wool, member)
  face(head, member)
  hat(head, variant, cloth, cap, member)
  const leftArm = arm(variant, cloth, member, solo, 1)
  const rightArm = arm(variant, cloth, member, solo, -1)
  return { body, head, leftArm, rightArm }
}
