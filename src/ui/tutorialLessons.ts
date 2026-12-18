/** @file Connect the ordered film identifiers to their independent exercises and diagrams. */

import type { LessonId } from '../content/tutorialFilms'
import type { Drill } from '../content/tutorialPractice'
import type { Board } from './tutorialBoard'
import { placement } from '../content/tutorialPlacement'
import { placementBoard } from './tutorialPlacement'

import { objective, upgrades, wave } from '../content/tutorialQuick'
import { objectiveBoard, upgradesBoard, waveBoard } from './tutorialQuick'

export const lessons: Partial<Record<LessonId, { drill: Drill, board: Board }>> = {
  objective: {drill: objective, board: objectiveBoard},
  upgrades: {drill: upgrades, board: upgradesBoard},
  wave: {drill: wave, board: waveBoard},
  placement: {drill: placement, board: placementBoard},
}
