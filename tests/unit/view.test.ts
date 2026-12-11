/** @file Checks camera projection, movement limits, roof visibility and selection order without WebGL. */

import { expect, test } from 'vitest'
import { sites } from '../../src/content/yard'
import { adjacentSite } from '../../src/simulation/selection'
import { home, limit, maxZoom, minZoom, pan, pitch, project, reveal, zoomAt } from '../../src/presentation/view'

const screen = { width: 1280, height: 720 }

test('a full turn returns to the original view and keeps the elevation fixed', () => {
  expect(pitch).toBeGreaterThan(Math.PI / 6)
  for (const site of sites) {
    const initial = project(home, screen, site)
    const end = project({ ...home, turn: 4 }, screen, site)
    expect(end.x).toBeCloseTo(initial.x)
    expect(end.y).toBeCloseTo(initial.y)
  }
})

test('drag and zoom stay bounded', () => {
  expect(zoomAt(home, screen, 10).zoom).toBe(maxZoom)
  expect(zoomAt(home, screen, 0.1).zoom).toBe(minZoom)
  const far = pan(home, screen, 100000, 0)
  expect([far.x, far.z]).toEqual([limit, -limit])
})

test('dragging follows the pointer at every bearing and both zoom limits', () => {
  for (const turn of [0, 1, 2, 3]) for (const zoom of [minZoom, maxZoom]) {
    const view = { ...home, turn, zoom }
    const start = project(view, screen, sites[0])
    const moved = project(pan(view, screen, -95, 55), screen, sites[0])
    expect(moved.x - start.x).toBeCloseTo(95)
    expect(moved.y - start.y).toBeCloseTo(-55)
  }
})

test('zooming to either limit preserves the ground point under the pointer', () => {
  for (const turn of [0, 1, 2, 3]) for (const factor of [0.1, 10]) {
    const view = { ...home, turn }
    const p = project(view, screen, sites[0])
    const zoomed = zoomAt(view, screen, factor, p.x - screen.width / 2, p.y - screen.height / 2)
    const after = project(zoomed, screen, sites[0])
    expect(after.x).toBeCloseTo(p.x)
    expect(after.y).toBeCloseTo(p.y)
  }
})

test('all sites can be reached from every corner at both zoom limits', () => {
  for (const x of [-limit, limit]) for (const z of [-limit, limit]) {
    for (const turn of [0, 1, 2, 3]) for (const zoom of [minZoom, maxZoom]) {
      for (const site of sites) {
        const view = reveal({ x, z, zoom, turn }, screen, site)
        const p = project(view, screen, site, site.height / 2)
        expect(Math.min(p.x, screen.width - p.x, p.y, screen.height - p.y)).toBeGreaterThan(100)
      }
    }
  }
})

test.each([screen, { width: 1920, height: 1080 }])('the workshop stays visible at maximum zoom on $width × $height', screen => {
  const workshop = sites[0]
  let view = { ...home, zoom: maxZoom }
  for (let turn = 0; turn <= 4; turn++) {
    view = reveal({ ...view, turn }, screen, workshop)
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const corner = {
        x: workshop.x + x * (workshop.width / 2 + .4),
        z: workshop.z + z * (workshop.depth / 2 + .4),
      }
      const p = project(view, screen, corner, workshop.height)
      expect(Math.min(p.x, screen.width - p.x, p.y, screen.height - p.y)).toBeGreaterThan(0)
    }
  }
})

test('keyboard selection wraps in both directions', () => {
  expect(adjacentSite(null, 1)).toBe(sites[0])
  expect(adjacentSite(sites[0], -1)).toBe(sites.at(-1))
  expect(adjacentSite(sites.at(-1)!, 1)).toBe(sites[0])
})
