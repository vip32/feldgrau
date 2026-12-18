/** @file Handles direct bursts at selected squads and the paused air support overview. */

import { de } from '../content/de'
import { groupPosition, routes } from '../content/field'
import { pitch, project, scale, type Size, type View } from '../presentation/view'
import { rules, ticksPerSecond, type Run } from '../simulation/run'
import { blastRadius } from '../simulation/rules'
import { strikeTarget, suggestedStrike, volleyChoice, volleyTarget } from '../simulation/combat'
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
  dialog.innerHTML = `<svg class="roads" aria-hidden="true"><g></g><ellipse/><path class="lead"/><path class="sight"/></svg>
    <div class="air-legend"><h2 id="air-title">${icon('flight')}${de.airTitle} · ${price}</h2>
      <p>${de.airInstructions}</p></div>
    <footer><button data-back>${de.cancel}</button>
      <div><button data-cycle="-1" aria-label="${de.previousTarget}">${icon('left')}</button>
      <output></output><button data-cycle="1" aria-label="${de.nextTarget}">${icon('right')}</button></div>
      <button data-launch>${de.launch}</button></footer>`
  const receipt = document.createElement('output')
  receipt.id = 'strike-result'
  receipt.hidden = true
  overlay.append(dialog, receipt)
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
    const run = session.preview
    const groups = run.groups
    chosen = (index + groups.length) % groups.length
    const squad = groups[chosen]
    const from = project(view, size, groupPosition(squad))
    const point = project(view, size, groupPosition(strikeTarget(run, squad)))
    const r = scale(view, size) * blastRadius(run)
    map.querySelector('.lead')!.setAttribute('d', `M${from.x},${from.y}L${point.x},${point.y}`)
    map.querySelectorAll('circle').forEach((dot, i) => dot.classList.toggle('selected', i === chosen))
    const ring = map.querySelector('ellipse')!
    ring.setAttribute('cx', String(point.x))
    ring.setAttribute('cy', String(point.y))
    ring.setAttribute('rx', String(r))
    ring.setAttribute('ry', String(r * Math.sin(pitch)))
    map.querySelector('.sight')!.setAttribute('d', `M${point.x-13},${point.y}h26m-13,-13v26`)
    output.value = de[squad.vehicle ?? squad.variant] + ' · ' + (chosen + 1) + '/' + groups.length
  }

  function paint() {
    map.querySelector('g')!.innerHTML = routes.map(path => `<polyline points="${path.map(p => {
      const { x, y } = project(view, size, p)
      return [x, y].join(',')
    }).join(' ')}"/>`).join('') + session.preview.groups.map(g => {
      const p = project(view, size, groupPosition(g))
      const aim = project(view, size, groupPosition(strikeTarget(session.preview, g)))
      const ghost = session.preview.ruleVersion >= 12 ? `<path class="estimate" d="M${aim.x},${aim.y-4}l4,4 -4,4 -4,-4Z"/>` : ''
      return ghost + `<circle cx="${p.x}" cy="${p.y}" r="${g.vehicle ? 9 : 6}"${g.vehicle ? ' class="vehicle"' : ''}/>`
    }).join('')
    preview(chosen)
  }

  function open() {
    if (button.disabled || dialog.open || !session.preview.groups.length) return
    chosen = suggestedStrike(session.preview)
    dialog.querySelector('p')!.textContent = session.preview.ruleVersion >= 12 ? de.leadInstructions : de.airInstructions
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
      for (const target of [g, strikeTarget(session.preview, g)]) {
        const p = project(view, size, groupPosition(target))
        const distance = Math.hypot(event.clientX - p.x, event.clientY - p.y)
        if (distance < best) {
          best = distance
          chosen = i
        }
      }
    })
    preview(chosen)
    launch.focus()
  })
  launch.onclick = () => {
    const run = session.preview
    if (session.order(strikeTarget(run, run.groups[chosen]))) {
      committed(session.mode === 'paused' ? de.raidQueued : de.raidConfirmed)
      dialog.close()
    }
  }
  function update(run: Run, camera: View, screen: Size) {
    view = camera
    size = screen
    if (dialog.open) paint()
    const hit = run.events.find(event => event.strike)
    receipt.hidden = !hit?.strike || run.status !== 'holding'
    if (hit?.strike) {
      const { hits, kills, suppressed } = hit.strike
      const result = de.strikeReport(hits, kills, suppressed)
      if (receipt.value !== result) receipt.value = result
      const spot = project(view, size, hit.to, 4)
      receipt.style.left = `clamp(min(13em, 50%), ${spot.x}px, max(100% - 13em, 50%))`
      receipt.style.top = `clamp(3em, ${spot.y}px, 98%)`
    }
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
