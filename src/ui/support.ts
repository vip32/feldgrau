/** @file Handles direct bursts at selected squads and the paused air support overview. */

import { de } from '../content/de'
import { groupPosition, routes } from '../content/field'
import { pitch, project, scale, type Size, type View } from '../presentation/view'
import { rules, ticksPerSecond, type Run } from '../simulation/run'
import { volleyChoice, volleyTarget } from '../simulation/combat'
import type { Session } from '../simulation/session'
import { clock, points } from './mission'
import { icon } from './icons'
import './support.css'

const price = points(rules.raidPoints)

/** Bind the active squads to a keyboard and pointer preview, charging only after confirmation. */
export function support(overlay: HTMLElement, session: Session, committed: (notice: string) => void) {
  const gun = overlay.querySelector<HTMLButtonElement>('#volley')!
  const reload = gun.querySelector('small')!
  const button = overlay.querySelector<HTMLButtonElement>('#support')!
  const label = button.querySelector('small')!
  const dialog = document.createElement('dialog')
  dialog.id = 'air-order'
  dialog.setAttribute('aria-labelledby', 'air-title')
  dialog.innerHTML = `<svg class="roads" aria-hidden="true"><g></g><ellipse/><path/></svg>
    <div class="air-legend"><h2 id="air-title">${icon('flight')}${de.airTitle} · ${price}</h2>
      <p>${de.airInstructions}</p></div>
    <footer><button data-back>${de.cancel}</button>
      <div><button data-cycle="-1" aria-label="${de.previousTarget}">${icon('left')}</button>
      <output></output><button data-cycle="1" aria-label="${de.nextTarget}">${icon('right')}</button></div>
      <button data-launch>${de.launch}</button></footer>`
  overlay.append(dialog)
  const map = dialog.querySelector<SVGSVGElement>('.roads')!
  const output = dialog.querySelector('output')!
  const launch = dialog.querySelector<HTMLButtonElement>('[data-launch]')!
  let view: View
  let size: Size
  let chosen = 0

  function volley(id?: number) {
    const order = volleyChoice(session.preview, id)
    if (!order || order === 'blocked') {
      if (id !== undefined && session.preview.tick >= session.preview.volleyReady) {
        committed(order === 'blocked' ? de.blockedView : de.noCrew)
      }
      return
    }
    if (session.order({ kind: 'volley', group: order.group })) {
      committed(session.mode === 'paused' ? de.volleyQueued : '')
    }
  }

  function clickSquad(x: number, y: number) {
    const run = session.preview
    if (run.status !== 'holding') return false
    let best = Math.max(20, scale(view, size) * 1.55)
    let id: number | undefined
    for (const [index, group] of run.groups.entries()) {
      // The taller vehicle badges can clear both a roof and the normal hit radius.
      if (group.vehicle) {
        const area = overlay.querySelector('#groups')!.children[index]?.getBoundingClientRect()
        if (area && x >= area.left && x <= area.right && y >= area.top - 20 && y <= area.bottom) {
          volley(group.id)
          return true
        }
      }
      const p = project(view, size, groupPosition(group), 1.55)
      const distance = Math.hypot(x - p.x, y - p.y)
      if (distance <= best) {
        best = distance
        id = group.id
      }
    }
    if (id === undefined) return false
    volley(id)
    return true
  }

  function preview(index: number) {
    const groups = session.preview.groups
    chosen = (index + groups.length) % groups.length
    const squad = groups[chosen]
    const point = project(view, size, groupPosition(squad))
    const r = scale(view, size) * rules.bombRadius
    const ring = map.querySelector('ellipse')!
    ring.setAttribute('cx', String(point.x))
    ring.setAttribute('cy', String(point.y))
    ring.setAttribute('rx', String(r))
    ring.setAttribute('ry', String(r * Math.sin(pitch)))
    map.querySelector('path')!.setAttribute('d', `M${point.x-13},${point.y}h26m-13,-13v26`)
    output.value = de[squad.vehicle ?? squad.variant] + ' · ' + (chosen + 1) + '/' + groups.length
  }

  function paint() {
    map.querySelector('g')!.innerHTML = routes.map(path => `<polyline points="${path.map(p => {
      const { x, y } = project(view, size, p)
      return [x, y].join(',')
    }).join(' ')}"/>`).join('') + session.preview.groups.map(g => {
      const p = project(view, size, groupPosition(g))
      return `<circle cx="${p.x}" cy="${p.y}" r="${g.vehicle ? 9 : 6}"${g.vehicle ? ' class="vehicle"' : ''}/>`
    }).join('')
    preview(chosen)
  }

  function open() {
    if (button.disabled || dialog.open || !session.preview.groups.length) return
    chosen = 0
    dialog.showModal()
    paint()
    launch.focus()
  }
  dialog.querySelector<HTMLButtonElement>('[data-back]')!.onclick = () => dialog.close()
  for (const arrow of dialog.querySelectorAll<HTMLButtonElement>('[data-cycle]')) {
    arrow.onclick = () => preview(chosen + Number(arrow.dataset.cycle))
  }
  dialog.addEventListener('keydown', event => {
    if (event.key.startsWith('Arrow')) {
      event.preventDefault()
      preview(chosen + (event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1))
      launch.focus()
    }
  })
  map.addEventListener('click', event => {
    let best = Infinity
    session.preview.groups.forEach((g, i) => {
      const p = project(view, size, groupPosition(g))
      const distance = Math.hypot(event.clientX - p.x, event.clientY - p.y)
      if (distance < best) {
        best = distance
        chosen = i
      }
    })
    preview(chosen)
    launch.focus()
  })
  launch.onclick = () => {
    const { lane, progress } = session.preview.groups[chosen]
    if (session.order({ kind: 'raid', lane, progress })) {
      committed(session.mode === 'paused' ? de.raidQueued : de.raidConfirmed)
      dialog.close()
    }
  }
  function update(run: Run, camera: View, screen: Size) {
    view = camera
    size = screen
    if (dialog.open) paint()
    const cooling = run.raidReady > run.tick
    const empty = !run.groups.length
    const blocked = !volleyTarget(run)
    if (gun.disabled !== blocked) gun.disabled = blocked
    const remaining = run.volleyReady - run.tick
    const status = remaining > 0 ? clock(remaining / ticksPerSecond) : gun.disabled ? de.waiting : de.free
    if (reload.textContent !== status) reload.textContent = status
    const unavailable = run.commandPoints < rules.raidPoints
    const wait = run.raid ? de.incoming : cooling ? clock((run.raidReady - run.tick) / ticksPerSecond)
      : unavailable ? points(0) : empty ? de.waiting : price
    if (wait !== label.textContent) label.textContent = wait
    const disabled = cooling || empty || unavailable || run.status !== 'holding' || run.radio === 'pending'
    if (button.disabled !== disabled) button.disabled = disabled
  }
  return { open, update, volley, clickSquad, aiming: () => dialog.open }
}
