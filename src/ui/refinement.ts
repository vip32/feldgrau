/** @file Configures a fresh station, announces bonus freight and records local scores per ruleset. */

import { refinement as text } from '../content/refinement'
import { de } from '../content/de'
import { routes, station } from '../content/field'
import { balance, rules, startingFunds, ticksPerSecond, type Difficulty, type Run } from '../simulation/run'
import { latePressure, stationVersion } from '../simulation/rules'
import type { Session } from '../simulation/session'
import { levels, rememberDifficulty } from './deployment'
import { clock, money } from './mission'
import './refinement.css'

const scoreKey = 'feldgrau.stalingrad.record.'

/** Describe the crew consequences for a setup choice or a post on its saved rules. */
export function difficultyText(difficulty: Difficulty, ruleVersion: Run['ruleVersion']) {
  if (latePressure({ difficulty, ruleVersion })) return text.level.soldier + ' ' + text.latePressure
  return difficulty === 'veteran' && ruleVersion >= 10
    ? text.veteranPressure(rules.damageThreshold, rules.lateVeteranThreshold) : text.level[difficulty]
}

/** Briefing controls apply only before any purchases. An active checkpoint never changes in place. */
export function missionOptions(briefing: HTMLElement, session: Session, refresh: () => void) {
  const block = document.createElement('section')
  block.className = 'mission-options'
  block.innerHTML = `<form>
    <label>${text.difficulty}
      <select id="difficulty">${levels.map(d => `<option value="${d}">${text[d]}</option>`).join('')}</select>
    </label>
    <label>${text.seed}
      <input id="seed" required type="number" step="1" min="1" max="999999" title="${text.seedHint}">
    </label>
    <button type="button" id="shuffle">${text.shuffle}</button>
    <button id="apply-setup">${text.apply}</button>
    </form><p></p><small></small>`
  briefing.querySelector('.ledger')!.after(block)
  const form = block.querySelector('form')!
  const seed = block.querySelector('input')!
  const level = block.querySelector('select')!
  const apply = block.querySelector<HTMLButtonElement>('#apply-setup')!
  const shuffle = block.querySelector<HTMLButtonElement>('#shuffle')!
  const description = block.querySelector('p')!
  const caption = block.querySelector('small')!
  let key = ''
  function explain() {
    const difficulty = level.value as Difficulty
    const curve = balance({ difficulty, ruleVersion: session.run.ruleVersion })
    const hint = curve.reinforced ? ' ' + text.reinforced : ''
    description.textContent = money(startingFunds[difficulty]) + ' · ' + difficultyText(difficulty, session.run.ruleVersion) + hint
    apply.disabled = level.value === session.run.difficulty && seed.valueAsNumber === session.run.seed
  }
  form.oninput = explain
  shuffle.onclick = () => {
    seed.value = String(1 + (session.run.seed + Math.floor(Math.random() * 999998)) % 999999)
    explain()
  }
  form.onsubmit = event => {
    event.preventDefault()
    if (!apply.disabled && session.configure(level.value as Difficulty, seed.valueAsNumber)) {
      rememberDifficulty(session.run.difficulty)
      refresh()
    }
  }
  function update(reset = false) {
    const run = session.run
    const editable = session.mode === 'ready' && !run.posts.length && run.delivery === 'open' && !run.reserve && !run.priorityUntil
    const state = [run.seed, run.difficulty, run.ruleVersion, editable].join('/')
    if (!reset && state === key) return
    key = state
    seed.value = String(run.seed)
    level.value = run.difficulty
    seed.disabled = level.disabled = !editable
    apply.hidden = shuffle.hidden = !editable
    const original = run.ruleVersion < stationVersion
    caption.textContent = editable ? text.beforeSetup : original ? text.original : text.locked
    explain()
  }
  briefing.addEventListener('close', () => update(true))
  return update
}

/** Describe the seeded one-wave delivery condition wherever the player reviews upcoming orders. */
export function bonusText(run: Run) {
  const amount = money(rules.bonusReward)
  const condition = run.bonus === 'earned' || run.bonus === 'missed' ? text[run.bonus] : text.bonusGoal
  return `${text.bonus} · ${de.wave} ${run.bonusWave} · ${condition} ${run.bonus === 'missed' ? '' : '(+' + amount + ')'}`
}

