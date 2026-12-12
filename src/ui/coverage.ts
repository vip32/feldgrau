/** @file Draws ground coverage on the order map using the station's shared obstruction geometry. */

import type { positions } from '../content/field'
import { postOrigin, reserveHeight } from '../content/post'
import { parking } from '../simulation/crew'
import { radius, rules } from '../simulation/rules'
import { obstacles, shadowStart } from '../simulation/sight'
import type { Post } from '../simulation/run'

type Origin = { x: number; y: number; z: number }

// Project the obstacle and its outer faces onto the plan. Higher viewpoints
// can see the ground again beyond a roof. Tall obstacles shade to the rim.
function shadow(origin: Origin, reach: number, box: typeof obstacles[number]) {
  const { x, z } = origin
  const { left, right, back, front, height } = box
  const distance = Math.hypot(Math.max(left - x, 0, x - right), Math.max(back - z, 0, z - front))
  if (distance >= reach) return ''
  const scale = 1 / Math.max(distance / reach, shadowStart(origin, height))
  const corners = [[left, back], [right, back], [right, front], [left, front]]
  const near = corners.map(([u, v]) => [u, -v].join(','))
  const far = corners.map(([u, v]) => [x + (u - x) * scale, -z - (v - z) * scale].join(','))
  return `<polygon points="${near.join(' ')}"/>` + [z >= back, x <= right, z <= front, x >= left].map((outer, i) => {
    const j = (i + 1) % 4
    return outer ? `<polygon points="${near[i]} ${near[j]} ${far[j]} ${far[i]}"/>` : ''
  }).join('')
}

/** Return a masked SVG disc for a post, its proposed upgrade or the reserve's actual parking position. */
export function coverage(site: typeof positions[number], role: Post['upgrade'] | 'reserve', extended = false) {
  const reserve = role === 'reserve'
  const origin = reserve ? { ...parking.get(site.id)!, y: reserveHeight } : postOrigin(site, role)
  const reach = reserve ? rules.baseRadius : radius({ id: site.id, upgrade: role })
  const mask = extended ? 'extended-view' : 'ground-view'
  const blocked = obstacles.map(box => box.site === site.id ? '' : shadow(origin, reach, box)).join('')
  return `<mask id="${mask}">
      <rect x="-39" y="-24" width="78" height="54" fill="white"/>
      <g fill="black">${blocked}</g>
    </mask>
    <circle class="reach${extended ? ' extended' : ''}" mask="url(#${mask})" cx="${origin.x}" cy="${-origin.z}" r="${reach}"/>`
}
