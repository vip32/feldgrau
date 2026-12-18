/** @file Shared timing, game costs and coverage for the rail yard simulation. */

import { mission } from '../content/mission'
import { travelSeconds } from './mission'
import type { Post, Run } from './run'

// A replay keeps the rule set it started with, including future checkpoints.
export const stationVersion = 12
export const stationVersions = [7, 8, 9, 10, 11, stationVersion] as const
export const ticksPerSecond = 20
export const startingFunds = { recruit: 1000, soldier: mission.budget.rm, veteran: 750 } as const
export const rules = {
  travelSeconds, actionSeconds: .5, prioritySeconds: 12, latePrioritySeconds: 8, rechargeSeconds: 60,
  deliveryReward: 350, waveReward: 100,
  bonusReward: 50, damageThreshold: 5, lateVeteranThreshold: 4, damageDelay: 1.2, lateDamageDelay: 1.4,
  ordinaryTank: .25, ordinaryCar: .5, apMultiplier: 1.5,
  baseRadius: 16, extendedRadius: 24, holdPoints: 1,
  volleyCooldown: 5, bombRadius: 10, suppressionSeconds: 3, raidPoints: 1, raidDelay: 2, raidCooldown: 24, rallySeconds: 2,
  airWarningSeconds: 18, passLeadSeconds: 4, airDisableSeconds: 6, blackoutSeconds: 2, blackoutPoints: 1,
  flyoutSeconds: 3, towerReliefSeconds: 9, eastEndurance: 10, postEndurance: 7,
  veteranFlights: 2, veteranExperience: 12, trainingExperience: 4,
  reserveSeconds: 4, reserveActionSeconds: 1.75, captureSeconds: 8, truckStop: .43, slowSeconds: 3,
  eventTicks: 46, fallenTicks: 144,
} as const

const current = { earlyReward: 20, areaDamage: 2, reinforced: true } as const
const original = { earlyReward: 50, areaDamage: 3, reinforced: false } as const

const priorCosts = { ...mission.costs, capacity: 200 } as const

/** Return the prices used for orders, previews and replay throughout this attempt. */
export function costsFor(run: Pick<Run, 'ruleVersion'>) {
  return run.ruleVersion < 11 ? priorCosts : mission.costs
}

/** Return station values for this attempt. Recruit and continued older games keep the initial curve. */
export function balance(run: Pick<Run, 'difficulty' | 'ruleVersion'>) {
  return run.ruleVersion < 8 || run.difficulty === 'recruit' ? original : current
}

/** Identify the Soldier curve with concentrated late attacks and more costly downtime. */
export function latePressure(run: Pick<Run, 'difficulty' | 'ruleVersion'>) {
  return run.ruleVersion >= 12 && run.difficulty === 'soldier'
}

/** Return the pressure-free seconds earned by a successful water tower interception. */
export function towerRelief(run: Run) {
  return latePressure(run) ? rules.towerReliefSeconds : rules.flyoutSeconds
}

/** Return the damaged crew's firing interval multiplier at the current mission time. */
export function damageDelay(run: Run) {
  return latePressure(run) && run.tick >= mission.story.duskSeconds * ticksPerSecond
    ? rules.lateDamageDelay : rules.damageDelay
}

/** Return the number of seconds of double fire granted by the next priority order. */
export function prioritySeconds(run: Run) {
  return latePressure(run) && run.tick >= mission.story.duskSeconds * ticksPerSecond
    ? rules.latePrioritySeconds : rules.prioritySeconds
}

/** Return the fixed strike radius in yard metres for the current replay version. */
export function blastRadius(run: Run) {
  return run.ruleVersion >= 12 ? rules.bombRadius : 9
}

// Offset the extra distance from the back row, the far eastern spur and across the tracks.
const reachBonus = new Map([['store', 8], ['depot', 7], ['tower', 15], ['grid4', 4]])

/** Return effective coverage in yard units, including the site's reach bonus. */
export function radius(post: Pick<Post, 'id' | 'upgrade'>): number {
  // Limit the central junction's overlapping area coverage. Its basic role stays unchanged.
  if (post.id === 'grid2' && post.upgrade === 'range') return 18
  return (post.upgrade === 'range' ? rules.extendedRadius : rules.baseRadius) + (reachBonus.get(post.id) ?? 0)
}
