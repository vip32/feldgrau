/** @file Prints orthographic ink studies of the selected meshes without moving the live camera. */

import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode'
import type { Subject } from './archiveSubject'

const width = 384, height = 216
const dimensions = [
  [0, 1, 2], // Side
  [2, 1, 0], // Front
  [0, 2, 1], // Plan
]

/** Rasterize the visible triangles of a neutral pose onto a transparent plate in side, front or plan order. */
export function trace(root: TransformNode, plane: number) {
  const [horizontal, vertical, depth] = dimensions[plane]
  const points = new Vector3()
  let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity
  const parts = []
  for (const mesh of root.getChildMeshes()) {
    if (!mesh.isEnabled() || !mesh.isVisible || !mesh.visibility) continue
    const vertices = mesh.getVerticesData('position'), indices = mesh.getIndices()
    if (!vertices || !indices) continue
    const matrix = mesh.computeWorldMatrix(true)
    const xy = new Float32Array(vertices.length)
    for (let i = 0; i < vertices.length; i += 3) {
      Vector3.TransformCoordinatesFromFloatsToRef(vertices[i], vertices[i+1], vertices[i+2], matrix, points)
      const xyz = points.asArray()
      const x = xy[i] = xyz[horizontal], y = xy[i+1] = xyz[vertical]
      xy[i+2] = xyz[depth] * (plane === 0 ? -1 : 1)
      left = Math.min(left,x)
      bottom = Math.min(bottom,y)
      right = Math.max(right,x)
      top = Math.max(top,y)
    }
    parts.push({ xy, indices })
  }
  if (!(right > left && top > bottom)) throw new Error('Empty archive plate')
  const scale = Math.min((width-18)/(right-left), (height-18)/(top-bottom))
  const z = new Float32Array(width*height).fill(-Infinity)
  for (const {xy, indices} of parts) {
    for (let i = 0; i < xy.length; i += 3) {
      xy[i] = width/2 + scale * (xy[i] - (right+left)/2)
      xy[i+1] = height/2 - scale * (xy[i+1] - (top+bottom)/2)
      xy[i+2] *= scale
    }
    // Barycentric depth interpolation hides interior edges and the backs of solid parts.
    for (let i = 0; i < indices.length; i += 3) {
      const a = 3*indices[i], b = 3*indices[i+1], c = 3*indices[i+2]
      const x = xy[a], y = xy[a+1]
      const dx = xy[b]-x, dy = xy[b+1]-y, ex = xy[c]-x, ey = xy[c+1]-y
      const area = dx*ey-dy*ex
      if (Math.abs(area) < .001) continue
      const x0 = Math.ceil(Math.min(x,xy[b],xy[c])), x1 = Math.floor(Math.max(x,xy[b],xy[c]))
      const y0 = Math.ceil(Math.min(y,xy[b+1],xy[c+1])), y1 = Math.floor(Math.max(y,xy[b+1],xy[c+1]))
      for (let row = y0; row <= y1; row++) {
        for (let column = x0; column <= x1; column++) {
          const u = ((column-x)*ey-(row-y)*ex)/area, v = ((row-y)*dx-(column-x)*dy)/area
          if (u < 0 || v < 0 || u+v > 1) continue
          const at = row*width+column
          z[at] = Math.max(z[at], (1-u-v)*xy[a+2]+u*xy[b+2]+v*xy[c+2])
        }
      }
    }
  }
  // Strong silhouette and step edges with a faint directional hatch on the shaded faces.
  const data = new Uint8ClampedArray(z.length*4)
  for (let i = 0; i < z.length; i++) {
    if (!Number.isFinite(z[i])) continue
    const edge = z[i] - Math.min(z[i+1],z[i-1],z[i-width],z[i+width])
    const hatch = ((i%width + Math.floor(i/width)) % 6) === 0
    data[i*4] = 45
    data[i*4+1] = 35
    data[i*4+2] = 25
    data[i*4+3] = edge > 1.6 ? 248 : hatch ? 136 : edge > .35 ? 92 : 35
  }
  return data
}

/** Render a complete neutral set. Callers must close every bitmap when superseded. */
export async function plates(subject: Subject): Promise<[ImageBitmap,ImageBitmap,ImageBitmap]> {
  subject.sample(0)
  const pages = dimensions.map((_, plane) => new ImageData(trace(subject.root,plane),width,height))
  const results = await Promise.allSettled(pages.map(page => createImageBitmap(page)))
  const draws: ImageBitmap[] = []
  for (const result of results) if (result.status === 'fulfilled') draws.push(result.value)
  if (draws.length !== 3) {
    for (const image of draws) image.close()
    throw new Error('Could not print all archive plates')
  }
  return [draws[0],draws[1],draws[2]]
}