type Score = { previous: number | null; best: number; temporary: boolean }
const records = new WeakMap<Run, Score>()
const temporaryRecords = new Map<string, { last: number; best: number }>()

/** Record a terminal attempt once, even when the letter is reopened. Never score a carriage choice. */
export function recordAttempt(run: Run): Score | null {
  if (run.status === 'holding') return null
  const recorded = records.get(run)
  if (recorded) return recorded
  // Recruit shared its original scores through version 8.
  const legacy = run.ruleVersion === 7 || run.ruleVersion === 8 && run.difficulty === 'recruit'
  const key = scoreKey + (legacy ? '' : 'v' + run.ruleVersion + '.') + run.difficulty + (run.training ? '.trained' : '')
  const pending = temporaryRecords.get(key)
  let previous = pending?.last ?? null
  let best = pending?.best ?? 0
  let temporary = false
  const valid = (value: number) => Number.isInteger(value) && value >= 0 && value <= 100
  // Another tab may have improved the record since this page last wrote it.
  try {
    const row = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (row && valid(row.last) && valid(row.best) && row.best >= row.last) {
      previous ??= row.last
      best = Math.max(best, row.best)
    }
  } catch { /* Ignore damaged optional history. */ }
  const last = run.status === 'departed' ? run.station : 0
  best = Math.max(last, best)
  try {
    localStorage.setItem(key, JSON.stringify({ last, best }))
    temporaryRecords.delete(key)
  } catch {
    temporary = true
    temporaryRecords.set(key, { last, best })
  }
  const result = { previous, best, temporary }
  records.set(run, result)
  return result
}

// Draw the same north-up approaches as the site plan. The label also identifies the route without color.
const paths = routes.map(route => 'M' + route.map(p => `${p.x},${-p.z}`).join(' '))
function approachSketch(lane: number) {
  return `<svg aria-hidden="true" viewBox="-38 4 76 26" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="${paths.join('')}" stroke="#797568"/>
    <path d="${paths[lane]}" stroke="var(--gold)" stroke-width="2.5"/>
    <circle cx="${station.x}" cy="${-station.z}" r="2" fill="var(--ivory)"/>
  </svg>`
}

/** Render a separate chronological log so station scores never grade the letter or manifest. */
export function historyPanel(run: Run, siteName: (id: string) => string) {
  const record = recordAttempt(run)
  if (!record) return ''
  const winner = run.posts.reduce<typeof run.posts[number] | undefined>((top, post) =>
    post.credited > (top?.credited ?? 0) ? post : top, undefined)
  const log = run.moments.map(m => {
    const time = clock(Math.floor(m.tick / ticksPerSecond))
    const event = text.moments[m.kind]
    if (m.kind === 'breach' || m.kind === 'capture') {
      return `<li class="station-loss"><time>${time}</time>${event}${approachSketch(m.lane)}
        <b>${de.wave} ${m.wave} · ${text.approaches[m.lane]}</b><span>−${m.amount}</span></li>`
    }
    const detail = m.id ? siteName(m.id) : m.kind === 'bonus' ? '+' + money(m.amount) : ''
    return `<li><time>${time}</time>${event}<span>${detail}</span></li>`
  })
  return `<section class="service-record"><h3>${text[run.difficulty]} · ${text.seed} ${run.seed}${run.training ? ' · ' + text.training : ''}</h3>
    <div><p>${text.record} <strong>${text.previous} ${record.previous ?? '—'} · ${text.best} ${record.best}</strong></p>
    <p>${text.strongest} <strong>${winner ? siteName(winner.id) + ' · ' + winner.credited : '—'}</strong></p></div>
    <small>${text.comparison} ${record.temporary ? text.temporary : ''}</small>
    <details><summary>${text.highlights} · ${log.length}</summary>
    <ol>${log.join('') || '<li>' + text.empty + '</li>'}</ol></details></section>`
}
