/** @file Formats the yard's mission controls, railway timetable and briefing. */

import { de, objectiveText } from '../content/de'
import { archiveText, type ArchiveFile } from '../content/archive'
import { dossierText } from '../content/dossier'
import { openingText } from '../content/opening'
import { story as text } from '../content/story'
import { mission } from '../content/mission'
import { positions } from '../content/field'
import { rules } from '../simulation/run'
import { composition, silhouette, threats } from './forecast'
import { icon } from './icons'
import { stationDisplay } from './station'
import './intelligence.css'

const { costs, delivery, departureSeconds, station, waves } = mission
const orders = ['build', 'upgrade', 'request'] as const
export type Sheet = typeof orders[number]

/** Format whole mission seconds as minutes and seconds, rounding remaining time up. */
export function clock(seconds: number) {
  const whole = Math.max(0, Math.ceil(seconds))
  return [Math.floor(whole / 60), whole % 60].map(n => String(n).padStart(2, '0')).join(':')
}

/** Format a game budget in the unit shown in the resource bar. */
export const money = (value: number) => value + ' ' + de.currency
/** Format command points in the short form used on the game clock. */
export const points = (value: number) => value + ' ' + de.pointUnit
const prices = {
  build: [[de.occupy, money(costs.occupy)], [de.newSite, money(costs.build)], [de.repair, money(costs.repair)], [de.replace, money(costs.replace)]],
  upgrade: [[de.capacity, '<span data-rapid-price></span>'], [de.range, money(costs.range)],
    [de.aa, money(costs.aa)], [de.master, money(costs.master)]],
  request: [[de.delivery, money(costs.delivery)], [de.priority, points(costs.priorityPoints)],
    [de.reserve, money(costs.reserve)], [de.blackout, points(rules.blackoutPoints)]],
}

function priceList(key: Sheet) {
  const ap = key === 'upgrade' ? `<div data-ap hidden><dt>${de.ap}</dt><dd>${money(costs.ap)}</dd></div>` : ''
  return `<dl>${prices[key].map(([label, price]) => `<div><dt>${label}</dt><dd>${price}</dd></div>`).join('')}${ap}</dl>`
}

/** Render the current local arrival separately from the fixed departure and decision deadlines. */
export function schedule(arrival: number) {
  return [
    [delivery.bookingClosesSeconds, de.booking], [arrival, text.fromSiding],
    [mission.story.duskSeconds, text.atDusk], [mission.story.defaultSeconds, text.last],
    [departureSeconds, text.destination],
  ].map(([seconds, label]) => `<li><time>${clock(Number(seconds))}</time>${label}</li>`).join('')
}

const closeButton = `<form method="dialog"><button aria-label="${de.close}">${icon('close')}</button></form>`
export const recovery = `<button data-play="retry">${de.load}</button><button data-play="restart">${de.restart}</button>`

function archiveLink(id: ArchiveFile, label: string) {
  return `<button data-archive="${id}" aria-haspopup="dialog" aria-controls="archive"
    aria-label="${archiveText.title} · ${label}">${label}</button>`
}

function briefingSheet() {
  return `
    <dialog id="briefing" aria-labelledby="briefing-title" aria-describedby="objective">
      <header>
        <div><small>${de.city} · ${de.chapter}</small>
          <h2 id="briefing-title">${de.briefing} <span>${waves.length} ${de.waves}</span></h2>
        </div>
        <div class="files">
          <button data-entry="dossier" aria-haspopup="dialog" aria-controls="dossier">${openingText.dossier}${icon('right')}</button>
          <button data-archive aria-haspopup="dialog" aria-controls="archive">${archiveText.title}${icon('folder')}</button>
        </div>
        ${closeButton}
      </header>
      <section class="instructions">
        <h3>${de.objective}<span>${de.departure} · ${clock(departureSeconds)}</span></h3>
        <p id="objective">${objectiveText(station.lossPerBreach, station.failureAt, rules.captureSeconds)} ${de.counterfire} ${de.combatHelp}</p>
      </section>
      <div class="ledger">
        <section>
          <h3>${icon('wave')}${de.wavePlan}</h3>
          <ol class="wave-list">
            ${waves.map((wave, i) => `<li><time>${clock(wave.startSeconds)}</time><strong>${i + 1}</strong>
              <div class="composition">${composition(i + 1)}</div>
              <span>${wave.count} ${de.groups}</span></li>`).join('')}
          </ol>
          <p class="strength">${de.strength} <span data-ap hidden>${de.apRequires}
            ${de.apDamage(100 * rules.ordinaryTank, 100 * rules.ordinaryCar, 100 * rules.apMultiplier)}</span></p>
        </section>
        <section>
          <h3>${icon('train')}${de.schedule}</h3>
          <ol id="schedule"></ol><ol id="journal"></ol>
        </section>
      </div>
      <section class="recognition">
        <h3>${de.threats}</h3>
        <div class="roles">${(['line', 'runner', 'guard', 'reserve'] as const).map(key => archiveLink(key, de[key])).join('')}</div>
        ${threats.map(key => `<p>${silhouette(key)}${archiveLink(key === 'flights' ? 'flight' : key, de[key])} ${de[`${key}Role`]}</p>`).join('')}
      </section>
      <div class="costs">
        ${orders.map(key => `<section><h3>${icon(key)}${de[key]}</h3>${priceList(key)}</section>`).join('')}
      </div>
      <footer class="trial"><div><h3>${de.condition} · <span id="remaining"></span></h3>
        <p id="brief-state"></p></div>
        <div class="recover">${recovery}
          <button data-action="bunker">${icon('left')}${de.toBunker}</button>
          <button data-enter-yard>${dossierText.enter}${icon('right')}</button>
        </div>
      </footer>
    </dialog>`
}

