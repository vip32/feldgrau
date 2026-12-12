/** @file Draws the yard minimap and tracks the camera footprint and selected site. */

import { sites, tracks, type Site } from '../content/yard'
import { bearing, quarter, scale, pitch, type Size, type View } from '../presentation/view'

const ruins = [[10, 23, 32], [-28, 26, 24], [41, 12, 16], [40, -8, 16], [17, -33, 24],
  [-22, -36, 20], [-44, -15, 20], [-44, 8, 20], [4, 46, 36]]
export const mapWidth = 100
export const mapHeight = 72

export const mapDrawing = `
<svg viewBox="-50 -36 100 72" aria-hidden="true">
  <defs>
    <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
      <path d="M10 0H0V10" fill="none" stroke="currentColor" stroke-width=".28" opacity=".38"/>
    </pattern>
  </defs>
  <rect x="-50" y="-36" width="100" height="72" fill="url(#grid)" />
  <g stroke="currentColor" stroke-width=".5" fill="none" opacity=".66">
    <path d="M-50 -13H50M-50 10H-20L-8 9L22 9L32 14H50M-10 -36L-7 -14L-23 -9L-26 -4V5L-21 10M26 36L31 5L26 -19L34 -36"/>
    ${ruins.map(([x,z,w]) => `<rect x="${x-w/2}" y="${-z-5}" width="${w}" height="10" fill="currentColor" fill-opacity=".29"/>`).join('')}
  </g>
  <g stroke="currentColor" fill="none">
    ${tracks.map(z=>`<path d="M-50 ${-z}H50" stroke-width="2.3" stroke-dasharray=".4 1.15"/>
      <path d="M-50 ${-z-.8}H50 M-50 ${-z+.8}H50" stroke-width=".35"/>`).join('')}
  </g>
  <rect id="bounds" fill="currentColor" fill-opacity=".055" stroke="currentColor" stroke-width=".5"/>
  ${sites.map(s=>`<rect data-site="${s.id}" x="${s.x-s.width/2}" y="${-s.z-s.depth/2}" width="${s.width}" height="${s.depth}" fill="currentColor"/>`).join('')}
  <circle id="pin" r="4.3" stroke="#ffbf5d" stroke-width=".8" fill="none"/>
</svg>`

/**
 * Bind to a container that already holds {@link mapDrawing}.
 *
 * @returns A callback that updates the existing SVG for each change of view or selection.
 */
export function mapRenderer(map: HTMLElement) {
  const box = map.querySelector<SVGRectElement>('#bounds')!
  const pin = map.querySelector<SVGCircleElement>('#pin')!

  /** Project the viewport onto the ground and clear the site marker when the selection is null. */
  return (view: View, size: Size, site: Site | null) => {
    const elevation = view.elevation ?? pitch
    const k = scale(view, size)
    const w = size.width / k, h = size.height / (k * Math.sin(elevation))
    const angle = bearing + view.turn * quarter
    const z = view.z + 1 / Math.tan(elevation) * Math.cos(angle)
    const x = view.x + 1 / Math.tan(elevation) * Math.sin(angle)
    box.setAttribute('transform', `translate(${x} ${-z}) rotate(${angle * 180 / Math.PI})`)
    box.setAttribute('x', String(-w / 2))
    box.setAttribute('y', String(-h / 2))
    box.setAttribute('width', String(w))
    box.setAttribute('height', String(h))
    pin.style.display = site ? '' : 'none'
    pin.setAttribute('cx', String(site?.x ?? 0))
    pin.setAttribute('cy', String(-(site?.z ?? 0)))
    map.querySelectorAll<SVGRectElement>('[data-site]').forEach(rect => {
      rect.style.fill = rect.dataset.site === site?.id ? '#ffc06a' : ''
    })
  }
}
