/** @file Connect the ordered film identifiers to their independent exercises and diagrams. */

import type { LessonId } from '../content/tutorialFilms'
import type { Drill } from '../content/tutorialPractice'
import type { Board } from './tutorialBoard'
import { placement } from '../content/tutorialPlacement'
import { placementBoard } from './tutorialPlacement'
import { objective, upgrades, wave } from '../content/tutorialQuick'
import { objectiveBoard, upgradesBoard, waveBoard } from './tutorialQuick'
import { supply, threats, repair } from '../content/tutorialSupport'
import { supplyBoard, threatsBoard, repairBoard } from './tutorialSupport'
import { airDefense, strike, reserve } from '../content/tutorialTactics'
import { airDefenseBoard, strikeBoard, reserveBoard } from './tutorialTactics'

export const lessons: Record<LessonId, { drill: Drill, board: Board }> = {
  objective: {drill: objective, board: objectiveBoard},
  placement: {drill: placement, board: placementBoard},
  upgrades: {drill: upgrades, board: upgradesBoard},
  wave: {drill: wave, board: waveBoard},
  supply: {drill: supply, board: supplyBoard},
  threats: {drill: threats, board: threatsBoard},
  repair: {drill: repair, board: repairBoard},
  airDefense: {drill: airDefense, board: airDefenseBoard},
  strike: {drill: strike, board: strikeBoard},
  reserve: {drill: reserve, board: reserveBoard},
}
