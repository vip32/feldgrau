/** @file Proposed game values for the three-wave Stalingrad playtest. */

import { assertMission, type Mission } from '../simulation/mission'

export const mission = {
  station: { initial: 100, failureAt: 0, lossPerBreach: 10 },
  departureSeconds: 210,
  waves: [
    { startSeconds: 30, count: 4, intervalSeconds: 5 },
    { startSeconds: 90, count: 6, intervalSeconds: 5 },
    { startSeconds: 150, count: 8, intervalSeconds: 5 },
  ],
  budget: { rm: 850, commandPoints: 3 },
  costs: { occupy: 150, build: 250, capacity: 200, range: 250, delivery: 150, priorityPoints: 1 },
  delivery: { bookingClosesSeconds: 60, arrivalSeconds: 80, spaces: 1 },
} as const satisfies Mission

assertMission(mission)
