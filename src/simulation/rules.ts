/** @file Shared timing, game costs and coverage for the rail yard simulation. */

import { travelSeconds } from './mission'
import type { Post } from './run'

export const ticksPerSecond = 20
export const rules = {
  travelSeconds, actionSeconds: .5, prioritySeconds: 12, rechargeSeconds: 60,
  deliveryReward: 350, waveReward: 100, earlyReward: 50,
  baseRadius: 16, extendedRadius: 24, holdPoints: 1,
  volleyCooldown: 5, bombRadius: 9, raidPoints: 1, raidDelay: 2, raidCooldown: 24, rallySeconds: 2,
  airWarningSeconds: 18, airDisableSeconds: 6, blackoutSeconds: 2, blackoutPoints: 1,
  veteranFlights: 2, veteranExperience: 12, trainingExperience: 4,
  reserveSeconds: 4, reserveActionSeconds: 1.75, captureSeconds: 8, truckStop: .43, slowSeconds: 3,
  eventTicks: 46, fallenTicks: 144,
} as const

// Offset the extra distance from the back row and across the tracks.
const reachBonus = new Map([['store', 8], ['depot', 7], ['tower', 15]])

/** Return effective coverage in yard units, including the site's reach bonus. */
export function radius(post: Pick<Post, 'id' | 'upgrade'>): number {
  return (post.upgrade === 'range' ? rules.extendedRadius : rules.baseRadius) + (reachBonus.get(post.id) ?? 0)
}
