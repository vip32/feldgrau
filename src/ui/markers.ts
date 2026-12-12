/** @file Keeps selectable posts and group condition markers aligned with the yard and minimap. */

import { groupPosition, positions, routes } from '../content/field'
import { de } from '../content/de'
import { signalHeight } from '../presentation/defenses'
import { project, type Size, type View } from '../presentation/view'
import type { Run } from '../simulation/run'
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
  let roster = ''
  return (view: View, size: Size, run: Run, ready: boolean) => {
    const key = run.posts.map(p => p.id + p.upgrade).join(',') + '/' + run.groups.map(g => g.id).join(',')
    if (key !== roster) {
      units.innerHTML = run.posts.map(post => {
        const p = positions.find(s => s.id === post.id)!
        return `<rect x="${p.x-1.6}" y="${-p.z-1.6}" width="3.2" height="3.2" fill="#ffce84" stroke="#15191b" stroke-width=".6"/>`
      }).join('') + run.groups.map(() => '<circle r="1.7" fill="#ff6041"/>').join('')
      groups.innerHTML = run.groups.map(() => '<i></i>').join('')
      roster = key
    }
    flags.forEach((flag,i) => {
      const target = positions[i]
      const post = run.posts.find(p => p.id === target.id)
      const height = post ? signalHeight(target, post.upgrade) + .25 : target.height + .7
      const pixel = project(view, size, target, height)
      // Keep roof buttons below the clock on very short landscape displays.
      if (size.height < 440 && target.height && !post) {
        pixel.y = Math.max(pixel.y, target.id === 'tower' ? 82 : 130)
      }
      flag.hidden = (!post && (!ready || !target.height)) || pixel.y < 34 || pixel.y > size.height || pixel.x < 0 || pixel.x > size.width
      if (flag.hidden) return
      const state = post?.upgrade ?? (post ? 'occupied' : 'available')
      if (flag.dataset.state !== state) {
        flag.dataset.state = state
        flag.title = siteName(target.id) + ' · ' + de[state]
        flag.setAttribute('aria-label', flag.title)
        flag.innerHTML = icon(post ? post.upgrade ? 'command' : 'wave' : 'plus')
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
