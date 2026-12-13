/** @file A turned brass rim, dark felt and engraved bearing marks for the model stand. */

import { Batch, surface } from './geometry'

/** Build a unit-radius base. Place its origin below the subject's horizontal centre at foot height. */
export function plinth() {
  const b = new Batch()
  const brass = 0xb1874b, edge = 0xe7bd74
  const tiers = [
    [-.116, -.108, .957, .99, 0x221a15],
    [-.108, -.09, .99, 1, 0x75502e],
    [-.09, -.079, 1, 1, edge],
    [-.079, -.07, 1, .975, brass],
    [-.07, -.043, .975, .975, 0x422c20],
    [-.043, -.034, .975, .996, brass],
    [-.034, -.021, .996, .996, 0x533821],
    [-.021, -.009, .996, .988, edge],
    [-.009, -.007, .979, .979, 0x594128],
    [-.007, -.006, .903, .903, brass],
    [-.006, -.004, .892, .892, 0x28302e],
    [-.004, -.003, .846, .846, 0x575041],
    [-.003, -.002, .84, .84, 0x313533],
  ]
  for (const [low, high, bottom, top, color] of tiers) {
    b.cylinder(0, (low + high) / 2, 0, bottom, high - low, color, 'y', 96, top, color === 0x313533 ? 30 : surface.steel)
  }
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36, x = Math.cos(a), z = Math.sin(a)
    const major = i % 6 === 0
    b.box(.947 * x, -.005, .947 * z, major ? .063 : .027, .004, major ? .014 : .006, edge, surface.steel, a)
    if (major) b.cylinder(.869 * x, -.002, .869 * z, .011, .004, brass, 'y', 8, .009, surface.steel)
  }
  return b
}
