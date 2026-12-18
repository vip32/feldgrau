/** @file Builds the mission's progressive instructions, two decision sheets and debrief letter. */

import { bonusText } from './refinement'
import { bunkerText } from '../content/bunker'
import { lines } from '../content/voice'
import { navigation } from '../content/navigation'
import { de } from '../content/de'
import { mission } from '../content/mission'
import { story as text } from '../content/story'
import { rules, ticksPerSecond, workshopOpen, type Run } from '../simulation/run'
import { clock, money, points } from './mission'
import { icon } from './icons'
import './story.css'

const { story, delivery } = mission
const time = (run: Run) => run.tick / ticksPerSecond

/** Return the current workshop status, including crew travel and the delay before opening. */
export function workshopState(run: Run) {
  if (workshopOpen(run)) return text.opened
  if (run.radio === 'schedule') return text.closed
  if (run.radio === 'hold') return time(run) < run.arrivalSeconds ? text.crewEnRoute : text.crewHere
  return text.locked
}

/** Suggest a staffed site before wave five, even when wave four leaves no preparation gap. */
export function apReminder(run: Run) {
  const untilArmor = mission.waves[4].startSeconds - time(run)
  if (run.ruleVersion < 10 || untilArmor > 30 || untilArmor <= 0) return
  if (run.posts.some(p => p.ap && !p.lost)) return
  return run.posts.find(p => !p.lost && p.upgrade && p.upgrade !== 'aa') ?? run.posts.find(p => !p.lost && !p.upgrade)
}

/** Offer the next relevant task. Always announce the passenger default before the deadline. */
export function guide(run: Run) {
  const now = time(run)
  if (run.status !== 'holding' || run.radio === 'pending') return ''
  function prompt(title: string, label: string, action: string) {
    return `<button ${action}><small>${title}</small>${label}${icon('right')}</button>`
  }
  if (now >= story.choiceSeconds) {
    if (run.carriage === 'open') return prompt(text.choose + ' · C', text.due + ' ' + clock(story.defaultSeconds), 'data-play="carriage"')
    return prompt(text.last, run.defaulted ? text.default : text[run.carriage], 'data-instruct="briefing"')
  }
  if (run.cleared === 6 && run.groups.some(g => g.vehicle === 'tank')) {
    return prompt(de.tank, text.capture, 'data-instruct="briefing"')
  }
  if (now >= story.archiveSeconds) return prompt(text.archive, text.archiveRequest + ' ' + text.archiveHint + ' ' +
    clock(story.choiceSeconds), 'data-instruct="briefing"')
  if (now >= story.duskSeconds) return prompt(de.dusk, workshopState(run), workshopOpen(run) ? 'data-instruct="workshop"' : 'data-instruct="briefing"')
  if (run.cleared === 4 && run.groups.some(g => g.vehicle === 'car')) {
    return prompt(de.car, text.car, 'data-instruct="briefing"')
  }
  const site = apReminder(run)
  if (site) return prompt(de.upgrade + ' · ' + money(mission.costs.ap), de.apHint, `data-instruct="ap" data-site="${site.id}"`)
  if (run.cleared === 5 && !run.posts.some(p => p.upgrade === 'aa')) {
    return prompt(de.alert + ' · ' + de.wave + ' 6', text.warningFlight, 'data-instruct="tower"')
  }
  if (run.cleared === 3 && !run.reserve && now >= story.radioSeconds + 12) {
    return prompt(de.reserve + ' · L', text.reserve, 'data-instruct="request"')
  }
  if (now >= story.radioSeconds) return prompt(text.train + ' · ' + clock(run.arrivalSeconds), workshopState(run), 'data-instruct="request"')
  if (run.delivery === 'open' && now >= mission.waves[2].startSeconds) {
    return prompt(text.cargo, text.book + ' ' + clock(delivery.bookingClosesSeconds), 'data-instruct="request"')
  }
  if (run.cleared === 2 && now >= mission.waves[2].startSeconds) {
    return prompt(de.truck, text.truck, 'data-instruct="briefing"')
  }
  if (!run.posts.length) return prompt('01 · ' + de.build, text.build, 'data-instruct="store"')
  if (!run.posts.some(p => p.upgrade)) return prompt('02 · ' + de.upgrade, text.upgrade, 'data-instruct="upgrade"')
  if (run.delivery === 'open') return prompt('03 · ' + text.cargo, text.book + ' ' + clock(delivery.bookingClosesSeconds), 'data-instruct="request"')
  if (run.cleared > 0 && !run.posts.some(p => p.id.startsWith('grid'))) {
    return prompt(de.newSite, de.reinforcements, 'data-instruct="grid3"')
  }
  return ''
}

