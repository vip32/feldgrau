/** @file Shapes the winter crowd from original coat, headwear and luggage profiles. */

import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import { type Batch, surface, type XYZ } from './geometry'
import { brazier } from './district'

// Local +X runs across the shoulders. The face and the toes point towards -Z.
type Section = [height: number, halfWidth: number, halfDepth: number, forward: number, lateral?: number]
type Pose = 'waiting' | 'walking' | 'carrying' | 'warming'
const leather = 0x302a27, boot = 0x252326, felt = 0x433e3d
const clothes = {
  field: { wool: 0x535f55, scarf: 0x827564, hem: .39, hat: 'folded' },
  railway: { wool: 0x404a56, scarf: 0x9b6244, hem: .72, hat: 'visor' },
  passenger: { wool: 0x705349, scarf: 0xb39271, hem: .32, hat: 'hood' },
  porter: { wool: 0x7d7059, scarf: 0x423e37, hem: .76, hat: 'fur' },
}

function figure(b: Batch, role: keyof typeof clothes, pose: Pose, origin: XYZ, yaw: number, size: number, motion = 0) {
  const { wool, scarf, hem, hat } = clothes[role]
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const point = (x: number, y: number, z: number): XYZ => [
    origin[0] + size * (c * x - s * z), origin[1] + size * y, origin[2] + size * (s * x + c * z),
  ]
  function box(x: number, y: number, z: number, w: number, h: number, d: number, color: number) {
    b.box(...point(x, y, z), w * size, h * size, d * size, color, motion, yaw)
  }

  // Offset each horizontal section to give the wool a fitted waist, a flared
  // skirt and a forward lean. The elevated camera only sees the upper cap.
  function profile(color: number, ...sections: Section[]) {
    let previous: XYZ[] = []
    for (const [y, rx, rz, forward, dx = 0] of sections) {
      const ring: XYZ[] = []
      for (let i = 0; i < 8; i++) {
        const angle = (i + .5) * Math.PI / 4
        ring.push(point(dx + rx * Math.cos(angle), y, rz * Math.sin(angle) - forward))
      }
      for (let i = 0; i < previous.length; i++) {
        const j = (i + 1) % ring.length
        const a = new Vector3(...previous[i])
        const up = new Vector3(...ring[i]).subtract(a)
        const across = new Vector3(...previous[j]).subtract(a)
        const normal = Vector3.Cross(up, across).normalize()
        b.face([previous[i], ring[i], ring[j], previous[j]], normal.asArray() as XYZ, color, motion)
      }
      previous = ring
    }
    b.face(previous, [0, 1, 0], color, motion)
  }

  const step = pose === 'walking' ? .24 : pose === 'carrying' ? -.15 : .045
  const short = hem > .6
  for (const side of [-1, 1]) {
    const foot = side * .15, stride = side * step
    profile(boot, [0, .093, .18, stride + .06, foot], [.1, .092, .166, stride + .06, foot],
      [.15, .081, .1, stride, foot], [.36, .097, .099, stride * .75, foot])
    profile(felt, [.34, .095, .1, stride * .75, foot], [.53, .125, .13, stride * .54 + .045, foot],
      [.85, .117, .132, 0, side * .117])
  }

  const spread = short ? .25 : .318
  const depth = .205 + Math.abs(step) * .42
  profile(felt, [hem, spread, depth, 0], [hem + .075, spread, depth, 0])
  profile(wool, [hem + .067, spread, depth, 0], [.88, .245, .186, 0], [1.01, .215, .166, .01],
    [1.35, .272, .195, .053], [1.45, .26, .165, .06], [1.52, .15, .138, .076])
  if (role === 'field') {
    profile(leather, [.97, .233, .181, .01], [1.05, .231, .181, .016])
    for (const side of [-1, 1]) {
      b.beam(point(.13 * side, 1.47, -.219), point(.045 * side, 1.22, -.225), .057, felt, .029, motion)
      box(.077 * side, 1.11, -.19, .035, .035, .032, 0x918674)
      box(.077 * side, 1.23, -.212, .035, .035, .032, 0x918674)
    }
  }

  // Tucked chins and raised collars leave only a strip of face above each scarf.
  profile(0xb78a69, [1.51, .092, .114, .128], [1.65, .12, .148, .116], [1.73, .116, .121, .114])
  profile(scarf, [1.46, .157, .163, .098], [1.52, .19, .18, .11], [1.59, .156, .155, .125])
  if (hat === 'hood') {
    profile(scarf, [1.51, .192, .173, .036], [1.71, .15, .155, .077], [1.8, .107, .114, .093])
    b.beam(point(.11, 1.51, -.23), point(.075, 1.2, -.24), .095, scarf, .038, motion)
  } else if (hat === 'fur') {
    profile(felt, [1.65, .178, .18, .11], [1.78, .164, .164, .11], [1.83, .116, .108, .11])
    for (const side of [-1, 1]) box(side * .128, 1.61, -.08, .069, .206, .168, felt)
  } else if (hat === 'visor') {
    box(0, 1.665, -.255, .245, .032, .155, leather)
    profile(wool, [1.65, .132, .144, .12], [1.735, .173, .195, .122], [1.78, .134, .155, .118])
  } else {
    profile(wool, [1.66, .138, .163, .113], [1.745, .121, .164, .115], [1.81, .063, .121, .124])
  }

  for (const side of [-1, 1]) {
    const carrying = pose === 'carrying' && side > 0
    const raised = pose === 'warming'
    const handX = side * (carrying ? .432 : raised ? .068 : .325)
    const handY = raised ? 1.01 : .82
    const reach = carrying ? 0 : raised ? .325 : .122 - step * side
    profile(wool, [handY + .05, .087, .094, reach, handX], [1.15, .11, .124, .06 - side * step * .5, side * .328],
      [1.395, .115, .142, .05, side * .245])
    // A little frost on the tops of the sleeves separates shoulders from collars in shade.
    profile(0x858786, [1.395, .115, .142, .05, side * .245], [1.465, .081, .097, .055, side * .211])
    profile(leather, [handY - .069, .053, .078, reach, handX], [handY + .074, .072, .096, reach, handX])
    if (carrying) {
      // The boarding porter has the red tape of the archive cart on his case.
      const files = motion === surface.walker + 4
      box(handX, .465, 0, .236, .414, .648, files ? 0xbc9063 : 0x89583b)
      for (const end of [-1, 1]) {
        box(handX, .465, end * .207, .252, .428, files ? .08 : .04, files ? 0xa82d21 : leather)
        box(handX, .728, end * .09, .038, .132, .038, leather)
      }
      box(handX, .787, 0, .038, .035, .216, leather)
    }
  }
}

