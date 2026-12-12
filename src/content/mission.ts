/** @file Soldier difficulty timetable and provisional game values for The Last Train. */

import { assertMission, type Mission } from '../simulation/mission'

export const mission = {
  station: { initial: 100, failureAt: 0, lossPerBreach: 10 },
  departureSeconds: 630,
  waves: [
    { startSeconds: 30, count: 4, intervalSeconds: 5, health: 3 },
    { startSeconds: 90, count: 6, intervalSeconds: 5, health: 4 },
    { startSeconds: 150, count: 8, intervalSeconds: 5, health: 5 },
    { startSeconds: 210, count: 7, intervalSeconds: 5, health: 5 },
    { startSeconds: 270, count: 8, intervalSeconds: 5, health: 5 },
    { startSeconds: 330, count: 8, intervalSeconds: 5, health: 6 },
    { startSeconds: 390, count: 9, intervalSeconds: 5, health: 6 },
    { startSeconds: 450, count: 8, intervalSeconds: 5, health: 6 },
    { startSeconds: 510, count: 9, intervalSeconds: 5, health: 6 },
    { startSeconds: 570, count: 10, intervalSeconds: 5, health: 7 },
  ],
  budget: { rm: 850, commandPoints: 3 },
  costs: { occupy: 150, build: 250, capacity: 200, range: 250, delivery: 150, priorityPoints: 1 },
  delivery: { bookingClosesSeconds: 210, arrivalSeconds: 295, spaces: 1 },
  story: {
    radioSeconds: 215, delaySeconds: 30, duskSeconds: 330, archiveSeconds: 390,
    choiceSeconds: 450, defaultSeconds: 570,
  },
} as const satisfies Mission

assertMission(mission)
