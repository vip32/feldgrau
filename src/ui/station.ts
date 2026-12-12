/** @file Projects the six approaches and the station's remaining condition onto the yard. */

import { incomingLanes } from '../simulation/column'
import { de } from '../content/de'
import { groupPosition, routes, station } from '../content/field'
import { mission } from '../content/mission'
import { pitch, project, scale, type Size, type View } from '../presentation/view'
import { rules, ticksPerSecond, type Run } from '../simulation/run'
import { icon } from './icons'
import './station.css'

const loss = mission.station.lossPerBreach

/** Draw the same station diamond on the overhead site plan and the small live map. */
export const stationPin = `<path transform="translate(${station.x} ${-station.z})"
  d="M0 -3 3 0 0 3 -3 0Z" fill="#241f17" stroke="#ffce84" stroke-width=".8"/>`

// Build in yard coordinates once. The shared affine transform projects even bends behind roofs.
function laneMarks(lane: number) {
  const path = routes[lane]
  const line = path.map(p => [p.x, p.z].join(',')).join(' ')
  const arrows = [.14, .43, .73].map(progress => {
    const p = groupPosition({ lane, progress })
    const q = groupPosition({ lane, progress: progress + .02 })
    const angle = Math.atan2(q.z - p.z, q.x - p.x) * 180 / Math.PI
    return `<path transform="translate(${p.x} ${p.z}) rotate(${angle})" d="M-.62 -.67 .53 0 -.62 .67Z"/>`
  }).join('')
  return `<g><polyline points="${line}"/>${arrows}</g>`
}

/** Return a passive layer so the gate, approach arrows and status never intercept squad clicks. */
export function stationDisplay() {
  return `<div id="objective-layer">
    <svg aria-hidden="true"><g id="approaches">${routes.map((_, i) => laneMarks(i)).join('')}</g>
      <ellipse class="perimeter"/><ellipse class="perimeter rim"/></svg>
    <div id="gate">
      <strong>${icon('train')}${de.gate} <b></b></strong>
      <small>${de.breach} −${loss} · ${de.tank} −${loss * 2} ${de.after} ${rules.captureSeconds} ${de.seconds}</small>
      <span role="status" hidden></span>
    </div>
  </div>`
}

/** Keep the gate attached to the tracks and show losses only for crossings observed in live play. */
export function stationMarker(overlay: HTMLElement) {
  const layer = overlay.querySelector<HTMLElement>('#objective-layer')!
  const gate = layer.querySelector<HTMLElement>('#gate')!
  const value = gate.querySelector('b')!
  const report = gate.querySelector('span')!
  const paths = layer.querySelector<SVGGElement>('#approaches')!
  const rings = layer.querySelectorAll('ellipse')
  const lanes = [...paths.children]
  let camera: View | undefined
  let width = 0, height = 0, visible = -1
  let nearVehicle = false
  let previous: Run | undefined
  let condition = 0, until = -1, lost = 0

  return (view: View, size: Size, run: Run, planning: boolean) => {
    const hidden = run.status !== 'holding' || run.radio === 'pending'
    if (layer.hidden !== hidden) layer.hidden = hidden
    if (hidden) return
    const vehicle = run.groups.some(g => g.vehicle && g.progress > .78)
    if (view !== camera || width !== size.width || height !== size.height || vehicle !== nearVehicle) {
      nearVehicle = vehicle
      camera = view
      width = size.width
      height = size.height
      const { x, y } = project(view, size, station)
      const radius = scale(view, size) * 2.75
      const depth = radius * Math.sin(view.elevation ?? pitch)
      for (const ring of rings) {
        ring.setAttribute('cx', String(x))
        ring.setAttribute('cy', String(y))
        ring.setAttribute('rx', String(radius))
        ring.setAttribute('ry', String(depth))
      }
      // A vehicle carries a taller badge and a capture timer above its health bar.
      const clearance = vehicle ? scale(view, size) * 2.6 + 32 : Math.max(depth + 16, radius * 1.32)
      gate.style.transform = `translate(${x}px,${y - clearance}px) translate(-50%, -100%)`
      layer.toggleAttribute('data-in-view', x > 100 && x < width - 100 && y - clearance > 44 && y < height)
      const origin = project(view, size, { x: 0, z: 0 })
      const right = project(view, size, { x: 1, z: 0 })
      const ahead = project(view, size, { x: 0, z: 1 })
      paths.setAttribute('transform', `matrix(${right.x-origin.x} ${right.y-origin.y} ${ahead.x-origin.x} ${ahead.y-origin.y} ${origin.x} ${origin.y})`)
    }

    // Show the entire plan before play and in tactical pause, then only occupied routes.
    let mask = planning || !run.spawned ? (1 << lanes.length) - 1 : 0
    for (const group of run.groups) mask |= 1 << group.lane
    const next = mission.waves[run.cleared]
    const untilWave = next ? next.startSeconds - run.tick / ticksPerSecond : -1
    const approaching = untilWave > 0 && untilWave <= 7 ? incomingLanes(run) : []
    for (const lane of approaching) mask |= 1 << lane
    const marked = approaching.reduce((bits, index) => bits | 1 << index, 0)
    if (paths.dataset.incoming !== String(marked)) {
      paths.dataset.incoming = String(marked)
      lanes.forEach((lane, i) => lane.toggleAttribute('data-incoming', !!(marked & 1 << i)))
    }
    if (visible !== mask) {
      visible = mask
      lanes.forEach((lane, i) => lane.setAttribute('display', mask & (1 << i) ? 'inline' : 'none'))
    }
    if (previous !== run) {
      previous = run
      until = -1
    } else if (run.station < condition) {
      lost = (run.tick <= until ? lost : 0) + condition - run.station
      until = run.tick + 5 * ticksPerSecond
    }
    condition = run.station
    if (value.textContent !== String(condition)) value.textContent = String(condition)
    const capture = run.groups.find(g => g.captureUntil)?.captureUntil
    const damage = run.tick <= until ? de.breach + ' −' + lost : ''
    const warning = capture ? de.capture + ' · ' + Math.ceil((capture - run.tick) / ticksPerSecond) +
      ' ' + de.seconds + ' · −' + loss * 2 : ''
    const status = damage && warning ? damage + ' / ' + warning : damage || warning
    if (status !== report.textContent) {
      report.textContent = status
      report.hidden = !status
      layer.toggleAttribute('data-danger', !!status)
    }
  }
}
