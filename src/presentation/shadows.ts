/** @file Bakes separate yard and train heights once so camera turns can reuse the same shadow texture. */

import { extent } from '../content/yard'
import type { Batch } from './geometry'

/**
 * Rasterize the supplied geometry into a square RGBA texture for the yard shader.
 * Red stores the highest surface seen from above and green stores the highest
 * surface along the light direction. Blue and alpha repeat the pair for the train
 * in local space. Each channel stores height in twelfths of a metre.
 *
 * @returns Row-major pixel bytes ready to upload at `resolution` × `resolution`.
 */
export function bakeShadows(groups: Batch[], train: Batch, resolution: number) {
  const unit = resolution / extent, center = resolution / 2
  const pixels = new Uint8Array(resolution * resolution * 4)
  for (const group of [...groups, train]) {
    const { positions: p, indices } = group
    const base = group === train ? 2 : 0
    for (const channel of [0, 1]) {
      const sx = channel ? 0.85 : 0, sz = channel ? -0.5 : 0
      for (let i = 0; i < indices.length; i += 3) {
        const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3
        const x = center + unit * (p[a] + p[a + 1] * sx)
        const z = center + unit * (p[a + 2] + p[a + 1] * sz)
        const dh = p[b + 1] - p[a + 1], eh = p[c + 1] - p[a + 1]
        const dx = unit * (p[b] - p[a] + dh * sx), dz = unit * (p[b + 2] - p[a + 2] + dh * sz)
        const ex = unit * (p[c] - p[a] + eh * sx), ez = unit * (p[c + 2] - p[a + 2] + eh * sz)
        const det = dx * ez - dz * ex
        if (Math.abs(det) < 0.01) continue
        const minX = Math.max(0, Math.floor(x + Math.min(dx, ex)))
        const maxX = Math.min(resolution, Math.ceil(x + Math.max(dx, ex)))
        const minZ = Math.max(0, Math.floor(z + Math.min(dz, ez)))
        const maxZ = Math.min(resolution, Math.ceil(z + Math.max(dz, ez)))
        for (let row = minZ; row < maxZ; row++) {
          const v = row + 0.5 - z
          let offset = 4 * (row * resolution + minX) + base + channel
          for (let col = minX; col < maxX; col++, offset += 4) {
            const u = col + 0.5 - x
            const s = (u * ez - v * ex) / det, t = (v * dx - u * dz) / det
            if (s < 0 || t < 0 || s + t > 1) continue
            const h = Math.round((p[a + 1] + dh * s + eh * t) * 12)
            if (h > pixels[offset]) pixels[offset] = Math.min(255, h)
          }
        }
      }
    }
  }
  return pixels
}
