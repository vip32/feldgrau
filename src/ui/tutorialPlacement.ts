/** @file A straight stretch of road within reach of two positions separated by a ruined wall. */

import { board, cross, layer, move, objective, pin, post, range, ring, road, route, shot, unit, wall } from './tutorialBoard'

// The same terrain and shot geometry carry through to upgrades and the first wave.
export const approach = road('M-45 100C130 100 195 175 340 175H545C640 175 705 140 785 140')
  + route('M42 110C151 127 203 170 309 174')
  + objective(785, 140)
  + wall(350, 245, 49)

const squad = unit('squad', 430, 175)
const sight = (x1: number, x2: number, y2: number) =>
  `<path d="M${x1} 315L${x2} ${y2}" stroke="#fff1ce" stroke-width="4" stroke-dasharray="9 6"/>`

const sites = ['start', 'preview', 'left', 'right']
const exercise = [...sites, 'blocked', 'clear']

export const placementBoard = board(
  approach
  + layer(range(270, 315, 245) + range(590, 315, 245), [1, 2], exercise)
  + layer(move(squad, -112, 0), [0], [])
  + layer(squad, [1, 2], exercise)
  + layer(ring(270, 315, 56) + sight(270, 350, 245) + cross(350, 245), [], ['left', 'blocked'])
  + layer(ring(590, 315, 56) + sight(590, 430, 175), [], ['right'])
  + layer(shot(590, 315, 430, 175), [], ['clear'])
  + layer(post(270, 315, 1, false), [0, 1, 2], [...sites, 'clear'])
  + layer(post(590, 315, 2, false), [0, 1, 2], [...sites, 'blocked'])
  + layer(post(270, 315, 1, true, -41), [], ['blocked'])
  + layer(post(590, 315, 2, true, -139), [], ['clear']),
  { left: pin(165, 315), right: pin(695, 315) },
)
