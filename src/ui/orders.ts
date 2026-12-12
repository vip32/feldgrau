/** @file Builds the tactical site plan, price previews, requests and end-of-run reports. */

import { story as text } from '../content/story'
import { aftermath, workshopState } from './story'
import { lines } from '../content/voice'
import { de } from '../content/de'
import { grid, groupPosition, positions, routes } from '../content/field'
import { mission } from '../content/mission'
import { sites, tracks } from '../content/yard'
import { nextWave, radius, rules, ticksPerSecond, workshopOpen, type Run } from '../simulation/run'
import { clock, money, points, recovery, schedule, type Sheet } from './mission'
import { icon } from './icons'

const { costs, delivery, station, waves } = mission
const cells = grid.map((_, i) => String.fromCharCode(65 + i))

/** Resolve an authored site ID to its localized building name or prepared grid cell label. */
export function siteName(id: string) {
  const site = sites.find(s => s.id === id)
  return site ? de.buildings[site.id] : de.cell + ' ' + cells[grid.findIndex(s => s.id === id)]
}

function sitePlan(run: Run, id: string, upgrade: boolean) {
  const target = positions.find(p => p.id === id)!
  const post = run.posts.find(p => p.id === id)
  const circle = (branch: 'capacity' | 'range' | null) =>
    `<circle class="reach" cx="${target.x}" cy="${-target.z}" r="${radius({ id, upgrade: branch })}"/>`
  return `<div class="plan">
    <svg viewBox="-39 -24 78 48" aria-hidden="true">
      <defs><pattern id="cells" x="-1" y="-7.5" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M8 0H0V8" fill="none" stroke="#a9a487" opacity=".3" stroke-width=".2"/>
      </pattern></defs>
      <rect x="-39" y="-24" width="78" height="48" fill="url(#cells)"/>
      ${tracks.map(z=>`<path d="M-39 ${-z}h78" stroke="#918e77" stroke-dasharray=".3 1" stroke-width="2.2"/>
        <path d="M-39 ${-z-.8}h78M-39 ${-z+.8}h78" stroke="#918e77" stroke-width=".28"/>`).join('')}
      ${sites.map(s=>`<rect x="${s.x-s.width/2}" y="${-s.z-s.depth/2}" width="${s.width}" height="${s.depth}" fill="#727465"/>`).join('')}
      ${routes.map(path=>`<polyline points="${path.map(p=>[p.x,-p.z].join(',')).join(' ')}"
        fill="none" stroke="#ff8d70" stroke-width=".55" stroke-dasharray="1 .6"/>`).join('')}
      ${run.groups.map(group=>{
        const p = groupPosition(group)
        return `<circle cx="${p.x}" cy="${-p.z}" r=".85" fill="#ff927a"/>`
      }).join('')}
      ${upgrade && !post?.upgrade ? circle('range') : ''}
      ${circle(post?.upgrade ?? null)}
    </svg>
    ${positions.map((p,i) => {
      const occupied = run.posts.some(post => post.id === p.id)
      const locked = p.id === 'workshop' && !workshopOpen(run)
      const title = siteName(p.id) + ' · ' + (locked ? text.locked : occupied ? de.occupied : de.available)
      return `<button data-site-choice="${p.id}" style="left:${50+p.x/78*100}%;top:${50-p.z/48*100}%"
          title="${title}" aria-label="${title}" aria-pressed="${p.id === id}" class="${locked ? 'locked' : occupied ? 'occupied' : ''}">
          ${i < sites.length ? i + 1 : cells[i - sites.length]}</button>`
    }).join('')}
  </div>`
}

const cancel = `<button data-play="cancel">${de.cancel}</button>`

function choice(key: keyof typeof costs, rm: number, blocked: string, effect: string) {
  const cost = costs[key]
  const priority = key === 'priorityPoints'
  const format = priority ? points : money
  const reason = blocked || (rm < cost ? (priority ? de.noPoints : de.noMoney) : '')
  const name = priority ? 'priority' : key
  return `<button class="choice" data-issue="${name}" ${reason ? 'disabled' : ''}>
    <span>${de[name]}<b>${format(cost)}</b></span><small>${effect}</small>
    <small>${reason || format(rm) + ' → ' + format(rm - cost)}</small></button>`
}