/** Return the localized markup shared by the live HUD, radio cue and mission dialogs. */
export function missionDisplay() {
  return `
    <aside id="operations">
      <button id="forecast" data-instruct="briefing" aria-haspopup="dialog" aria-controls="briefing" hidden></button>
      <section id="air-warning" hidden>
        <div role="status"></div>
        <button data-play="blackout" title="${de.blackoutEffect}"></button>
      </section>
      <div id="capture" role="status" hidden></div>
      <div id="guide" aria-live="polite"></div>
    </aside>
    <dialog id="transmission" aria-labelledby="radio-title" aria-describedby="radio-question"></dialog>
    ${stationDisplay()}
    <svg id="escorts" aria-hidden="true"></svg>
    <div id="flags">${positions.map(p => `<button data-position="${p.id}" hidden></button>`).join('')}
      <button id="reserve-flag" data-instruct="request" aria-label="${de.reserve}" hidden></button>
    </div>
    <div id="post-action" hidden></div>
    <div id="groups" aria-hidden="true"></div>
    <div class="plate funds" aria-label="${de.money}">
      <span title="${de.money}">${icon('coins')}<b id="money"></b></span>
      <span tabindex="0" title="${de.points}">${icon('command')}<b id="points"></b>
        <small>${de.points}</small></span>
    </div>
    <button class="plate wave" data-action="briefing" aria-haspopup="dialog" aria-controls="briefing"
      aria-keyshortcuts="Escape B" title="${de.briefing} (Esc / B)">
      <span><strong>${de.objective} <b id="health"></b></strong>
        <i id="gauge"></i><small>${de.departure} ${de.inTime} <time id="departure"></time></small></span>
      <kbd>B</kbd>
    </button>
    <section class="console">
      <div class="plate controls">
        <button data-play="toggle"></button>
        <time id="elapsed" title="${de.elapsed}"></time>
        <button class="speed" data-play="speed" title="${de.speed}"></button>
      </div>
      <button class="phase" data-play="early"></button>
      <button data-play="undo" title="${de.undo}" hidden></button>
      <div id="news" role="status" hidden></div>
    </section>
    <div class="dispatch">
      <div id="spoken" role="status" hidden></div>
      <div id="subtitle" role="status" hidden>
        <span><b>${de.crew}</b> ${de.message[0]}</span><span>${de.message[1]}</span>
      </div>
      <div class="plate orders" aria-label="${de.startPlan}">
        ${orders.map(key => `<button data-order="${key}" aria-haspopup="dialog">${icon(key)}<span>${de[key]}</span></button>`).join('')}
        <button id="volley" data-play="volley" title="${de.volleyHint}" disabled>
          ${icon('home')}<span>${de.volley}<small></small></span><kbd>I</kbd>
        </button>
        <button id="support" data-play="support" aria-haspopup="dialog" title="${de.airHelp} (K)" disabled>
          ${icon('flight')}<span>${de.air}<small></small></span><kbd>K</kbd>
        </button>
      </div>
    </div>
    <button class="plate timetable" data-order="request" aria-haspopup="dialog">
      ${icon('train')}
      <span><small>${de.train}</small><strong></strong></span>
      <span class="booking"></span>
    </button>
    ${briefingSheet()}
    <dialog id="order" aria-labelledby="order-name">
      <header><h2 id="order-name"></h2>${closeButton}</header>
      <div class="order-detail"></div>
    </dialog>`
}
