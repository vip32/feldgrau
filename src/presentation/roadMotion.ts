/** @file Samples the service roads, reversing trucks and the lifetime of ruts in the snow. */

import { groupPosition, routes } from '../content/field'
import { ticksPerSecond, type Run } from '../simulation/run'
import { clamp } from './view'

export const roadLengths = routes.map(route => route.slice(1).reduce((total, point, i) =>
  total + Math.hypot(point.x - route[i].x, point.z - route[i].z), 0))

/** Return the chassis centre in metres, road bearing in radians and distance along a route. */
export function roadPose(lane: number, progress: number) {
  // Sample both axles so long vehicles round the bends instead of snapping.
  const half = 1.56 / roadLengths[lane]
  const rear = groupPosition({ lane, progress: progress - half })
  const nose = groupPosition({ lane, progress: progress + half })
  return {
    ...groupPosition({ lane, progress }), yaw: Math.atan2(rear.z - nose.z, nose.x - rear.x),
    travel: roadLengths[lane] * progress,
  }
}

/**
 * Brake during unloading, then ease back towards the road entrance. The
 * tracks keep the original stopping distance while the truck withdraws.
 */
export function withdrawal(truck: Run['departedTrucks'][number], tick: number) {
  const age = (tick - truck.tick) / ticksPerSecond
  const t = clamp((age - .8) / 6.2, 0, 1)
  const progress = truck.progress * (1 - t * t * (3 - 2 * t))
  return {
    pose: roadPose(truck.lane, progress), distance: truck.progress * roadLengths[truck.lane],
    strength: clamp((7 - age) / 2.5, 0, 1), speed: 4 * t * (1 - t),
  }
}
