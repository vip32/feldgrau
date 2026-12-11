/** @file Draws the snow cover, vehicle ruts and footprints on the yard floor. */

import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture'
import type { Scene } from '@babylonjs/core/scene'
import { extent, sites, tracks } from '../content/yard'
import { randomSequence } from './geometry'

/**
 * Create and upload the ground texture for the supplied scene. Track positions and
 * building footprints anchor the wear patterns. A fixed seed keeps them stable on reload.
 */
export function snowTexture(scene: Scene) {
  const size = 2048
  const random = randomSequence(1942)
  const texture = new DynamicTexture('snow', size, scene, true)
  const ctx = texture.getContext() as CanvasRenderingContext2D
  ctx.translate(size / 2, size / 2)
  ctx.scale(size / extent, size / extent)
  ctx.fillStyle = '#b7c5d6'
  ctx.fillRect(-extent / 2, -extent / 2, extent, extent)
  // Layer translucent ruts along the same road, with an independent offset per track.
  const roads = [
    'M -80 13 Q -18 13 0 14 T 32 12 T 80 13',
    'M -80 -10 Q -23 -12 -15 -10 T 6 -8 Q 20 -7 28 -12 T 80 -14',
    'M -14 -80 Q -17 -44 -3 -20 Q 1 -11 -15 -9 Q -28 -8 -26 6 Q -25 12 -14 14 Q -6 15 -7 25 T -10 80',
    'M 28 -80 Q 19 -28 27 -12 Q 35 -5 28 8 Q 26 14 29 22 L 32 80',
    'M -60 -31 Q -23 -32 -8 -28 T 14 -29 T 50 -30',
  ]
  for (const road of roads) {
    const path = new Path2D(road)
    for (let i = 0; i < 45; i++) {
      const offset = (random() - 0.5) * 5
      ctx.save()
      ctx.translate(offset, offset * 0.8)
      ctx.lineWidth = i < 17 ? 1.5 : 0.04 + random() * 0.21
      ctx.strokeStyle = i < 17 ? '#4743490d' : i % 4 === 0 ? '#e5e9f18c' : '#392f2930'
      ctx.stroke(path)
      ctx.restore()
    }
  }
  for (const z of tracks) {
    for (let i = 0; i < 10; i++) {
      ctx.fillStyle = '#34313625'
      ctx.fillRect(-80, z - 1.4 - random() * 0.55, 160, 2.8 + random())
    }
  }
  for (const { x, z, width, depth } of sites) {
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = '#27262a10'
      ctx.fillRect(x - width / 2 - i * 0.11, z - depth / 2 - i * 0.11, width + i * 0.22, depth + i * 0.22)
    }
  }
  for (let i = 0; i < 34000; i++) {
    const x = (random() - 0.5) * 130, z = (random() - 0.5) * 130
    ctx.fillStyle = random() > 0.52 ? '#49393128' : '#fafafa35'
    ctx.fillRect(x, z, random() * 0.25, random() * 0.14)
  }
  for (let i = 0; i < 104; i++) {
    let x = random() * 100 - 50, z = random() * 80 - 40
    const a = random() * Math.PI * 2
    ctx.fillStyle = '#45414a55'
    for (let n = 0; n < 28; n++) {
      ctx.fillRect(x, z + 0.17 * (n % 2), 0.18, 0.12)
      x += Math.cos(a) * 0.48
      z += Math.sin(a) * 0.48
    }
  }
  texture.update(false)
  return texture
}
