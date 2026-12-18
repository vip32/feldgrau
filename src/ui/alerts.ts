/** @file Displays mixed wave forecasts and mission-clock alerts independently of camera position or sound. */

import { refinement as text } from '../content/refinement'
import { de } from '../content/de'
import { mission } from '../content/mission'
import { towerRelief } from '../simulation/rules'
import { rules, ticksPerSecond, type Run } from '../simulation/run'
import { composition, silhouette } from './forecast'
import { clock, points } from './mission'
import { siteName } from './orders'

/** Connect persistent controls once so a ticking countdown never steals focus from the blackout button. */
export function alerts(overlay: HTMLElement) {
  const forecast = overlay.querySelector<HTMLButtonElement>('#forecast')!
  const warning = overlay.querySelector<HTMLElement>('#air-warning')!
  const status = warning.querySelector('div')!
  const blackout = warning.querySelector('button')!
  const capture = overlay.querySelector<HTMLElement>('#capture')!

  function airWarning(run: Run) {
    const { air, tick } = run
    warning.hidden = !air
    if (!air) return
    const eta = (air.impactTick - tick) / ticksPerSecond
    const delay = air.blackout ? rules.blackoutSeconds : rules.airDisableSeconds
    const safe = air.covered.length === air.targets.length
    const disabled = run.commandPoints < rules.blackoutPoints
    const countdown = eta > 0 ? de.alert + ' · ' + clock(eta) : de.airPast
    const summary = air.targets.map(id => {
      const covered = air.covered.includes(id)
      const seconds = Math.ceil(delay + Math.min(0, eta))
      const relief = eta <= 0 && air.towerCover?.includes(id)
      const action = relief ? de.pressurePause + ' ' + Math.ceil(towerRelief(run) + eta) + ' ' + de.seconds :
        covered ? eta > 0 ? de.covered : de.intercepted :
        seconds > 0 ? de.exposed + ' ' + seconds + ' ' + de.seconds : de.back
      return `<p data-site="${id}" data-coverage="${covered ? 'covered' : 'exposed'}">${siteName(id)} <b>${action}</b></p>`
    }).join('')
    warning.dataset.safe = String(safe)
    status.innerHTML = `<strong>${silhouette('flights')}${countdown}</strong>${summary || de.noTargets}`
    blackout.hidden = eta <= 0 || safe
    blackout.disabled = air.blackout || disabled
    blackout.innerHTML = air.blackout ? de.lightsOut + ' · ' + rules.blackoutSeconds + ' ' + de.seconds :
      `<kbd>O</kbd>${de.blackout} · ${points(rules.blackoutPoints)}
        <small>${disabled ? de.noPoints : de.exposed + ' ' + rules.airDisableSeconds + ' → ' + rules.blackoutSeconds + ' ' + de.seconds}</small>`
    blackout.title = disabled && !air.blackout ? de.noPoints : de.blackoutEffect
  }

  return (run: Run, wave: number, waiting: boolean) => {
    const holding = run.status === 'holding'
    const tank = run.groups.find(group => group.captureUntil)
    capture.hidden = !holding || !tank?.captureUntil
    if (tank?.captureUntil) {
      capture.innerHTML = `${silhouette('tank')}${de.capture} · ${clock((tank.captureUntil - run.tick) / ticksPerSecond)}`
    }
    if (holding) airWarning(run)
    else warning.hidden = true

    const next = waiting ? wave : wave + 1
    forecast.hidden = !holding || !warning.hidden || !capture.hidden || next > mission.waves.length
    const freight = run.bonus === 'active' || next === run.bonusWave && run.bonus === 'upcoming'
    const state = [next, run.difficulty, run.bonus, freight, !run.spawned, !run.posts.length, run.bonusWave].join('/')
    if (!forecast.hidden && forecast.dataset.key !== state) {
      forecast.dataset.key = state
      forecast.dataset.wave = String(next)
      const act = next <= 2 ? 0 : next <= 5 ? 1 : next <= 8 ? 2 : 3
      const title = !run.spawned ? text[run.difficulty] : text.acts[act]
      const detail = freight ? `<span>${de.wave} ${run.bonusWave} · ${text.bonusGoal} · +${rules.bonusReward} ${de.currency}</span>` : !run.spawned && !run.posts.length ? '<span class="setup-hint">' + text.setup + '</span>' : ''
      forecast.innerHTML = `<small>${title} · ${de.wave} ${next}<kbd>B</kbd></small>
        <div class="composition">${composition(next)}</div>${detail}`
      forecast.title = (!run.spawned ? text.setup : de.wavePlan) + ' · ' + de.briefing + ' (B)'
    }
  }
}
