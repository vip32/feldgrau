/** @file Present the chapter, current situation and field post without changing the mission. */

import { story } from '../content/story'
import { ticksPerSecond } from '../simulation/run'
import type { Session } from '../simulation/session'
import { de } from '../content/de'
import { dossierText as text } from '../content/dossier'
import { routes } from '../content/field'
import { mission } from '../content/mission'
import { sites, tracks } from '../content/yard'
import { icon } from './icons'
import { clock, money, points } from './mission'
import { letter } from './story'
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

function chapter(arrival: number) {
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
          <h2>${de.chapter}</h2></div>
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
      <p>${text.prepare} ${text.start}</p>
      <details>
        <summary>${text.campaign}</summary>
        <div class="campaign" role="img" aria-label="${text.location}"></div>
      </details>
      <button data-replay>${icon('film')}${text.replay}</button>
    </section>
  </div>`
}

function situation(session: Session) {
  const run = session.preview
  const facts = [
    [de.elapsed, clock(Math.floor(run.tick / ticksPerSecond)) + ' / ' + clock(mission.departureSeconds)],
    [de.condition, run.station + ' / ' + mission.station.initial],
    [de.waves, run.cleared + ' / ' + mission.waves.length],
    [de.delivery, de.deliveryState[run.delivery]],
    [de.money, money(run.rm) + ' · ' + points(run.commandPoints)],
  ]
  return `<section class="dispatch-sheet">
    <small>${text.fiction} · ${de.city} · ${text.date}</small>
    <h3>${de.chapter}</h3>
    <dl>${facts.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl>
  </section>`
}

/** Open the suspended session's field files. Replay returns to the same chapter and scroll position. */
export function showFieldFiles(session: Session, replay: () => Promise<void>): void {
  const dialog = document.querySelector<HTMLDialogElement>('#dossier')!
  const tabs = dialog.querySelector<HTMLElement>('[role="tablist"]')!
  const pages = dialog.querySelector<HTMLElement>('.file-pages')!
  const close = dialog.querySelector<HTMLButtonElement>('form button')!
  dialog.querySelector('#dossier-title')!.textContent = text.title
  close.ariaLabel = de.close
  close.innerHTML = icon('close')
  const files = [
    ['chapter', text.chapter, chapter(session.run.arrivalSeconds)],
    ['situation', text.situation, situation(session)],
    ['mail', story.letter, letter(session.run)],
  ]
  tabs.innerHTML = files.map(([key, name]) =>
    `<button role="tab" data-tab="${key}" id="tab-${key}" aria-controls="file-${key}">${name}</button>`).join('')
  pages.innerHTML = files.map(([key, , content]) =>
    `<section role="tabpanel" tabindex="0" id="file-${key}" aria-labelledby="tab-${key}">${content}</section>`).join('')

  const buttons = [...tabs.querySelectorAll('button')]
  function select(index: number) {
    buttons.forEach((button, i) => {
      button.ariaSelected = String(i === index)
      button.tabIndex = i === index ? 0 : -1
      pages.children[i].toggleAttribute('hidden', i !== index)
    })
    dialog.scrollTop = 0
    buttons[index].focus({ preventScroll: true })
  }
  buttons.forEach((button, index) => {
    button.onclick = () => select(index)
    button.onkeydown = event => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const count = buttons.length
      switch (event.key) {
        case 'ArrowLeft': select((index + count - 1) % count); break
        case 'ArrowRight': select((index + 1) % count); break
        case 'Home': select(0); break
        case 'End': select(count - 1); break
        default: return
      }
      event.preventDefault()
    }
  })

  const watch = pages.querySelector<HTMLButtonElement>('[data-replay]')!
  watch.onclick = async () => {
    const scroll = dialog.scrollTop
    dialog.close()
    try {
      await replay()
    } finally {
      dialog.showModal()
      watch.focus({ preventScroll: true })
      dialog.scrollTop = scroll
    }
  }
  dialog.showModal()
  select(0)
}
