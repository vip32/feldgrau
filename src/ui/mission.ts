/** @file Builds the mission HUD, read-only order sheets and interactive station briefing. */

import { de, objectiveText } from '../content/de'
import { mission } from '../content/mission'
import { missionStatus } from '../simulation/mission'
import { icon } from './icons'

const { budget, costs, delivery, departureSeconds, station, waves } = mission
const orders = ['build', 'upgrade', 'request'] as const
type Order = typeof orders[number]

function clock(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':')
}

const money = (value: number) => value + ' ' + de.currency
const points = (value: number) => value + ' ' + de.pointUnit
const prices = {
  build: [[de.occupy, money(costs.occupy)], [de.newSite, money(costs.build)]],
  upgrade: [[de.capacity, money(costs.capacity)], [de.range, money(costs.range)]],
  request: [[de.delivery, money(costs.delivery)], [de.priority, points(costs.priorityPoints)]],
}

function priceList(key: Order) {
  return `<dl>${prices[key].map(([label, price]) => `<div><dt>${label}</dt><dd>${price}</dd></div>`).join('')}</dl>`
}

const schedule = `
  <li><time>${clock(delivery.bookingClosesSeconds)}</time>${de.booking}</li>
  <li><time>${clock(delivery.arrivalSeconds)}</time>${de.delivery}
    <span>${delivery.spaces} ${de.carriage}</span></li>
  <li><time>${clock(departureSeconds)}</time>${de.departure}</li>`

const closeButton = `<form method="dialog"><button aria-label="${de.close}">${icon('close')}</button></form>`

function briefingSheet() {
  return `
    <dialog id="briefing" aria-labelledby="briefing-title" aria-describedby="objective">
      <header>
        <div><small>${de.city} · ${de.chapter}</small>
          <h2 id="briefing-title">${de.briefing} <span>${de.draft}</span></h2>
        </div>
        ${closeButton}
      </header>
      <section class="instructions">
        <h3>${de.objective}<span>${de.departure} · ${clock(departureSeconds)}</span></h3>
        <p id="objective">${objectiveText(station.lossPerBreach, station.failureAt)}</p>
      </section>
      <div class="ledger">
        <section>
          <h3>${icon('wave')}${de.wavePlan}</h3>
          <ol class="wave-list">
            ${waves.map((wave, i) => `<li><time>${clock(wave.startSeconds)}</time>${de.wave} ${i + 1}
              <span>${wave.count} ${de.groups}</span></li>`).join('')}
          </ol>
        </section>
        <section>
          <h3>${icon('train')}${de.schedule}</h3>
          <ol>${schedule}</ol>
        </section>
      </div>
      <div class="costs">
        ${orders.map(key => `<section><h3>${icon(key)}${de[key]}</h3>${priceList(key)}</section>`).join('')}
      </div>
      <section class="trial">
        <div>
          <h3>${de.tryEnding}</h3>
          <label for="condition">${de.condition} <span id="remaining"></span></label>
          <input id="condition" type="range" min="${station.failureAt}" max="${station.initial}" value="${station.initial}">
        </div>
        <div id="outcome" role="status" aria-atomic="true"><strong></strong><p></p></div>
      </section>
    </dialog>`
}

/** Return the localized starting values, radio cue, briefing and order dialogs for this yard. */
export function missionDisplay() {
  return `
    <div class="plate funds" aria-label="${de.preview}">
      <span title="${de.money}">${icon('coins')}${money(budget.rm)}</span>
      <span tabindex="0" aria-label="${de.points} · ${points(budget.commandPoints)}" title="${de.points}">${icon('command')}${points(budget.commandPoints)}
        <small>${de.points}</small></span>
    </div>
    <button class="plate wave" data-action="briefing" aria-haspopup="dialog" aria-controls="briefing" title="${de.briefing} (B)">
      <span><strong>${de.objective}</strong><small>${waves.length} ${de.waves} · ${de.departure} ${clock(departureSeconds)}</small></span>
      <kbd>B</kbd>
    </button>
    <div class="dispatch">
      <div id="subtitle" role="status" hidden>
        <span><b>${de.crew}</b> ${de.message[0]}</span><span>${de.message[1]}</span>
      </div>
      <div class="plate orders" aria-label="${de.preview}">
        ${orders.map(key => `<button data-order="${key}" aria-haspopup="dialog">${icon(key)}<span>${de[key]}</span></button>`).join('')}
      </div>
    </div>
    <div class="plate timetable">
      ${icon('train')}
      <span><small>${de.train}</small><strong>${clock(delivery.arrivalSeconds)}</strong></span>
      <span class="playback"></span>
      <span class="speed" title="${de.preview}">${de.speed}</span>
    </div>
    ${briefingSheet()}
    <dialog id="order" aria-labelledby="order-name">
      <header><h2 id="order-name"></h2>${closeButton}</header>
      <div class="order-detail"></div>
      <p class="notice">${de.readOnly}</p>
    </dialog>`
}

/** Bind the briefing's hypothetical station condition and return its dialog. No mission time elapses. */
export function stationPreview(overlay: HTMLElement) {
  const dialog = overlay.querySelector<HTMLDialogElement>('#briefing')!
  const condition = dialog.querySelector<HTMLInputElement>('#condition')!
  const remaining = dialog.querySelector('#remaining')!
  const outcome = dialog.querySelector<HTMLElement>('#outcome')!
  function update() {
    const value = condition.valueAsNumber
    remaining.textContent = value + ' / ' + station.initial
    const status = missionStatus(mission, departureSeconds, value)
    if (outcome.dataset.status === status) return
    outcome.dataset.status = status
    outcome.querySelector('strong')!.textContent = de[status]
    outcome.querySelector('p')!.textContent = status === 'stationLost' ? de.stationLostReason : de.departedReason
  }
  condition.addEventListener('input', update)
  update()
  return dialog
}

/** Bind the order buttons to one price sheet. Viewing a price never spends resources. */
export function orderPreview(overlay: HTMLElement) {
  const dialog = overlay.querySelector<HTMLDialogElement>('#order')!
  const heading = dialog.querySelector('h2')!
  const detail = dialog.querySelector('.order-detail')!
  for (const key of orders) {
    overlay.querySelector(`[data-order="${key}"]`)!.addEventListener('click', () => {
      heading.textContent = de[key]
      detail.innerHTML = `<p>${de.plans[key]}</p>${priceList(key)}`
      if (key === 'request') detail.insertAdjacentHTML('beforeend', `<ol>${schedule}</ol>`)
      dialog.showModal()
    })
  }
  return dialog
}