function requests(run: Run) {
  const remaining = (run.priorityUntil - run.tick) / ticksPerSecond
  const state = de.deliveryState[run.delivery]
  const open = run.delivery === 'open'
  return `<p>${de.plans.request}</p><ol>${schedule(run.arrivalSeconds)}</ol>
    <h3>${state} · ${de.spaces} ${open ? delivery.spaces : 0} / ${delivery.spaces}</h3>
    ${choice('delivery', run.rm, open ? '' : state, '+' + money(rules.deliveryReward) + ' · ' + clock(run.arrivalSeconds))}
    ${choice('priorityPoints', run.commandPoints, remaining > 0 ? de.active + ' · ' + clock(remaining) : '',
      de.boost + ' ' + rules.prioritySeconds + ' ' + de.seconds)}
    ${run.commandPoints < mission.budget.commandPoints ?
      `<p>${de.refill} ${clock(rules.rechargeSeconds - (run.tick/ticksPerSecond) % rules.rechargeSeconds)}</p>` : ''}`
}

function placement(run: Run, id: string, sheet: 'build' | 'upgrade') {
  const post = run.posts.find(p => p.id === id)
  const cell = grid.some(p => p.id === id)
  const upgrade = sheet === 'upgrade'
  const locked = id === 'workshop' && !workshopOpen(run)
  const reason = !post ? de.requirePost : post.upgrade ? de.fixed : ''
  const state = locked ? workshopState(run) : post?.upgrade ? de[post.upgrade] : post ? de.occupied : de.available
  return `<p>${de.plans[sheet]}</p><div class="placement">
    <div>${sitePlan(run, id, upgrade)}
      <small>${de.occupy} · ${money(costs.occupy)} &nbsp; / &nbsp; ${de.newSite} · ${money(costs.build)}</small></div>
    <div>
      <h3>${siteName(id)} <em>${state}</em></h3>
      ${upgrade ? choice('capacity', run.rm, reason, de.capacityEffect) +
        choice('range', run.rm, reason, de.rangeEffect + ' · ' + radius({id,upgrade:null}) + ' → ' + radius({id,upgrade:'range'}))
        : choice(cell ? 'build' : 'occupy', run.rm, locked ? text.untilDusk : post ? de.occupied : '', de.automatic)}
      ${post && !upgrade ? `<button class="switch" data-sheet="upgrade">${icon('upgrade')}${de.upgrade}</button>` : ''}
      ${!post && upgrade ? `<button class="switch" data-sheet="build">${icon('build')}${de.build}</button>` : ''}
    </div>
  </div>`
}

/** Return a price and effect preview using the projected balance after any queued orders. */
export function orderSheet(run: Run, id: string, sheet: Sheet, paused: boolean) {
  const body = sheet === 'request' ? requests(run) : placement(run, id, sheet)
  return `${body}<footer><small>${paused ? de.queue : de.money + ' · ' + money(run.rm) + ' · ' + points(run.commandPoints)}</small>${cancel}</footer>`
}

/** Confirm a time jump with explicit warning of any booking deadline crossed. */
export function earlySheet(run: Run) {
  const start = nextWave(run)!
  const missed = run.delivery === 'open' && start >= delivery.bookingClosesSeconds
  return `<h3>${de.wave} ${run.cleared + 1} · ${clock(start)} · +${money(rules.earlyReward)}</h3>
    <p>${de.skipWarning}</p>
    ${missed ? `<p class="warning">${de.earlyRisk}</p>` : ''}
    ${run.carriage === 'open' && start >= mission.story.defaultSeconds ? `<p class="warning">${text.warning}</p>` : ''}
    ${!run.posts.length ? `<p class="warning">${de.unprotected}</p>` : ''}
    <footer>${cancel}<button class="go" data-play="jump">${de.early}</button></footer>`
}

/** Ask before replacing a run and discarding its checkpoint. */
export function restartSheet() {
  return `<p>${de.resetWarning}</p><footer>${cancel}<button class="go" data-play="reset">${de.restart}</button></footer>`
}

/** Summarize the frozen terminal state and offer the available recovery actions. */
export function report(run: Run) {
  const won = run.status === 'departed'
  const breaches = (station.initial - run.station) / station.lossPerBreach
  const held = run.spawned - run.groups.length - breaches
  const rows = [[de.elapsed, clock(Math.floor(run.tick / ticksPerSecond))], [de.condition, run.station + ' / ' + station.initial],
    [de.held, held + ' / ' + waves.reduce((sum,w) => sum + w.count, 0)], [de.delivery, de.deliveryState[run.delivery]], [de.money, money(run.rm)]]
  return `<div class="debrief"><div class="figures"><div id="outcome" data-status="${run.status}">
      <strong>${de[run.status]}</strong><p>${won ? de.departedReason : de.stationLostReason}</p>
    <p class="transcript">${won ? lines.departed.text : lines.lost.text}</p>
    </div><dl>${rows.map(([key,value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>
    </div>${aftermath(run)}</div><footer class="recover">${recovery}</footer>`
}
