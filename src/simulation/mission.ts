/** @file Validates a mission definition and resolves its station objective independently of rendering. */

import { routes } from '../content/field'

/** Times are seconds from mission start. Costs use RM except for priorityPoints. */
export type Mission = {
  station: { initial: number; failureAt: number; lossPerBreach: number }
  departureSeconds: number
  waves: readonly { startSeconds: number; count: number; pack: number; intervalSeconds: number; health: number }[]
  budget: { rm: number; commandPoints: number }
  costs: {
    occupy: number; build: number; capacity: number; range: number; aa: number; master: number; ap: number
    reserve: number; delivery: number; priorityPoints: number; repair: number; replace: number
  }
  delivery: { bookingClosesSeconds: number; arrivalSeconds: number; spaces: number }
  story: {
    radioSeconds: number; delaySeconds: number; duskSeconds: number
    archiveSeconds: number; choiceSeconds: number; defaultSeconds: number
  }
}

// A wave remains active while its last group travels the length of an approach.
export const travelSeconds = 18

function whole(value: number, field: string, minimum = 0) {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new RangeError(`${field} must be a whole number of at least ${minimum}`)
  }
}

/**
 * Check typed mission data once on load. Throws RangeError for invalid quantities,
 * a failed starting station, overlapping spawn schedules or an impossible timetable.
 */
export function assertMission(mission: Mission): void {
  const { station, departureSeconds, waves, budget, costs, delivery, story } = mission
  whole(station.failureAt, 'station.failureAt')
  whole(station.initial, 'station.initial', station.failureAt + 1)
  whole(station.lossPerBreach, 'station.lossPerBreach', 1)
  whole(departureSeconds, 'departureSeconds', 1)
  for (const [key, value] of Object.entries(budget)) whole(value, 'budget.' + key)
  for (const [key, value] of Object.entries(costs)) whole(value, 'costs.' + key)

  whole(delivery.spaces, 'delivery.spaces', 1)
  whole(delivery.bookingClosesSeconds, 'delivery.bookingClosesSeconds', 1)
  whole(delivery.arrivalSeconds, 'delivery.arrivalSeconds', delivery.bookingClosesSeconds + 1)
  if (delivery.arrivalSeconds >= departureSeconds) throw new RangeError('Delivery must arrive before departure')

  if (!waves.length) throw new RangeError('A mission needs at least one wave')
  let lastArrival = -1
  for (const [index, wave] of waves.entries()) {
    const name = `waves[${index}]`
    whole(wave.startSeconds, name + '.startSeconds', lastArrival + 1)
    whole(wave.count, name + '.count', 1)
    whole(wave.intervalSeconds, name + '.intervalSeconds', 1)
    whole(wave.pack, name + '.pack', 1)
    if (wave.pack > routes.length || wave.count % wave.pack !== 0) throw new RangeError(name + ' requires whole packs on distinct roads')
    whole(wave.health, name + '.health', 1)
    lastArrival = wave.startSeconds + (wave.count / wave.pack - 1) * wave.intervalSeconds + travelSeconds
    if (lastArrival >= departureSeconds) throw new RangeError(name + ' must finish before departure')
  }

  whole(story.radioSeconds, 'story.radioSeconds', delivery.bookingClosesSeconds)
  whole(story.delaySeconds, 'story.delaySeconds', 1)
  whole(story.duskSeconds, 'story.duskSeconds', delivery.arrivalSeconds + story.delaySeconds + 1)
  whole(story.archiveSeconds, 'story.archiveSeconds', story.duskSeconds + 1)
  whole(story.choiceSeconds, 'story.choiceSeconds', story.archiveSeconds + 1)
  whole(story.defaultSeconds, 'story.defaultSeconds', story.choiceSeconds + 1)
  if (story.defaultSeconds >= departureSeconds) throw new RangeError('Carriage cutoff must precede departure')
  if (story.radioSeconds >= delivery.arrivalSeconds || !waves.some(wave =>
    wave.startSeconds < story.radioSeconds && story.radioSeconds < wave.startSeconds + (wave.count / wave.pack - 1) * wave.intervalSeconds)) {
    throw new RangeError('Radio must interrupt a wave before the local delivery')
  }
}

/**
 * Evaluate a snapshot after applying breaches for the current tick. A failed
 * station takes precedence even on the departure tick. Stop at the first ending.
 * Throws RangeError for nonfinite readings or negative elapsed mission seconds.
 */
export function missionStatus(mission: Mission, elapsedSeconds: number, stationCondition: number): 'holding' | 'departed' | 'stationLost' {
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0 || !Number.isFinite(stationCondition)) {
    throw new RangeError('Expected finite mission readings and nonnegative elapsed seconds')
  }
  if (stationCondition <= mission.station.failureAt) return 'stationLost'
  return elapsedSeconds >= mission.departureSeconds ? 'departed' : 'holding'
}
