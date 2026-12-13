/** @file Renders the illustrated chapter file and a briefing for the current yard mission. */

import { story } from '../content/story'
import { archiveText } from '../content/archive'
import type { OpenArchive } from './archive'
import { de } from '../content/de'
import { dossierText as text } from '../content/dossier'
import { routes } from '../content/field'
import { mission } from '../content/mission'
import { sites, tracks } from '../content/yard'
import { icon } from './icons'
import { clock, money } from './mission'
import './dossier.css'

// Use the same orientation as the build plan, with north at the top.
function yardSketch() {
  const terminus = routes[0].at(-1)!
  return `<svg viewBox="-39 -24 78 54" role="img" aria-label="${text.map}">
    <defs>
      <pattern id="survey-grid" width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M8 0H0V8" fill="none" stroke="currentColor" stroke-width=".25" opacity=".55"/>
      </pattern>
    </defs>
    <rect x="-39" y="-24" width="78" height="54" fill="url(#survey-grid)"/>
    <g fill="none" stroke="currentColor">
      ${tracks.map(z => `<path d="M-39 ${-z}h78" stroke-dasharray=".32 1.15" stroke-width="2.4"/>
        <path d="M-39 ${-z-.8}h78M-39 ${-z+.8}h78" stroke-width=".4"/>`).join('')}
      <path d="M-39 16Q-29 17 -23 1T-8 -15H39M-39 -13H-24M24 -15L30 24" opacity=".52" stroke-width=".6"/>
      ${routes.map(path => `<polyline points="${path.map(p => [p.x, -p.z].join(',')).join(' ')}"
        stroke="var(--oxide)" stroke-dasharray="1.7 .85" stroke-width=".9"/>`).join('')}
    </g>
    <g fill="currentColor">
      ${sites.map(s => `<rect x="${s.x-s.width/2}" y="${-s.z-s.depth/2}" width="${s.width}" height="${s.depth}"/>`).join('')}
      <path d="M33 -21l2.4 8-2.4-1.6-2.4 1.6Z"/>
      <text x="33" y="-9" font-size="3.5" text-anchor="middle">${de.north}</text>
    </g>
    <circle cx="${terminus.x}" cy="${-terminus.z}" r="1.5" fill="var(--oxide)"/>
  </svg>`
}

/** Return the chapter spread, optionally including the archive link for in-game callers. */
export function dossierContent(inMission: boolean, arrival: number = mission.delivery.arrivalSeconds, withArchive = false): string {
  const { waves, costs, delivery, departureSeconds } = mission
  const times = [
    [clock(waves[0].startSeconds), text.firstWave],
    [clock(delivery.bookingClosesSeconds), de.booking],
    [clock(arrival), story.train],
    [clock(departureSeconds), story.outbound],
  ]
  return `<div class="chapter-file">
    <aside class="personnel">
      <figure><figcaption>${text.portrait}</figcaption></figure>
      <div>
        <small>${text.history}</small>
        <h3>${text.commander}</h3>
        <p>${text.context}</p>
      </div>
    </aside>
    <section class="dispatch-sheet">
      <header>
        <div><small>${de.city} · ${text.date}</small>
          <h2 id="dossier-title">${de.chapter}</h2></div>
        <span>${text.chapter}</span>
      </header>
      <small>${text.fiction} · ${waves.length} ${de.waves}</small>
      <p>${text.scene}</p>
      <h3>${text.goal}</h3>
      <div class="rail-record">
        ${yardSketch()}
        <ol>${times.map(([time, label]) => `<li><time>${time}</time>${label}</li>`).join('')}</ol>
      </div>
      <div class="rail-fees">
        <span>${de.occupy} <b>${money(costs.occupy)}</b></span>
        <span>${text.book} <b>${money(costs.delivery)}</b></span>
      </div>
      ${inMission ? '' : `<p>${text.prepare} ${text.start}</p>`}
    </section>
  </div>
  <footer>
    ${withArchive ? `<button data-archive aria-haspopup="dialog" aria-controls="archive">${icon('folder')}${archiveText.title}</button>` : ''}
    ${inMission ? '' : `<button data-entry="title">${icon('left')}${text.back}</button>`}
    <button data-entry="enter">${inMission ? de.close : de.bunker}${icon('right')}</button>
  </footer>`
}

/**
 * Open the chapter file above the title or the paused briefing. Only the
 * pre-mission confirmation enters the bunker. Escape returns to the caller.
 */
export function showDossier(enterMission?: () => void, arrival?: number, openArchive?: OpenArchive) {
  const dialog = document.querySelector<HTMLDialogElement>('#dossier')!
  dialog.innerHTML = dossierContent(!enterMission, arrival, !!openArchive)
  dialog.returnValue = ''
  dialog.onclick = event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button')
    if (button?.hasAttribute('data-archive')) openArchive?.(button)
    else if (button?.dataset.entry) dialog.close(button.dataset.entry)
  }
  dialog.onclose = () => {
    if (dialog.returnValue === 'enter') enterMission?.()
    dialog.replaceChildren()
    dialog.onclose = null
  }
  dialog.showModal()
  dialog.querySelector<HTMLButtonElement>('[data-entry="enter"]')!.focus({ preventScroll: true })
  dialog.scrollTop = 0
}
