/** @file Keeps selectable posts and group condition markers aligned with the yard and minimap. */

import { groupPosition, positions, routes } from '../content/field'
import { de } from '../content/de'
import { signalHeight } from '../presentation/defenses'
import { project, type Size, type View } from '../presentation/view'
import { endurance } from '../simulation/combat'
import { workshopOpen, type Run } from '../simulation/run'
import { siteName } from './orders'
import { icon } from './icons'

/** Bind reusable screen markers and the live layer of the minimap to the current view. */
export function battleMarkers(overlay: HTMLElement) {
  const flags = [...overlay.querySelectorAll<HTMLButtonElement>('[data-position]')]
  const groups = overlay.querySelector<HTMLElement>('#groups')!
  const map = overlay.querySelector('.overview svg')!
  map.insertAdjacentHTML('beforeend', `<g>${routes.map(path => `<polyline points="${path.map(p => [p.x,-p.z].join(',')).join(' ')}"
    stroke="#fc8568" stroke-dasharray="2 1" stroke-width=".8" fill="none"/>`).join('')}</g><g id="units"></g>`)
  const units = map.querySelector('#units')!
  // Keep the roof buttons reachable beneath the clock, including its news row.
  // Cache layout outside the draw loop to avoid a style flush per post and tick.
  const clock = overlay.querySelector<HTMLElement>('.console')!
  let bounds = clock.getBoundingClientRect()
  new ResizeObserver(() => { bounds = clock.getBoundingClientRect() }).observe(clock)
  let roster = ''
  return (view: View, size: Size, run: Run, ready: boolean) => {
    const key = run.posts.map(p => p.id + p.upgrade).join(',') + '/' + run.groups.map(g => g.id).join(',')
    if (key !== roster) {
      units.innerHTML = run.posts.map(post => {
        const p = positions.find(s => s.id === post.id)!
        return `<rect x="${p.x-1.6}" y="${-p.z-1.6}" width="3.2" height="3.2" fill="#ffce84" stroke="#15191b" stroke-width=".6"/>`
      }).join('') + run.groups.map(g =>
        `<circle r="${g.variant === 'guard' ? 1.9 : 1.3}" fill="${g.variant === 'runner' ? '#ffd567' : '#ff6041'}"/>`).join('')
      groups.innerHTML = run.groups.map(g => `<i data-variant="${g.variant}"></i>`).join('')
      roster = key
    }
    const flagPoints: { x: number; y: number }[] = []
    flags.forEach((flag,i) => {
      const target = positions[i]
      const post = run.posts.find(p => p.id === target.id)
      const height = post ? signalHeight(target, post.upgrade) + .25 : target.height + .7
      const pixel = project(view, size, target, height)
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
      const suppressed = !!post && post.disabledUntil > run.tick
      const state = post?.upgrade ?? (post ? 'occupied' : target.height ? 'available' : 'cell')
      const alarm = suppressed ? de.suppressed : ''
      flag.style.setProperty('--pressure', (post ? post.pressure / endurance(post) * 100 : 0) + '%')
      if (flag.dataset.state !== state || flag.dataset.alarm !== alarm) {
        flag.dataset.state = state
        flag.dataset.alarm = alarm
        flag.title = siteName(target.id) + ' · ' + (alarm || (state === 'cell' ? de.build : de[state]))
        flag.setAttribute('aria-label', flag.title)
        flag.innerHTML = suppressed ? '!' : state === 'cell' ? String.fromCharCode(65 + i - 4) + '+'
          : icon(post ? post.upgrade ? 'command' : 'wave' : 'plus')
      }
      flag.style.transform = `translate(${pixel.x}px,${pixel.y}px) translate(-50%,-100%)`
    })
    run.groups.forEach((g,i) => {
      const point = groupPosition(g)
      const p = project(view,size,point,2.4)
      const bar = groups.children[i] as HTMLElement
      bar.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`
      bar.style.setProperty('--health', g.health / g.maxHealth * 100 + '%')
      units.children[run.posts.length+i].setAttribute('transform', `translate(${point.x},${-point.z})`)
    })
  }
}
