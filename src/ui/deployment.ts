/** @file Presents the station difficulty choices before the first order of a new run. */

import { bunkerText } from '../content/bunker'
import { de } from '../content/de'
import { dossierText } from '../content/dossier'
import { refinement as text } from '../content/refinement'
import { startingFunds, type Difficulty } from '../simulation/run'
import { icon } from './icons'
import { money } from './mission'
import './deployment.css'

const key = 'feldgrau.stalingrad.difficulty'
export const levels = ['recruit', 'soldier', 'veteran'] as const

/** Read a known preference for a fresh station. Unavailable or damaged data defaults to Soldier. */
export function preferredDifficulty(): Difficulty {
  try {
    const stored = localStorage.getItem(key)
    return levels.find(level => level === stored) ?? 'soldier'
  } catch { return 'soldier' }
}

/** Remember only accepted changes. If storage is blocked, the session still retains the choice. */
export function rememberDifficulty(difficulty: Difficulty) {
  try { localStorage.setItem(key, difficulty) } catch { /* Optional preference. */ }
}

/** Ask before station entry or the first bunker booking. Resolve immediately on confirmation or cancel. */
export function deployment(current: Difficulty, destination: 'yard' | 'requests') {
  const dialog = document.createElement('dialog')
  dialog.id = 'deployment'
  dialog.setAttribute('aria-labelledby', 'deployment-heading')
  dialog.innerHTML = `
    <header>
      <div><small>${de.city} · ${dossierText.date}</small><h2 id="deployment-heading">${text.difficulty}</h2></div>
    </header>
    <form>
      <div class="levels" role="radiogroup" aria-labelledby="deployment-heading">
        ${levels.map(level => `
          <label>
            <input name="level" type="radio" value="${level}" ${level === current ? 'checked autofocus' : ''}
              aria-labelledby="rank-${level}" aria-describedby="funds-${level} effect-${level}">
            <strong id="rank-${level}">${text[level]}</strong>
            <b id="funds-${level}">${icon('coins')}${money(startingFunds[level])}</b>
            <span id="effect-${level}">${text.deployment[level]}</span>
          </label>`).join('')}
      </div>
      <footer>
        <button type="button">${icon('left')}${de.cancel}</button>
        <small><kbd>B</kbd> ${text.deployment.edit}</small>
        <button data-deploy>${destination === 'requests' ? bunkerText.requests : dossierText.enter}${icon('right')}</button>
      </footer>
    </form>`
  document.body.append(dialog)
  return new Promise<Difficulty | null>(resolve => {
    function finish(choice: Difficulty | null) {
      dialog.close()
      dialog.remove()
      resolve(choice)
    }
    const form = dialog.querySelector('form')!
    form.onsubmit = event => {
      event.preventDefault()
      finish(form.querySelector<HTMLInputElement>('input:checked')!.value as Difficulty)
    }
    dialog.oncancel = () => finish(null)
    dialog.querySelector('button')!.onclick = () => finish(null)
    dialog.showModal()
  })
}
