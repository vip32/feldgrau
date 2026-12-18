/** @file Samples station wear, train preparations and the purely visual winter front from mission time. */

import { platformClear } from './departureShot'
import { mission } from '../content/mission'
import { ticksPerSecond, type Run } from '../simulation/run'
import { clamp } from './view'

// Mission seconds remaining. Keep the platform hardware, voice and score on
// the same timetable even if the player changes speed during the last wave.
export const countdown = {
  boarding: 60, firstVent: 45, signal: 30, secondVent: 22,
  whistle: 15, standBack: 9, release: 5,
} as const

function ease(time: number, from: number, to: number) {
  const x = clamp((time - from) / (to - from), 0, 1)
  return x * x * (3 - 2 * x)
}

/**
 * Sample the snowstorm envelope in mission seconds. The two squalls pass before
 * the train departs. A compact peak leaves the active roads clear on small screens.
 */
export function snowFront(seconds: number) {
  return .16 + .22 * ease(seconds, 75, 156) + .21 * ease(seconds, 210, 282)
    + .28 * (ease(seconds, 420, 453) - ease(seconds, 466, 504))
    + .41 * ease(seconds, 530, 573) - .92 * ease(seconds, 580, 616)
}

/**
 * Reconstruct the scene after any checkpoint or time jump. Storm, snow cover,
 * emergency lighting, signal, door and boiler pressure are normalized values.
 * Ambient seconds stop with the weather switch. Reduced motion also removes
 * flicker and the distant horizon glow and snaps doors to their end positions.
 */
export function stationCues(run: Run, ambient: number, reduced: boolean) {
  const now = run.tick / ticksPerSecond
  const toGo = mission.departureSeconds - now
  const lost = run.station <= 0
  const wear = 4 - Math.ceil(clamp(run.station / mission.station.initial, 0, 1) * 4)
  const open = now >= mission.story.choiceSeconds
  const light = reduced ? .7 : .68 + .24 * Math.sin(ambient * 2.92) + .08 * Math.cos(ambient * 7.3)
  const sky = reduced ? 0 : Math.pow(Math.max(0, Math.cos(ambient * .31)), 58)
  const wind = snowFront(now)
  const closeAt = mission.departureSeconds - countdown.signal
  const pulse = (remaining: number) => {
    const age = remaining - toGo
    return ease(age, 0, .8) - ease(age, 1.7, 5)
  }
  const pressure = reduced ? 0 : .46 * pulse(countdown.firstVent) + .64 * pulse(countdown.secondVent)
    + .82 * pulse(countdown.whistle) + ease(countdown.release - toGo, 0, 4)
  return {
    wear,
    light,
    storm: wind,
    cover: ease(now, 86, 579),
    night: ease(now, mission.story.duskSeconds, 568),
    flash: sky * ease(now, 235, 395) * (1 - ease(now, 576, 603)),
    signal: lost ? 0 : reduced ? Number(now >= closeAt) : ease(now, closeAt, closeAt + 1),
    door: !open ? 0 : reduced ? Number(now < closeAt) :
      ease(now, mission.story.choiceSeconds, mission.story.choiceSeconds + 3) - ease(now, closeAt, closeAt + 3),
    pressure: lost ? 0 : Math.max(pressure, !reduced && platformClear(run) ? .56 : 0) * (1 - wear * .08),
    abandoned: wear >= 1,
    emergency: wear >= 3 && !lost,
    staff: !lost && toGo > 37,
  }
}

/**
 * Pack shader walker locations (x, z), facing in radians and signed stride.
 * The first two inspect the platform while the others board during the final
 * minute. Hidden actors use a negative Z, safely outside the platform.
 */
export function platformActivity(run: Run, reduced: boolean) {
  const t = run.tick / ticksPerSecond
  const closing = mission.departureSeconds - t
  const people: number[] = []
  const hidden = () => people.push(0, -1, 0, 0)
  const walking = (x: number, z: number, heading: number, phase: number) =>
    people.push(x, z, heading, reduced ? 0 : Math.sin(phase))
  // Keep the inspection walks inside the deck edge, clear of the waiting
  // passengers. Staff clear the deck for emergency lanterns or boarding.
  for (const [centre, reach, phase, leave] of [[-1.6, 3.8, 0, 37], [11, 2.1, 1.8, 60]]) {
    if (closing <= leave || run.station <= mission.station.initial / 4) { hidden(); continue }
    const cycle = reduced ? phase : t * .36 + phase
    const direction = Math.tanh(6 * Math.cos(cycle))
    walking(centre + reach * Math.sin(cycle), 2.54, direction * Math.PI / 2,
      reach * Math.sin(cycle) * 5.4)
  }
  // Two passengers with luggage or a porter with a document case. The loading
  // walk occurs only after the default choice, so even late orders have time.
  for (let i = 0; i < 3; i++) {
    const passenger = i < 2
    const age = t - mission.story.defaultSeconds - (i === 1 ? 7 : 1)
    if (run.station <= 0 || age < 0 || age >= 13 || run.carriage !== (passenger ? 'passengers' : 'archive')) {
      hidden(); continue
    }
    const progress = reduced ? .42 + .17 * i : age / 13
    const x = 10.1 + 11.6 * Math.min(progress * 1.12, 1)
    const board = ease(progress, .87, 1)
    walking(x, 3.02 - 1.47 * board, Math.PI / 2 * (1 - board), (x + board) * 5.4)
  }
  return people
}
