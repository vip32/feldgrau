/** @file Renders the sample timetable, mission resources, command previews and optional radio text. */

import { de } from '../content/de'
import { icon } from './icons'

const orders = ['build', 'upgrade', 'request'] as const

/** Return the static mission display. Preview buttons explain the proposed orders without spending resources. */
export function missionDisplay() {
  return `
    <div class="plate funds" aria-label="${de.preview}">
      <span title="${de.money}">${icon('coins')}${de.funds}</span>
      <span tabindex="0" aria-label="${de.points} · ${de.balance}" title="${de.points}">${icon('command')}${de.balance}
        <small>${de.points}</small></span>
    </div>
    <div class="plate wave">
      <strong>${de.wave} &nbsp;${de.waveCount}</strong><i></i>
    </div>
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
      <span><small>${de.train}</small><strong>${de.arrival}</strong></span>
      <span class="playback"></span>
      <span class="speed" title="${de.preview}">${de.speed}</span>
    </div>
    <dialog id="order" aria-labelledby="order-name">
      <header><h2 id="order-name"></h2><button aria-label="${de.close}">${icon('close')}</button></header>
      <p></p>
    </dialog>`
}

/** Bind the three order previews to their shared, keyboard-dismissible explanation dialog. */
export function orderPreview(overlay: HTMLElement) {
  const dialog = overlay.querySelector<HTMLDialogElement>('#order')!
  const heading = dialog.querySelector('h2')!
  const detail = dialog.querySelector('p')!
  for (const key of orders) {
    overlay.querySelector(`[data-order="${key}"]`)!.addEventListener('click', () => {
      heading.textContent = de[key]
      detail.textContent = de.plans[key]
      dialog.showModal()
    })
  }
  dialog.querySelector('button')!.addEventListener('click', () => dialog.close())
  return dialog
}
