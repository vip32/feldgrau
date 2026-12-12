/** @file Converts the timetable's squad slots into mixed arrivals and truck passengers. */

import { formations, slots, type Vehicle } from '../content/escalation'
import { routes } from '../content/field'
import { mission } from '../content/mission'
import { rules, ticksPerSecond } from './rules'
import type { Group, Run, Variant } from './run'

const entries = mission.waves.flatMap((wave, w) =>
  Array.from({ length: wave.count }, (_, index) => {
    const pack = Math.floor(index / wave.pack)
    const vehicle: Vehicle | undefined = formations[w + 1]?.[pack]
    return {
      tick: (wave.startSeconds + pack * wave.intervalSeconds) * ticksPerSecond,
      pack, index, offset: index % wave.pack, vehicle, health: wave.health, last: index === wave.count - 1,
    }
  }))

function makeGroup(run: Run, lane: number, variant: Variant, maxHealth: number, seconds: number): Group {
  return {
    id: ++run.totalEnemies, lane, variant, maxHealth, health: maxHealth, progress: 0,
    lastShot: -100, lastHit: -100, facing: 0, entered: run.tick, travelTicks: seconds * ticksPerSecond,
  }
}

/** Admit one pack at its scheduled tick. Vehicles use only the two wide service roads. */
export function enter(run: Run) {
  let escort: number | undefined
  while (entries[run.spawned]?.tick === run.tick) {
    const { index, pack, offset, vehicle, health } = entries[run.spawned]
    const road = (run.seed + run.cleared + pack) % 2
    if (vehicle && offset === 0) {
      const life = vehicle === 'tank' ? health * 5 + 4 : vehicle === 'car' ? health + 4 : health
      const seconds = vehicle === 'tank' ? 17 : vehicle === 'car' ? 14 : 13
      const arrival = makeGroup(run, road, 'line', life, seconds)
      arrival.vehicle = vehicle
      if (vehicle === 'car') escort = arrival.id
      run.groups.push(arrival)
      run.spawned += slots[vehicle]
      continue
    }
    // Give the first car time to show its escort before either reaches the centre of the yard.
    const spacing = run.cleared === 4 && vehicle === 'car' ? 2 : 1
    const lane = vehicle ? (road + spacing + offset - slots[vehicle]) % routes.length
      : (index + run.seed + 2 * run.cleared) % routes.length
    const variant: Variant = run.cleared >= 3 && (run.cleared > 3 || pack > 0) && index % 5 === 2 ? 'guard'
      : run.cleared >= 1 && index % 4 === 1 ? 'runner' : 'line'
    const life = Math.max(1, health + (variant === 'guard' ? 4 : variant === 'runner' ? -2 : 0))
    const seconds = variant === 'runner' ? 11 : variant === 'guard' ? rules.travelSeconds : 15
    const squad = makeGroup(run, lane, variant, life, seconds)
    if (vehicle === 'car') {
      squad.linked = true
      squad.escort = escort
    }
    run.groups.push(squad)
    run.spawned++
  }
}

/** Replace a stopped truck with one surviving squad or two staggered squads at the scheduled stop. */
export function dismount(run: Run, truck: Group) {
  for (let i = 0; i < (truck.health ? 2 : 1); i++) {
    const squad = makeGroup(run, truck.lane, 'line', mission.waves[run.cleared].health, 15)
    const distance = Math.round(Math.max(0, truck.progress - i * .095) * squad.travelTicks)
    squad.entered -= distance
    squad.progress = distance / squad.travelTicks
    squad.lastShot = run.tick
    run.groups.push(squad)
  }
  if (truck.health) {
    run.withdrawn++
    run.departedTrucks.push({ lane: truck.lane, progress: truck.progress, tick: run.tick })
  }
  truck.health = 0
}

/** Report whether the current wave has exhausted its timetable, including replaced slots. */
export function lastPack(run: Run) {
  return entries[run.spawned - 1]?.last ?? false
}
