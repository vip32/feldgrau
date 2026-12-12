/** @file Builds static Babylon.js meshes from geometric primitives in yard coordinates. */

import { Mesh } from '@babylonjs/core/Meshes/mesh'
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData'
import { Vector3 } from '@babylonjs/core/Maths/math.vector'
import type { Scene } from '@babylonjs/core/scene'
import type { Material } from '@babylonjs/core/Materials/material'

export type XYZ = [number, number, number]
// Shared paint codes in yard.vert and yard.frag. Seven workshop circuits occupy
// 8–14, the platform's moving people start at 20 and the numbered bulbs at 30.
export const surface = {
  plain: 0, ground: 1, brick: 2, timber: 3, roof: 4, lit: 5, steel: 6, switched: 7,
  workshop: 8, cable: 15, signalArm: 16, pennant: 17, signalStop: 18, signalGo: 19,
  walker: 20, bulb: 30,
}

/** Return a function that produces the same sequence of values in `[0, 1)` for a given seed. */
export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

/**
 * Collects faces for one selectable object or scenery group.
 * Positions and dimensions use metres with Y up. Supply colours as `0xRRGGBB`
 * and use a {@link surface} code to select the shader treatment for each face.
 */
export class Batch {
  positions: number[] = []
  indices: number[] = []
  private normals: number[] = []
  private paint: number[] = []

  /**
   * Append a convex polygon as a triangle fan. Supply at least three vertices
   * in perimeter order and an outward normal to determine the visible side.
   */
  face(points: XYZ[], normal: XYZ, color: number, kind = 0) {
    const start = this.positions.length / 3
    for (const point of points) {
      this.positions.push(...point)
      this.normals.push(...normal)
      this.paint.push((color >> 16) / 255, ((color >> 8) & 255) / 255, (color & 255) / 255, kind)
    }
    // Babylon uses a left-handed scene. Keep winding consistent with the
    // outward normal so the GPU can discard the backs of all closed solids.
    const [a, b, c] = points.map(p => new Vector3(...p))
    const reverse = Vector3.Dot(Vector3.Cross(b.subtract(a), c.subtract(a)), new Vector3(...normal)) > 0
    for (let i = 2; i < points.length; i++) {
      const end = start + i
      this.indices.push(start, reverse ? end : end - 1, reverse ? end - 1 : end)
    }
  }

  private cuboid(center: Vector3, axes: Vector3[], lengths: XYZ, color: number, kind: number) {
    const half = axes.map((axis, i) => axis.scale(lengths[i] / 2))
    for (let i = 0; i < 3; i++) {
      const u = half[(i + 1) % 3], v = half[(i + 2) % 3]
      for (const side of [-1, 1]) {
        const c = center.add(half[i].scale(side))
        const points = [c.subtract(u).subtract(v), c.add(u).subtract(v), c.add(u).add(v), c.subtract(u).add(v)]
        this.face(points.map(p => p.asArray() as XYZ), axes[i].scale(side).asArray() as XYZ, color, kind)
      }
    }
  }

  /**
   * Append a box centred at (x, y, z) with full dimensions w, h and d.
   * Yaw turns the width axis from X towards Z. Tilt rotates about that axis.
   * Both angles use radians.
   */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, kind = 0, yaw = 0, tilt = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt)
    this.cuboid(new Vector3(x, y, z), [
      new Vector3(c, 0, s), new Vector3(-s * st, ct, c * st), new Vector3(-s * ct, -st, c * ct),
    ], [w, h, d], color, kind)
  }

  /** Join two distinct endpoints with a rectangular beam. Omit depth for a square cross section. */
  beam(from: XYZ, to: XYZ, width: number, color: number, depth = width, kind = 0) {
    const p = new Vector3(...from), q = new Vector3(...to)
    const v = q.subtract(p)
    const length = v.length()
    v.normalize()
    const u = Vector3.Cross(v, Math.abs(v.y) > 0.99 ? Vector3.Forward() : Vector3.Up()).normalize()
    this.cuboid(p.add(q).scale(0.5), [u, v, Vector3.Cross(u, v)], [width, length, depth], color, kind)
  }

  /**
   * Append a capped cylinder centred at (x, y, z) along the chosen axis.
   * The negative end uses `radius`. Set `top` to a different radius to taper
   * the positive end. Use at least three segments around the circumference.
   */
  cylinder(x: number, y: number, z: number, radius: number, length: number, color: number,
    axis: 'x' | 'y' | 'z' = 'y', segments = 14, top = radius, kind = 0) {
    const point = (r: number, t: number, h: number): XYZ => {
      const a = r * Math.cos(t), b = r * Math.sin(t)
      if (axis === 'x') return [x + h, y + a, z + b]
      if (axis === 'z') return [x + a, y + b, z + h]
      return [x + a, y + h, z + b]
    }
    const ends: XYZ[][] = [[], []]
    for (let i = 0; i < segments; i++) {
      const t = Math.PI * 2 * i / segments
      ends[0].push(point(radius, t, -length / 2))
      ends[1].push(point(top, t, length / 2))
    }
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments
      const t = Math.PI * 2 * (i + 0.5) / segments
      const normal = point(1, t, (radius - top) / length)
      this.face([ends[0][i], ends[0][j], ends[1][j], ends[1][i]],
        [normal[0] - x, normal[1] - y, normal[2] - z], color, kind)
    }
    for (const i of [0, 1]) {
      const n: XYZ = [0, 0, 0]
      n[axis === 'x' ? 0 : axis === 'y' ? 1 : 2] = i * 2 - 1
      this.face(ends[i], n, color, kind)
    }
  }

  /** Add the accumulated geometry to the scene and return a mesh with a frozen world matrix. */
  createMesh(name: string, scene: Scene, material: Material) {
    const mesh = new Mesh(name, scene)
    const data = new VertexData()
    data.positions = this.positions
    data.normals = this.normals
    data.indices = this.indices
    data.applyToMesh(mesh)
    mesh.setVerticesData('paint', this.paint, false, 4)
    mesh.material = material
    mesh.freezeWorldMatrix()
    return mesh
  }
}