/** Present the exact paused countdown and two costs independently of flight visibility or voice. */
export function radioSheet(run: Run) {
  const enough = run.commandPoints >= rules.holdPoints
  const remaining = delivery.arrivalSeconds - story.radioSeconds
  return `<header><h2 id="radio-title">${icon('flight')}${text.signal}</h2><small>${text.halted} · ${clock(time(run))}</small></header>
    <p class="transcript"><b>${lines.radio.source}</b> ${lines.radio.text}</p>
    <p id="radio-question">${text.radio} ${clock(mission.departureSeconds)}.</p>
    <div class="answers">
      <button data-reply="schedule"><strong>${text.schedule} · ${clock(remaining)} · ${points(0)}</strong><small>${text.closed}</small></button>
      <button data-reply="hold" ${enough ? '' : 'disabled'}><strong>${text.hold} · ${clock(remaining + story.delaySeconds)} · ${points(rules.holdPoints)}</strong><small>${text.opens}</small></button>
    </div>
    ${enough ? '' : `<p class="missing">${text.noPoint}</p>`}
    <footer><span>${text.train} · ${clock(remaining)}</span><button data-play="skip">${text.skipFlight} · G</button>
      <button data-action="menu" aria-keyshortcuts="Escape" aria-haspopup="dialog" aria-controls="pause">${navigation.menu} · Esc</button></footer>`
}

/** Show both exclusive carriage outcomes and require explicit confirmation of the selected one. */
export function carriageSheet(choice?: 'passengers' | 'archive') {
  return `<p>${text.archiveRequest}</p>
    <p class="warning">${text.due} · ${clock(story.defaultSeconds)}</p>
    <div class="cargo-options">
      ${(['passengers','archive'] as const).map(key => {
        const people = key === 'passengers'
        return `<button class="choice" data-cargo="${key}" aria-pressed="${choice === key}">
          <span>${people ? text.people : text.files}${icon(people ? 'train' : 'request')}</span>
          <small>${people ? text.peopleResult : text.filesResult}</small></button>`
      }).join('')}
    </div>
    <p>${text.irreversible}</p>
    <footer><button data-play="cancel">${text.later}</button>
    <button class="go" data-confirm="${choice ?? ''}" ${choice ? '' : 'disabled'}>${text.decide}</button></footer>`
}

/** Render a chronological order book from current decisions and absolute mission times. */
export function journal(run: Run) {
  const items: string[][] = [[text.workshop, workshopState(run)]]
  if (run.radio === 'hold' || run.radio === 'schedule') {
    items.unshift([text.answer, text[run.radio] + ' · ' + clock(run.arrivalSeconds)])
  }
  if (time(run) >= story.archiveSeconds) {
    items.push([text.last, run.carriage === 'open' ? text.undecided + ' · ' + clock(story.defaultSeconds) :
      run.defaulted ? text.default : text[run.carriage]])
  }
  items.push([bonusText(run), ''])
  return items.map(([name,value]) => `<li>${name}<span>${value}</span></li>`).join('')
}

/** Choose the station master's letter for the current result. Only the debrief owns the report anchor. */
export function letter(run: Run, report = false) {
  const departed = run.status === 'departed'
  const first = run.radio === 'hold' ? time(run) < run.arrivalSeconds ? text.beforeDelivery :
    workshopOpen(run) ? text.fromCrew : text.beforeDusk : run.radio === 'schedule' ? text.withoutCrew : text.beforeReply
  const ending = !departed ? text.lostLetter : run.defaulted ? text.defaultLetter :
    run.carriage === 'passengers' ? text.peopleLetter : text.filesLetter
  const writing = run.status === 'holding'
  return `<article class="field-post"${report ? ' id="letter"' : ''}>
      <header><h3>${text.letter}</h3><span>${text.fiction}</span></header>
      <p>${text.greeting}</p><p>${writing ? bunkerText.dispatch : first}</p><p>${writing ? bunkerText.dispatchEnd : ending}</p><p>${text.farewell}</p>
      <small>${text.author}</small>
    </article>`
}

/** Derive the manifest, letter and history from a completed mission without changing it. */
export function aftermath(run: Run) {
  const departed = run.status === 'departed'
  const result = (key: 'passengers' | 'archive') => !departed ? text.noDeparture : run.carriage === key ? text.done : text.left
  return `<section class="manifest">
    <h3>${text.manifest}${run.defaulted ? ' · ' + text.automatic : ''}</h3>
    <dl>${(['passengers','archive'] as const).map(k => `<div><dt>${text[k]}</dt><dd>${result(k)}</dd></div>`).join('')}</dl>
    <small>${workshopState(run)}</small>
    </section>
    ${letter(run, true)}
    <aside class="historical"><h3>${text.history}</h3><p>${text.context}</p></aside>`
}
