/** @file Builds the tactical site plan, price previews, requests and end-of-run reports. */

import { refinement as extra } from '../content/refinement'
import { difficultyText, historyPanel } from './refinement'
import { experience } from '../simulation/crew'
import { costsFor, damageDelay, prioritySeconds, towerRelief } from '../simulation/rules'
import { endurance } from '../simulation/combat'
import { story as text } from '../content/story'
import { aftermath, apReminder, workshopState } from './story'
import { lines } from '../content/voice'
import { de } from '../content/de'
import { stationPin } from './station'
import { grid, groupPosition, positions, routes } from '../content/field'
import { mission } from '../content/mission'
import { ruins, sites, tracks } from '../content/yard'
import { coverage } from './coverage'
import { balance, nextWave, radius, rules, ticksPerSecond, workshopOpen, type Order, type Post, type Run } from '../simulation/run'
import { clock, money, points, recovery, schedule, type Sheet } from './mission'
import { icon } from './icons'
import { composition } from './forecast'

const { costs, delivery, station } = mission
const cells = grid.map((_, i) => String.fromCharCode(65 + i))

/** Resolve an authored site ID to its localized building name or prepared grid cell label. */
export function siteName(id: string) {
  const site = sites.find(s => s.id === id)
  return site ? de.buildings[site.id] : de.cell + ' ' + cells[grid.findIndex(s => s.id === id)]
}

function sitePlan(run: Run, id: string, sheet: Sheet) {
  const target = positions.find(p => p.id === id)!
  const post = run.posts.find(p => p.id === id)
  const reserve = sheet === 'request'
  const compare = sheet === 'upgrade' && !post?.upgrade
  const ground = reserve || post?.upgrade !== 'aa'
  return `<div class="plan">
    <svg viewBox="-39 -24 78 54" aria-hidden="true">
      <defs><pattern id="cells" x="-1" y="-7.5" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M8 0H0V8" fill="none" stroke="#a9a487" opacity=".3" stroke-width=".2"/>
      </pattern></defs>
      <rect x="-39" y="-24" width="78" height="54" fill="url(#cells)"/>
      ${tracks.map(z=>`<path d="M-39 ${-z}h78" stroke="#918e77" stroke-dasharray=".3 1" stroke-width="2.2"/>
        <path d="M-39 ${-z-.8}h78M-39 ${-z+.8}h78" stroke="#918e77" stroke-width=".28"/>`).join('')}
      ${ruins.map(s=>`<rect x="${s.x-s.width/2}" y="${-s.z-s.depth/2}" width="${s.width}" height="${s.depth}" fill="#4a423b"/>`).join('')}
      ${sites.map(s=>`<rect x="${s.x-s.width/2}" y="${-s.z-s.depth/2}" width="${s.width}" height="${s.depth}" fill="#727465"/>`).join('')}
      ${compare ? coverage(target, 'range', true) : ''}
      ${ground ? coverage(target, reserve ? 'reserve' : post?.upgrade ?? null) : ''}
      ${routes.map(path=>`<polyline points="${path.map(p=>[p.x,-p.z].join(',')).join(' ')}"
        fill="none" stroke="#ff8d70" stroke-width=".55" stroke-dasharray="1 .6"/>`).join('')}
      ${stationPin}
      ${run.groups.map(group=>{
        const p = groupPosition(group)
        return `<circle cx="${p.x}" cy="${-p.z}" r=".85" fill="#ff927a"/>`
      }).join('')}
    </svg>
    ${positions.map((p,i) => {
      if (reserve && p.height) return ''
      const occupied = run.posts.find(post => post.id === p.id)
      const locked = p.id === 'workshop' && !workshopOpen(run)
      const title = siteName(p.id) + ' · ' + (locked ? text.locked : occupied?.lost ? extra.lost : occupied?.damaged ? extra.damaged : occupied ? de[occupied.upgrade ?? 'occupied'] : de.available)
      return `<button ${reserve ? 'data-reserve-site' : 'data-site-choice'}="${p.id}" style="left:${50+p.x/78*100}%;top:${(24-p.z)/54*100}%"
          title="${title}" aria-label="${title}" aria-pressed="${p.id === id}" class="${locked ? 'locked' : occupied ? 'occupied' : ''}">
          ${i < sites.length ? i + 1 : cells[i - sites.length]}</button>`
    }).join('')}
  </div>
    ${ground ? `<small class="coverage">${de.coverage}${compare ? ' &nbsp; ' + de.extendedCoverage : ''}</small>` : ''}`
}

