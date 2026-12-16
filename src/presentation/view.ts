/** @file Converts between yard metres and screen pixels for the elevated camera and its overlays. */

import type { Site } from '../content/yard'

export const quarter = Math.PI / 2
export const bearing = 34 * Math.PI / 180
export const pitch = 36 * Math.PI / 180
export const minZoom = 0.8
export const maxZoom = 1.85
export const limit = 18
export const home = { x: 0, z: 0, turn: 0, zoom: 1 }
// Frame all six entrances above the order strip and the tower beside the chapter banner.
export const combatView = { ...home, x: -5.5, z: -9.5, zoom: .88 }
export type View = typeof home & { elevation?: number }
export type Point = { x: number; z: number }
export type Size = { width: number; height: number }

/** Return `n` if it lies within the inclusive bounds, otherwise return the nearest bound. */
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

/** Return CSS pixels per metre after fitting the yard to the viewport and applying zoom. */
export function scale(view: View, size: Size) {
  return Math.min(size.width / 68, size.height / 43) * view.zoom
}

/**
 * Project a yard position onto the screen using the camera's current bearing and pitch.
 *
 * @param view - Camera target, turn count and zoom for this frame.
 * @param size - Viewport dimensions in CSS pixels.
 * @param point - Position on the XZ plane in metres.
 * @param height - Elevation in metres above the ground, defaulting to ground level.
 * @returns CSS pixel coordinates measured from the top left of the viewport.
 */
export function project(view: View, size: Size, point: Point, height = 0) {
  const elevation = view.elevation ?? pitch
  const a = bearing + view.turn * quarter
  const dx = point.x - view.x
  const dz = point.z - view.z
  const depth = Math.sin(a) * dx + Math.cos(a) * dz
  const k = scale(view, size)
  return {
    x: size.width / 2 + k * (Math.cos(a) * dx - Math.sin(a) * dz),
    y: size.height / 2 - k * (Math.sin(elevation) * depth + Math.cos(elevation) * (height - 1)),
  }
}

/**
 * Return a new view with the camera target shifted and constrained to the yard.
 * Positive `right` and `down` values move the camera in those directions in CSS pixels.
 * For a drag, pass the opposite of the pointer movement so the ground follows the pointer.
 */
export function pan(view: View, size: Size, right: number, down: number): View {
  const elevation = view.elevation ?? pitch
  const a = bearing + view.turn * quarter
  const k = scale(view, size)
  const d = down / Math.sin(elevation)
  return {
    ...view,
    x: clamp(view.x + (right * Math.cos(a) - d * Math.sin(a)) / k, -limit, limit),
    z: clamp(view.z - (right * Math.sin(a) + d * Math.cos(a)) / k, -limit, limit),
  }
}

/**
 * Keep the yard point under the cursor fixed while zooming, as far as pan limits allow.
 * Omit the offsets to zoom around the viewport centre.
 *
 * @param view - Camera state before zooming.
 * @param size - Viewport dimensions in CSS pixels.
 * @param factor - Zoom multiplier. Values above one zoom in.
 * @param dx - Horizontal cursor offset in CSS pixels from the viewport centre, positive right.
 * @param dy - Vertical cursor offset in CSS pixels from the viewport centre, positive down.
 * @returns A new view with bounded zoom and an adjusted camera target.
 */
export function zoomAt(view: View, size: Size, factor: number, dx = 0, dy = 0) {
  const zoom = clamp(view.zoom * factor, minZoom, maxZoom)
  return { ...pan(view, size, dx * (1 - view.zoom / zoom), dy * (1 - view.zoom / zoom)), zoom }
}

/**
 * Pan just enough to bring the selected building into view at the current zoom and bearing.
 * Reserve space for its roof and the controls where the viewport and pan limits permit.
 */
export function reveal(view: View, size: Size, site: Site) {
  const p = project(view, size, site, site.height / 2)
  const elevation = view.elevation ?? pitch
  const angle = bearing + view.turn * quarter
  const c = Math.abs(Math.cos(angle)), s = Math.abs(Math.sin(angle))
  const k = scale(view, size)
  // Include roof overhangs, then leave room for the label and controls.
  const halfWidth = site.width / 2 + .4, halfDepth = site.depth / 2 + .4
  const across = k * (c * halfWidth + s * halfDepth)
  const along = k * ((s * halfWidth + c * halfDepth) * Math.sin(elevation) + site.height / 2 * Math.cos(elevation))
  const mx = Math.min(size.width * .48, Math.max(110, across + 20))
  const right = Math.min(size.width * .5, Math.max(mx, across + 86))
  // The tool column and two-line radio cue need more room than the top bar.
  const top = Math.min(size.height * .46, along + 115)
  const bottom = Math.min(size.height * .54, along + (size.width <= 860 ? 110 : 200))
  return pan(view, size, p.x - clamp(p.x, mx, size.width - right),
    p.y - clamp(p.y, top, size.height - bottom))
}
