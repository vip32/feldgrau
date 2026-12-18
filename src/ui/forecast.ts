/** @file Shared silhouettes and composition notes for the timetable, field markers and wave preview. */

import { de } from '../content/de'
import { preview } from '../content/escalation'
import { icon } from './icons'

const marks = {
  infantry: 'M3 11l1.5-2C5 4.5 7.5 2 12 2s7 2.5 7.5 7l1.5 2H3ZM7 11v1a5 5 0 0 0 10 0v-1M9 16l-6 3-1 3h20l-1-3-6-3',
  truck: 'M1 6h13v9H1zM16 9h4l3 5v3h-7zM1 17h22M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  car: 'M2 12l5-4h7l4 4 4 1v4H2zM10 8V1l7 2-7 2M8 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0M21 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  tank: 'M6 20l-4-4a2 2 0 0 1 2-3h16a2 2 0 0 1 2 3l-4 4zM5 11l3-5h6l3 5zM15 8h8M7 16h10',
}

export const threats = ['truck', 'car', 'tank', 'flights'] as const
type Threat = typeof threats[number]

/** Draw a unit symbol at any scale. The surrounding label supplies its name. */
export function silhouette(key: Threat | 'infantry') {
  return key === 'flights' ? icon('flight') :
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="${marks[key]}"/></svg>`
}

/** Return the infantry and scheduled additions in one wave, before any passengers disembark. */
export function composition(wave: number, labels = false) {
  const mix = preview(wave)
  const units = [de.line, ...(wave >= 2 ? [de.runner] : []), ...(wave >= 4 ? [de.guard] : [])].join(' · ')
  const foot = labels
    ? `<b>${mix.infantry} ${units}</b>`
    : `<b data-threat="infantry" role="img" aria-label="${mix.infantry} × ${units}" title="${units}">${silhouette('infantry')}${mix.infantry}</b>`
  return foot + threats.filter(key => mix[key]).map(key => {
    const name = mix[key] + ' × ' + de[key]
    return `<b data-threat="${key}" aria-label="${name}" title="${name}">${silhouette(key)}${labels ? name : mix[key]}</b>`
  }).join('')
}