const cancel = `<button data-play="cancel">${de.cancel}</button>`

function choice(key: keyof typeof costs, rm: number, blocked: string, effect: string, label?: string, cost: number = costs[key]) {
  const priority = key === 'priorityPoints'
  const format = priority ? points : money
  const reason = blocked || (rm < cost ? (priority ? de.noPoints : de.noMoney) : '')
  const name = priority ? 'priority' : key
  return `<button class="choice" data-issue="${name}" ${reason ? 'disabled' : ''}>
    <span>${label ?? de[name]}<b>${format(cost)}</b></span><small>${effect}</small>
    <small>${reason || format(rm) + ' → ' + format(rm - cost)}</small></button>`
}

function requests(run: Run, id: string) {
  const remaining = (run.priorityUntil - run.tick) / ticksPerSecond
  const state = de.deliveryState[run.delivery]
  const open = run.delivery === 'open'
  const { reserve } = run
  const moving = reserve && reserve.arriveTick > run.tick
  const transit = moving ? de.moving + ' · ' + clock((reserve.arriveTick - run.tick) / ticksPerSecond) : ''
  const locked = run.cleared < 3 ? de.reserveLocked : transit || (reserve?.site === id ? de.stationed : '')
  return `<div class="requests"><section><p>${de.plans.request}</p><ol>${schedule(run.arrivalSeconds)}</ol>
    <h3>${state} · ${de.spaces} ${open ? delivery.spaces : 0} / ${delivery.spaces}</h3>
    ${choice('delivery', run.rm, open ? '' : state, '+' + money(rules.deliveryReward) + ' · ' + clock(run.arrivalSeconds))}
    ${choice('priorityPoints', run.commandPoints, remaining > 0 ? de.active + ' · ' + clock(remaining) : '',
      de.boost + ' ' + prioritySeconds(run) + ' ' + de.seconds)}
    ${run.commandPoints < mission.budget.commandPoints ?
      `<p>${de.refill} ${clock(rules.rechargeSeconds - (run.tick/ticksPerSecond) % rules.rechargeSeconds)}</p>` : ''}
    </section><section>
      <h3>${de.reserve} <em>${reserve ? siteName(reserve.site) : run.cleared < 3 ? text.locked : de.available}</em></h3>
      ${sitePlan(run, id, 'request')}
      ${choice('reserve', run.rm, locked, de.reserveEffect, (reserve ? de.move : de.request) + ' · ' +
        cells[grid.findIndex(p => p.id === id)] + ' · ' + rules.reserveSeconds + ' ' + de.seconds, reserve ? 0 : costs.reserve)}
    </section></div>`
}

// Show the site's trade-off at purchase time and again when managing its crew.
function siteBenefit(run: Run, id: string, post?: Post) {
  if (run.ruleVersion < 9) return ''
  if (id === 'tower' && (!post?.upgrade || post.upgrade === 'aa')) {
    return `<small class="site-benefit">${de.pressurePause} · ${towerRelief(run)} ${de.seconds}<br>${de.towerBenefit}</small>`
  }
  if (id !== 'grid4' || post?.upgrade === 'aa') return ''
  const capacity = endurance(run, post ?? { id, ...experience(run, id) })
  return `<small class="site-benefit">${de.eastPost} · ${capacity} ${de.pressurePoints}<br>
    ${extra.approaches[1]} · ${extra.approaches[3]}. ${de.eastWarning}</small>`
}

