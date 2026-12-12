/** @file Stores the pilot's optional training reward separately from the retry checkpoint. */

import { positions } from '../content/field'
import { researchText as text } from '../content/research'
import type { Session } from '../simulation/session'
import { siteName } from './orders'
import './research.css'

const key = 'feldgrau.stalingrad.research'

function readAward() {
  try {
    const record = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (record?.version === 1 && (record.site === null || positions.some(p => p.id === record.site))) {
      return { site: record.site as string | null }
    }
  } catch { /* A missing or unreadable award never prevents a new mission. */ }
  return null
}

/** Mount the opt-in briefing control and return hooks for HUD updates, result and restart sheets. */
export function research(briefing: HTMLElement, session: Session, redraw: () => void) {
  let award = readAward()
  let temporary = false
  let awardedRun: typeof session.run | undefined
  const block = document.createElement('section')
  block.className = 'training'
  briefing.querySelector('.trial')!.before(block)
  let previous = ''
  const bonus = (site: string | null) => text.bonus + (site ? ' ' + text.returning + ' · ' + siteName(site) : '')

  function update() {
    const run = session.run
    if (run.status === 'departed' && awardedRun !== run) {
      awardedRun = run
      const veterans = run.posts.filter(post => !post.lost && post.veteran && post.upgrade !== 'aa')
      const best = veterans.sort((a, b) => b.experience - a.experience)[0]
      award = { site: best?.id ?? null }
      try {
        localStorage.setItem(key, JSON.stringify({ version: 1, ...award }))
        temporary = false
      } catch { temporary = true }
    }
    const ready = session.mode === 'ready'
    const state = [ready, run.training, run.instructor, !!award, award?.site, temporary].join('/')
    if (state === previous) return
    previous = state
    const option = ready && award ? `<label><input type="checkbox" data-training ${run.training ? 'checked' : ''}>${text.enable}</label>` : ''
    const description = run.training ? bonus(run.instructor) : award ? bonus(award.site) + (ready ? '' : ' ' + text.where) : text.locked
    block.innerHTML = `<h3>${run.training ? text.applied : text.title}</h3>${option}<p>${description}</p>`
  }

  block.addEventListener('change', event => {
    const input = event.target as HTMLInputElement
    if (award && session.setTraining(input.checked, award.site)) {
      update()
      block.querySelector('input')?.focus({ preventScroll: true })
      redraw()
    }
  })

  function sheet(kind: string, detail: HTMLElement) {
    if (kind !== 'result' && kind !== 'restart') return
    update()
    if (!award) return
    const won = kind === 'result' && session.run.status === 'departed'
    const placement = won ? '.debrief' : 'footer'
    detail.querySelector(placement)!.insertAdjacentHTML('beforebegin',
      `<aside class="training"><strong>${won ? text.award : text.title}</strong> · ${text.where}
        ${won ? bonus(award.site) : ''} ${temporary ? text.temporary : ''}</aside>`)
  }

  return { update, sheet }
}
