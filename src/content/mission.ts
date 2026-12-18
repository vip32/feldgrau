/** @file Shared timetable, default budget and provisional game values for The Last Train. */

import { assertMission, type Mission } from '../simulation/mission'

export const mission = {
  station: { initial: 100, failureAt: 0, lossPerBreach: 10 },
  departureSeconds: 630,
  waves: [
    { startSeconds: 30, count: 8, pack: 4, intervalSeconds: 9, health: 4 },
    { startSeconds: 70, count: 20, pack: 4, intervalSeconds: 14, health: 5 },
    { startSeconds: 150, count: 20, pack: 4, intervalSeconds: 10, health: 6 },
    { startSeconds: 210, count: 21, pack: 3, intervalSeconds: 6, health: 5 },
    { startSeconds: 270, count: 24, pack: 3, intervalSeconds: 4, health: 8 },
    { startSeconds: 330, count: 28, pack: 4, intervalSeconds: 6, health: 6 },
    { startSeconds: 390, count: 32, pack: 4, intervalSeconds: 5, health: 7 },
    { startSeconds: 450, count: 36, pack: 4, intervalSeconds: 5, health: 7 },
    { startSeconds: 510, count: 40, pack: 5, intervalSeconds: 5, health: 8 },
    { startSeconds: 570, count: 45, pack: 5, intervalSeconds: 5, health: 9 },
  ],
  budget: { rm: 850, commandPoints: 3 },
  costs: {
    occupy: 150, build: 250, capacity: 100, range: 250, aa: 200, master: 200, ap: 100,
    reserve: 200, delivery: 150, priorityPoints: 1, repair: 50, replace: 100,
  },
  delivery: { bookingClosesSeconds: 210, arrivalSeconds: 295, spaces: 1 },
  story: {
    radioSeconds: 215, delaySeconds: 30, duskSeconds: 330, archiveSeconds: 390,
    choiceSeconds: 450, defaultSeconds: 570,
  },
} as const satisfies Mission

assertMission(mission)
