/** @file Keeps selectable posts and group condition markers aligned with the yard and minimap. */

import { groupPosition, positions, routes } from '../content/field'
import { refinement as extra } from '../content/refinement'
import { mission } from '../content/mission'
import { de } from '../content/de'
import { signalHeight } from '../presentation/defenses'
import { reservePose } from '../presentation/vehicles'
import { project, type Size, type View } from '../presentation/view'
import { endurance } from '../simulation/combat'
import { rules, ticksPerSecond, workshopOpen, type Group, type Run } from '../simulation/run'
import { siteName } from './orders'
import { icon } from './icons'
import { stationPin } from './station'
import { silhouette } from './forecast'

const transform = ({ x,y }: { x: number; y: number }) => `translate(${x}px,${y}px) translate(-50%,-100%)`

/** Bind reusable screen markers and the live layer of the minimap to the current view. */
export function battleMarkers(overlay: HTMLElement) {
  const details = overlay.querySelector<HTMLElement>('#post-action')!
  const flags = [...overlay.querySelectorAll<HTMLButtonElement>('[data-position]')]
  for (const flag of flags) {
    const show = () => {
      const area = flag.getBoundingClientRect()
      details.textContent = flag.dataset.hint ?? ''
      details.style.left = Math.max(110, Math.min(innerWidth - 110, area.x + area.width / 2)) + 'px'
      details.style.top = (area.y < 60 ? area.bottom + 5 : area.y - 48) + 'px'
      details.hidden = false
    }
    flag.onpointerenter = show
    flag.onfocus = () => { if (flag.matches(':focus-visible')) show() }
    flag.onpointerleave = flag.onblur = flag.onclick = () => { details.hidden = true }
  }
  let pointer = { x: -1e4, y: -1e4 }
  window.addEventListener('pointermove', event => { pointer = { x: event.clientX, y: event.clientY } })
  const reserve = overlay.querySelector<HTMLButtonElement>('#reserve-flag')!
  const links = overlay.querySelector<SVGSVGElement>('#escorts')!
  const groups = overlay.querySelector<HTMLElement>('#groups')!
  const map = overlay.querySelector('.overview svg')!
  map.insertAdjacentHTML('beforeend', `<g>${routes.map(path => `<polyline points="${path.map(p => [p.x,-p.z].join(',')).join(' ')}"
    stroke="#fc8568" stroke-dasharray="2 1" stroke-width=".8" fill="none"/>`).join('')}</g>${stationPin}<g id="units"></g>`)
  const units = map.querySelector('#units')!
  // Keep the roof buttons reachable beneath the clock, including its news row.
  // Cache layout outside the draw loop to avoid a style flush per post and tick.
  const clock = overlay.querySelector<HTMLElement>('.console')!
  const banner = overlay.querySelector<HTMLElement>('.location')!
  const operations = overlay.querySelector<HTMLElement>('#operations')!
  let bounds = clock.getBoundingClientRect()
  let title = banner.getBoundingClientRect()
  let left = operations.getBoundingClientRect()
  const layout = new ResizeObserver(() => {
    bounds = clock.getBoundingClientRect()
    title = banner.getBoundingClientRect()
    left = operations.getBoundingClientRect()
  })
  for (const element of [clock, banner, operations]) layout.observe(element)
  let roster = ''
  return (view: View, size: Size, run: Run, ready: boolean) => {
    const key = run.posts.map(p => p.id + p.upgrade).join(',') + '/' + run.groups.map(g => g.id + (g.vehicle ?? g.variant) + (g.linked ? '+' : '')).join(',')
    if (key !== roster) {
      units.innerHTML = run.posts.map(post => {
        const p = positions.find(s => s.id === post.id)!
        return `<rect x="${p.x-1.6}" y="${-p.z-1.6}" width="3.2" height="3.2" fill="${post.upgrade === 'aa' ? '#86e4e6' : '#ffce84'}" stroke="#15191b" stroke-width=".6"/>`
      }).join('') + run.groups.map(g =>
        `<circle r="${g.vehicle ? 2.4 : g.variant === 'guard' ? 1.9 : 1.3}" fill="${g.variant === 'runner' ? '#ffd567' : '#ff6041'}"
          stroke="${g.vehicle ? '#fff1cb' : 'none'}" stroke-width=".6"/>`).join('')
      groups.innerHTML = run.groups.map(g => g.vehicle ?
        `<i data-vehicle="${g.vehicle}">${silhouette(g.vehicle)}${g.vehicle === 'truck' ? '<u></u>' : ''}<b></b></i>` :
        `<i data-variant="${g.variant}"${g.linked ? ' data-linked' : ''}></i>`).join('')
      links.innerHTML = run.groups.filter(g => g.linked).map(() => '<line/>').join('')
      roster = key
    }
    const flagPoints: { x: number; y: number }[] = []
    flags.forEach((flag,i) => {
      const target = positions[i]
      const post = run.posts.find(p => p.id === target.id)
      const height = post ? signalHeight(target, post.upgrade) + .25 : target.height + .7
      const pixel = project(view, size, target, height)
      const short = size.height < 540 || size.width <= 860
      if (target.height && pixel.x < title.right + 14 && pixel.y > -32) {
        pixel.y = Math.max(pixel.y, title.bottom + (short ? 26 : 36))
      }
      if (pixel.x >= 0 && pixel.x < left.right + 13 && pixel.y >= left.top && pixel.y < left.bottom + 26) {
        pixel.x = left.right + 15
      }
      // Keep roof buttons below the clock on very short landscape displays.
      if (size.height < 440 && target.height && !post) {
        pixel.y = Math.max(pixel.y, target.id === 'tower' ? 82 : 130)
      }
      const spare = target.id === 'workshop'
      const available = spare ? workshopOpen(run) : ready || !target.height
      flag.hidden = (!post && !available) || pixel.y < 34 || pixel.y > size.height || pixel.x < 0 || pixel.x > size.width
      if (flag.hidden) return
      if (target.height && pixel.x > bounds.left - 14 && pixel.x < bounds.right + 14) {
        pixel.y = Math.max(pixel.y, bounds.bottom + (size.height < 540 ? 26 : 36))
      }
      // At some bearings the projected edge of a roof is directly above a
      // ground post. Keep the second button clickable at laptop scale.
      if (!target.height) {
        while (flagPoints.some(p => Math.abs(p.x - pixel.x) < 30 && Math.abs(p.y - pixel.y) < 26)) {
          pixel.y += 27
        }
      }
      flagPoints.push(pixel)
      const remaining = post ? Math.ceil((post.disabledUntil - run.tick) / ticksPerSecond) : 0
      const state = post?.upgrade ?? (post ? 'occupied' : target.height ? 'available' : 'cell')
      const damage = post?.lost ? 'lost' : post?.damaged ? 'damaged' : ''
      const alarm = !post?.lost && remaining > 0 ? de.recovery + ' ' + remaining + ' ' + de.seconds : ''
      const pressure = post && post.upgrade !== 'aa' ? de.pressure + ' ' + post.pressure + '/' + endurance(run, post) : ''
      const coverage = run.air?.targets.includes(target.id) ? run.air.covered.includes(target.id) ? 'covered' : 'exposed' : ''
      const mastered = post?.mastered || false
      const veteran = post?.veteran || false
      const relief = mastered && state === 'capacity' && !post?.reliefUsed
      flag.style.setProperty('--pressure', (post ? post.pressure / endurance(run, post) * 100 : 0) + '%')
      if (flag.dataset.damage !== damage || flag.dataset.pressure !== pressure || flag.dataset.state !== state || flag.dataset.alarm !== alarm || (flag.dataset.coverage ?? '') !== coverage ||
          flag.hasAttribute('data-mastered') !== mastered || flag.hasAttribute('data-veteran') !== veteran ||
          flag.hasAttribute('data-relief') !== relief) {
        flag.dataset.damage = damage
        const action = post?.lost ? 'replace' : post?.damaged ? 'repair' : !post ? target.height ? 'occupy' : 'build' : null
        flag.dataset.hint = siteName(target.id) + ' · ' + (action ? de[action] + ' ' + mission.costs[action] + ' ' + de.currency : post?.mastered ? extra.select : de.upgrade)
        flag.dataset.pressure = pressure
        flag.dataset.state = state
        flag.dataset.alarm = alarm
        if (coverage) flag.dataset.coverage = coverage
        else delete flag.dataset.coverage
        flag.toggleAttribute('data-mastered', mastered)
        flag.toggleAttribute('data-veteran', veteran)
        flag.toggleAttribute('data-relief', relief)
        const label = [siteName(target.id), state === 'cell' ? de.build : de[state], veteran && de.veteran, damage && extra[damage],
          post?.mastered && post.upgrade && de.mastery[post.upgrade], alarm || pressure, !alarm && coverage && de[coverage]].filter(Boolean).join(' · ')
        flag.setAttribute('aria-label', label)
        flag.innerHTML = post?.lost ? '×' : alarm ? remaining + 's' : post?.damaged ? '!' : coverage ? icon('flight') : state === 'cell' ? String.fromCharCode(65 + i - 4) + '+'
          : icon(state === 'aa' ? 'flight' : state === 'range' ? 'home' : post ? post.upgrade ? 'command' : 'wave' : 'plus')
      }
      flag.style.transform = transform(pixel)
    })
    reserve.hidden = !run.reserve
    if (run.reserve) {
      const pixel = project(view, size, reservePose(run.reserve, run.tick), 2.55)
      const remaining = Math.ceil((run.reserve.arriveTick - run.tick) / ticksPerSecond)
      const label = remaining > 0 ? String(remaining) : de.reserveBadge
      if (reserve.textContent !== label || reserve.dataset.site !== run.reserve.site) {
        reserve.textContent = label
        reserve.dataset.site = run.reserve.site
        reserve.title = de.reserve + ' · ' + siteName(run.reserve.site) + ' (L)'
      }
      if (flagPoints.some(p => Math.abs(p.x - pixel.x) < 30 && Math.abs(p.y - pixel.y) < 26)) pixel.x += 28
      reserve.style.transform = transform(pixel)
    }
    // At laptop scale the eastern road passes behind the mission clock.
    // Hang those badges below the silhouette until the full icon fits above it.
    function vehicleMarker(g: Group, point = groupPosition(g)) {
      const at = project(view, size, point, g.vehicle === 'car' ? 3.65 : 3.15)
      const short = size.height < 540
      if (at.y >= 0 && at.y < bounds.bottom + 27 && at.x >= bounds.left - 20 && at.x < bounds.right + (short ? 112 : 20)) {
        at.y = Math.max(bounds.bottom + (short ? 42 : 28), project(view, size, point).y + 33)
      }
      return at
    }
    let connection = 0
    run.groups.forEach((g,i) => {
      const point = groupPosition(g)
      const p = g.vehicle ? vehicleMarker(g,point) : project(view,size,point,2.4)
      const bar = groups.children[i] as HTMLElement
      bar.style.transform = transform(p)
      bar.style.setProperty('--health', g.health / g.maxHealth * 100 + '%')
      bar.toggleAttribute('data-suppressed', (g.suppressedUntil ?? 0) > run.tick)
      bar.toggleAttribute('data-intact', !g.vehicle && g.health === g.maxHealth &&
        Math.abs(pointer.x - p.x) + Math.abs(pointer.y - p.y - 9) > 31)
      if (g.vehicle) {
        bar.toggleAttribute('data-slow', (g.slowUntil ?? 0) > run.tick)
        const label = bar.lastElementChild as HTMLElement
        const countdown = g.captureUntil ? String(Math.ceil((g.captureUntil - run.tick) / ticksPerSecond)) : ''
        if (label.textContent !== countdown) label.textContent = countdown
        if (g.vehicle === 'truck') {
          const stop = project(view,size,groupPosition({ lane: g.lane, progress: rules.truckStop }))
          bar.querySelector('u')!.style.transform = `translate(${stop.x-p.x}px,${stop.y-p.y}px)`
        }
      }
      if (g.linked) {
        const escort = run.groups.find(car => car.id === g.escort)
        if (escort) {
          const end = vehicleMarker(escort)
          const line = links.children[connection++]
          line.setAttribute('x1', String(p.x))
          line.setAttribute('y1', String(p.y))
          line.setAttribute('x2', String(end.x))
          line.setAttribute('y2', String(end.y))
        }
      }
      units.children[run.posts.length+i].setAttribute('transform', `translate(${point.x},${-point.z})`)
    })
  }
}