const platform = .895

/** Build the waiting passengers separately so a booking can clear them from the platform. */
export function waitingPassengers(b: Batch) {
  figure(b, 'passenger', 'carrying', [-12.9, platform, 2.92], -.36, .97)
  figure(b, 'passenger', 'warming', [-3.1, platform, 3.19], -.63, .94)
  figure(b, 'passenger', 'waiting', [5.66, platform, 2.88], -.2, .92)
  figure(b, 'passenger', 'carrying', [6.82, platform, 2.93], .23, .99)
}

/**
 * Append unarmed railway staff to the platform scenery batch. Origins are
 * boot locations in yard metres, with Y on the platform deck. Yaw is in radians and size scales the whole pose.
 */
export function winterFigures(b: Batch) {
  figure(b, 'porter', 'waiting', [-11.5, platform, 3.04], -1.32, 1.02)
  figure(b, 'railway', 'waiting', [8.14, platform, 3.04], -.3, 1.04)
}

/** Bind the inspectors and the two alternative boarding parties to the platformActivity slots. */
export function platformWalkers(b: Batch) {
  const roles = ['railway', 'porter', 'passenger', 'passenger', 'porter'] as const
  roles.forEach((role, i) => {
    figure(b, role, i < 2 ? 'waiting' : 'carrying', [0, 0, 0], 0, i === 3 ? .94 : 1, surface.walker + i)
  })
}

/** Add the off-platform workers who leave the yards before the first wave. */
export function yardWorkers(b: Batch) {
  figure(b, 'field', 'walking', [5.2, 0, -10.95], -1.55, 1.03)
  const [x, , z] = brazier
  figure(b, 'field', 'waiting', [x - .93, 0, z + .12], 1.06, 1.04)
  figure(b, 'railway', 'warming', [x + .93, 0, z - .06], -1.53, .99)
  figure(b, 'porter', 'carrying', [-16.95, 0, -14.6], .97, .96)
  figure(b, 'field', 'walking', [24, 0, -16.3], -1.2, .99)
  figure(b, 'field', 'walking', [25.36, 0, -16.1], -1.48, 1.04)
  figure(b, 'field', 'waiting', [26.5, 0, -16.7], -1.06, 1)
}