function crew(post: Post, run: Run) {
  const { tick } = run
  const air = post.upgrade === 'aa'
  const seconds = Math.ceil((post.disabledUntil - tick) / ticksPerSecond)
  const status = post.lost ? extra.lost : seconds > 0 ? de.recovery + ' ' + seconds + ' ' + de.seconds :
    (post.damaged ? extra.damaged : de.back) + (air ? '' : ' · ' + de.pressure + ' ' + post.pressure + '/' + endurance(run, post))
  const goal = air ? rules.veteranFlights : rules.veteranExperience
  return `<div class="experience" title="${air ? de.earnedInAir : de.earnedOnGround}">
    <strong class="condition"${seconds > 0 || post.lost || post.damaged ? ' data-recovering' : ''}>${status}</strong>
    <small>${post.lost ? extra.vacant : air ? de.protected : de.safety + ' ' + difficultyText(run.difficulty, run.ruleVersion)}</small>
    <strong>${post.veteran ? '★ ' + de.veteran : de.experience + ' · ' + post.experience + '/' + goal}</strong>
    <meter min="0" max="${goal}" value="${Math.min(goal, post.experience)}" aria-label="${de.experience}"></meter>
    <small>${post.veteran ? '' : de.veteran + ' · '}${air ? de.airBonus : de.groundBonus}</small></div>`
}

function ammunition(run: Run, post: Post | undefined, queued: boolean) {
  if (run.ruleVersion < 10 || !post || post.upgrade === 'aa') return ''
  if (!post.upgrade) return `<small class="site-benefit">${de.apRequires} · ${money(costs.ap)}</small>`
  if (!post.ap) return choice('ap', run.rm, '', de.apEffect)
  return `<button class="choice equipped" data-issue="ap" disabled>
    <span>${de.ap}<b>${queued ? de.pending : de.apEquipped}</b></span><small>${de.apEffect}</small></button>`
}

function specialization(run: Run, id: string, post: Post | undefined, apQueued: boolean) {
  if (post?.lost) return choice('replace', run.rm, '', extra.vacant)
  const role = post?.upgrade
  const reason = !post ? de.requirePost : role ? de.fixed : ''
  const eligible = id === 'tower' || grid.some(p => p.id === id)
  const locked = run.tick < mission.story.duskSeconds * ticksPerSecond
  const gate = post?.mastered ? de.fixed : locked ? de.atDusk + ' · ' + clock(mission.story.duskSeconds) : ''
  return `<div class="branches${role ? ' fixed' : ''}">
    ${choice('capacity', run.rm, reason, de.capacityEffect, de.capacity, costsFor(run).capacity)}
    ${choice('range', run.rm, reason, balance(run).areaDamage + ' ' + de.rangeEffect + ' · ' + radius({id,upgrade:null}) + ' → ' + radius({id,upgrade:'range'}))}
    ${eligible ? choice('aa', run.rm, reason || (post?.damaged ? extra.damaged : run.volley?.post === id ? de.volleyQueued : ''),
      de.aaEffect + (post?.experience ? ' ' + de.aaReset : '')) : `<small>${de.aaSites}</small>`}
    </div>
    ${role ? choice('master', run.rm, gate, de.masteryEffect[role], de.mastery[role]) : ''}
    ${post?.mastered && role === 'capacity' ? `<small>${post.reliefUsed ? de.reliefSpent : de.mastery.capacity + ' · ' + de.back}</small>` : ''}
    ${ammunition(run, post, apQueued)}`
}

function placement(run: Run, id: string, sheet: 'build' | 'upgrade', apQueued: boolean) {
  const post = run.posts.find(p => p.id === id)
  const cell = grid.some(p => p.id === id)
  const upgrade = sheet === 'upgrade'
  const locked = id === 'workshop' && !workshopOpen(run)
  const state = locked ? workshopState(run) : post?.lost ? extra.lost : post?.damaged ? extra.damaged : post?.upgrade ? de[post.upgrade] : post ? de.occupied : de.available
  return `<p>${de.plans[sheet]}</p><div class="placement">
    <div>${sitePlan(run, id, sheet)}
      <small>${de.occupy} · ${money(costs.occupy)} &nbsp; / &nbsp; ${de.newSite} · ${money(costs.build)}</small>
      ${siteBenefit(run, id, post)}
      ${post ? crew(post, run) : ''}</div>
    <div>
      <h3>${siteName(id)} <em>${state}</em></h3>
      ${upgrade && post?.damaged && !post.lost ? choice('repair', run.rm, '', extra.reduced(Math.round((damageDelay(run) - 1) * 100)) + ' ' + extra.restore) : ''}
      ${upgrade ? specialization(run, id, post, apQueued)
        : choice(cell ? 'build' : 'occupy', run.rm, locked ? text.untilDusk : post ? de.occupied : '', cell ? de.fortified : de.automatic)}
      ${post && !upgrade ? `<button class="switch" data-sheet="upgrade">${icon('upgrade')}${de.upgrade}</button>` : ''}
      ${!post && upgrade ? `<button class="switch" data-sheet="build">${icon('build')}${de.build}</button>` : ''}
    </div>
  </div>`
}

