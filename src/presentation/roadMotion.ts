/** @file Samples the service roads, reversing trucks and the lifetime of ruts in the snow. */

import { groupPosition, routes } from '../content/field'
import { approaching } from '../simulation/column'
import { ticksPerSecond, type Group, type Run } from '../simulation/run'
import { clamp } from './view'

export const roadLengths = routes.map(route => route.slice(1).reduce((total, point, i) =>
  total + Math.hypot(point.x - route[i].x, point.z - route[i].z), 0))

const horizon = 5 * ticksPerSecond

/** Sample the five seconds of movement and sound outside the live yard. */
export function forecastColumn(run: Run) {
  return approaching(run, horizon)
}

/** Fade from blowing snow to a clear formation at entry, with small differences between walkers. */
export function emergence(group: Group, variation = .5) {
  const remaining = -group.progress * group.travelTicks
  const t = clamp(1 - remaining / (horizon * (.9 + variation * .1)), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Extend the first road tangent into the snow without extending any playable route. */
export function roadPoint({ lane, progress }: Pick<Group, 'lane' | 'progress'>) {
  if (progress >= 0) return groupPosition({ lane, progress })
  const [a, b] = routes[lane]
  const distance = roadLengths[lane] * progress
  const t = distance / Math.hypot(b.x - a.x, b.z - a.z)
  const x = a.x + t * (b.x - a.x)
  let z = a.z + t * (b.z - a.z)
  // Follow the outside of the west wall and the southern factory frontage.
  if (lane === 0) z += 1.8 * (1 - Math.exp(-distance * distance / 15))
  if (lane === 4 || lane === 5) z = a.z + 2.2 * Math.tanh((z - a.z) / 2.2)
  return { x, z }
}

/** Return the chassis centre in metres, road bearing in radians and distance along a route. */
export function roadPose(lane: number, progress: number) {
  // Sample both axles so long vehicles round the bends instead of snapping.
  const half = 1.56 / roadLengths[lane]
  const rear = roadPoint({ lane, progress: progress - half })
  const nose = roadPoint({ lane, progress: progress + half })
  return {
    ...roadPoint({ lane, progress }), yaw: Math.atan2(rear.z - nose.z, nose.x - rear.x),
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
