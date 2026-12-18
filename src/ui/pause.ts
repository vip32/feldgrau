/** @file Present a suspended station and confirm destructive actions without changing the session. */

import { de } from '../content/de'
import { navigation as text } from '../content/navigation'
import { ticksPerSecond } from '../simulation/run'
import type { Session } from '../simulation/session'
import type { panel } from './panel'
import type { play } from './play'
import { deployment } from './deployment'
import { icon } from './icons'
import { clock } from './mission'
import './pause.css'

/** Return the menu and its confirmation dialog for mounting before the clock listeners attach. */
export function pauseMarkup(): string {
  return `<dialog id="pause" aria-labelledby="pause-heading">
    <header><div><small>${de.city} · ${de.chapter}</small><h2 id="pause-heading">${text.pause}</h2></div><time></time></header>
    <button data-pause="resume" autofocus>${icon('resume')}<span></span><kbd>Esc</kbd></button>
    <button data-pause="plan">${icon('wave')}${de.briefing}</button>
    <button data-pause="settings">${icon('settings')}${de.settings}</button>
    <button data-pause="controls">${icon('help')}${de.help}</button>
    <button data-pause="load">${icon('folder')}${de.load}<time></time></button>
    <small id="load-reason"></small>
    <button data-pause="restart">${icon('turn')}${text.restart}</button>
    <button data-pause="bunker">${icon('left')}${de.toBunker}</button>
    <p role="alert"></p>
  </dialog>
  <dialog id="confirmation" aria-labelledby="confirm-title" aria-describedby="confirm-message">
    <header><h2 id="confirm-title"></h2></header>
    <p id="confirm-message"></p>
    <form method="dialog">
      <button value="cancel" data-cancel autofocus>${de.cancel}</button>
      <button value="accept" data-accept></button>
    </form>
  </dialog>`
}

/** Return whole mission seconds from the session's validated checkpoint, or null without a slot. */
export function checkpointTime(saved: string | null): number | null {
  return saved ? Math.floor(JSON.parse(saved).tick / ticksPerSecond) : null
}

/** Show current and saved times separately. A mandatory call stays open underneath the menu. */
export function openPause(dialog: HTMLDialogElement, session: Session, origin: 'yard' | 'radio' | 'report'): void {
  if (dialog.open) return
  const get = (selector: string) => dialog.querySelector<HTMLElement>(selector)!
  const pending = origin === 'radio'
  const saved = checkpointTime(session.saved)
  get('header time').textContent = clock(Math.floor(session.run.tick / ticksPerSecond))
  get('[data-pause="resume"] span').textContent = pending ? text.call : origin === 'report' ? text.report : text.resume
  get('[data-pause="load"] time').textContent = saved === null ? '' : clock(saved)
  get('#load-reason').textContent = pending ? text.blocked : saved === null ? text.noSave : ''
  for (const key of ['load','plan','bunker']) {
    const button = get('[data-pause="' + key + '"]')
    const disabled = pending || key === 'load' && saved === null
    button.toggleAttribute('disabled', disabled)
    if (disabled) button.setAttribute('aria-describedby', 'load-reason')
    else button.removeAttribute('aria-describedby')
  }
  get('[role="alert"]').textContent = ''
  dialog.showModal()
  dialog.scrollTop = 0
}

/** Resolve true only after explicit acceptance. Escape and the initially focused Cancel preserve progress. */
export function confirmAction(dialog: HTMLDialogElement, heading: string, warning: string, accept: string): Promise<boolean> {
  dialog.querySelector('h2')!.textContent = heading
  dialog.querySelector('p')!.textContent = warning
  const button = dialog.querySelector<HTMLButtonElement>('[data-accept]')!
  button.textContent = accept
  // The warning can appear beneath the pointer during a double-click on Load.
  button.onclick = event => {
    if (event.detail > 1) {
      event.preventDefault()
      dialog.querySelector<HTMLButtonElement>('[data-cancel]')!.focus()
    }
  }
  return new Promise(resolve => {
    function finish(accepted: boolean) {
      dialog.close()
      resolve(accepted)
    }
    dialog.querySelector('form')!.onsubmit = event => {
      event.preventDefault()
      finish(event.submitter === button)
    }
    dialog.oncancel = event => {
      event.preventDefault()
      finish(false)
    }
    dialog.showModal()
  })
}

/** Connect the menu to the live yard. Keep the parent modal mounted until an action succeeds. */
export function bindPause(ui: ReturnType<typeof panel>, game: ReturnType<typeof play>, plan: () => void,
  leave: () => void, focusYard: () => void) {
  const { pause, confirmation } = ui
  const { session } = game
  let busy = false

  function resume() {
    pause.close()
    if (session.run.status !== 'holding' && !ui.order.open) game.openReport()
  }

  async function restart() {
    let level = session.run.difficulty
    while (pause.open) {
      const proposed = await deployment(level, 'restart')
      if (!proposed) return
      level = proposed
      if (await confirmAction(confirmation, text.restart, de.resetWarning, de.restart)) {
        pause.close()
        game.restartMission(level)
        focusYard()
        return
      }
    }
  }

  async function choose(key: string) {
    const { run } = session
    if (key === 'resume') return resume()
    if (key === 'settings') return ui.settings.showModal()
    if (key === 'controls') return ui.dialog.showModal()
    if (key === 'restart') return restart()
    if (run.radio === 'pending') return
    if (key === 'plan') return plan()
    if (key === 'bunker') {
      if (run.status === 'holding' && session.mode !== 'ready') {
        if (!await confirmAction(confirmation, de.leaveMission, de.leaveWarning, de.toBunker)) return
        if (session.mode === 'playing') game.command('toggle')
      }
      pause.close()
      leave()
    } else if (key === 'load') {
      const time = checkpointTime(session.saved)
      if (time === null || !await confirmAction(confirmation, de.load, text.loadWarning(clock(time)), de.load)) return
      if (!game.loadCheckpoint()) {
        pause.querySelector('[role="alert"]')!.textContent = text.failed
        return
      }
      pause.close()
      focusYard()
    }
  }

  pause.oncancel = event => {
    event.preventDefault()
    if (!busy) resume()
  }
  pause.onclick = async event => {
    const key = (event.target as Element).closest<HTMLElement>('[data-pause]')?.dataset.pause
    if (!key || busy) return
    busy = true
    try { await choose(key) } finally { busy = false }
  }
  return () => {
    const { run } = session
    game.resetClock()
    openPause(pause, session, run.radio === 'pending' ? 'radio' : run.status === 'holding' ? 'yard' : 'report')
  }
}