/** Show projected balances and distinguish reserved AP from an already equipped post. */
export function orderSheet(run: Run, id: string, sheet: Sheet, paused: boolean, queue: readonly Order[] = []) {
  const apQueued = queue.some(order => order.kind === 'ap' && order.id === id)
  const body = sheet === 'request' ? requests(run, id) : placement(run, id, sheet, apQueued)
  return `${body}<footer><small>${paused ? de.queue : de.money + ' · ' + money(run.rm) + ' · ' + points(run.commandPoints)}</small>${cancel}</footer>`
}

/** Confirm a time jump with explicit warning of any booking deadline crossed. */
export function earlySheet(run: Run) {
  const start = nextWave(run)!
  const missed = run.delivery === 'open' && start >= delivery.bookingClosesSeconds
  return `<h3>${de.wave} ${run.cleared + 1} · ${clock(start)} · +${money(balance(run).earlyReward)}</h3>
    <div class="composition">${composition(run.cleared + 1, true)}</div>
    ${apReminder(run) ? `<p class="warning">${de.apHint} · ${money(costs.ap)}</p>` : ''}
    <p>${de.skipWarning}</p>
    ${missed ? `<p class="warning">${de.earlyRisk}</p>` : ''}
    ${run.carriage === 'open' && start >= mission.story.defaultSeconds ? `<p class="warning">${text.warning}</p>` : ''}
    ${!run.posts.some(p => p.upgrade !== 'aa') && !run.reserve ? `<p class="warning">${de.unprotected}</p>` : ''}
    <footer>${cancel}<button class="go" data-play="jump">${de.early}</button></footer>`
}

/** Explain what stays in memory when the player pauses the mission at the bunker. */
export function leaveSheet() {
  return `<p class="warning">${de.leaveWarning}</p>
    <footer>${cancel}<button class="go" data-action="confirmLeave">${icon('left')}${de.toBunker}</button></footer>`
}

/** Ask before replacing a run and discarding its checkpoint. */
export function restartSheet() {
  return `<p>${de.resetWarning}</p><footer>${cancel}<button class="go" data-play="reset">${de.restart}</button></footer>`
}

/** Summarize the frozen terminal state and offer the available recovery actions. */
export function report(run: Run) {
  const won = run.status === 'departed'
  const held = run.repelled
  const rows = [[de.elapsed, clock(Math.floor(run.tick / ticksPerSecond))], [de.condition, run.station + ' / ' + station.initial],
    [de.held, held + ' / ' + run.totalEnemies], [de.escaped, run.escaped],
    [de.vehicles, run.vehicles], [de.withdrawn, run.withdrawn],
    [de.spent, run.strikes], [de.intercepted, run.intercepted], [de.disrupted, run.disrupted], [de.blackouts, run.blackouts],
    [de.veteran, run.posts.filter(post => post.veteran).length], [de.delivery, de.deliveryState[run.delivery]], [extra.losses, run.losses], [extra.repairs, run.repairs], [extra.outlay, money(run.spent)], [de.money, money(run.rm)]]
  return `<div class="debrief"><div class="figures"><div id="outcome" data-status="${run.status}">
      <strong>${de[run.status]}</strong><p>${won ? de.departedReason : de.stationLostReason}</p>
    <p class="transcript">${won ? lines.departed.text : lines.lost.text}</p>
    </div><dl>${rows.map(([key,value]) => `<div><dt>${key}</dt><dd>${value}</dd></div>`).join('')}</dl>
    </div>${aftermath(run)}</div>${historyPanel(run, siteName)}<footer class="recover"><button data-action="bunker">${de.bunker}</button>${recovery}</footer>`
}
