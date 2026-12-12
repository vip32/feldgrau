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
      wave: w, pack, index, offset: index % wave.pack, vehicle, health: wave.health, last: index === wave.count - 1,
      flexible: w > 0 && !vehicle && pack > 0 && pack < wave.count / wave.pack - 1,
    }
  }))

type Entry = typeof entries[number]

// The original seed keeps authored introductions. Each other pack gets its
// own stable integer, independent of render cadence, kills and player input.
function variation(seed: number, entry: Entry) {
  if (seed === 1942 || !entry.wave) return 0
  let value = seed ^ ((entry.wave + 1) << 24) ^ ((entry.pack + 1) << 16)
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d)
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b)
  return (value ^ (value >>> 16)) >>> 0
}

function arrivalTick(seed: number, entry: Entry) {
  // Leave the first, last and vehicle packs on their public timetable.
  if (!entry.flexible || seed === 1942) return entry.tick
  return entry.tick + variation(seed, entry) % (ticksPerSecond * 2 + 1) - ticksPerSecond
}

function laneFor(seed: number, entry: Entry) {
  const { wave, index, pack, vehicle, offset } = entry
  const shift = variation(seed, entry) >>> 8
  if (!vehicle) return (index + seed + 2 * wave + shift) % routes.length
  // The final truck always approaches from the other side of the finale.
  const road = (seed + wave + pack) % 2
  if (!offset) return road
  const spacing = wave === 4 && vehicle === 'car' ? 2 : 1
  return (road + spacing + offset - slots[vehicle]) % routes.length
}

/** Return the first pack's actual route indices during setup and wave gaps, or an empty list in action. */
export function incomingLanes(run: Run): number[] {
  const first = entries[run.spawned]
  if (!first || first.wave !== run.cleared || first.pack || run.status !== 'holding' || run.radio === 'pending' || run.tick >= first.tick) return []
  const lanes: number[] = []
  for (let i = run.spawned; entries[i]?.tick === first.tick;) {
    const entry = entries[i]
    lanes.push(laneFor(run.seed, entry))
    i += entry.vehicle && !entry.offset ? slots[entry.vehicle] : 1
  }
  return lanes
}

function makeGroup(run: Run, lane: number, variant: Variant, maxHealth: number, seconds: number): Group {
  return {
    id: ++run.totalEnemies, lane, variant, maxHealth, health: maxHealth, progress: 0,
    lastShot: -100, lastHit: -100, facing: 0, entered: run.tick, travelTicks: seconds * ticksPerSecond,
  }
}

/** Admit one pack at its scheduled tick. Vehicles use only the two wide service roads. */
export function enter(run: Run) {
  let escort: number | undefined
  while (run.spawned < entries.length && arrivalTick(run.seed, entries[run.spawned]) === run.tick) {
    const entry = entries[run.spawned]
    const { index, pack, offset, vehicle, health } = entry
    const lane = laneFor(run.seed, entry)
    if (vehicle && offset === 0) {
      const life = vehicle === 'tank' ? health * 5 + 7 : vehicle === 'car' ? health + 4 : health
      const seconds = vehicle === 'tank' ? 17 : vehicle === 'car' ? 14 : 13
      const arrival = makeGroup(run, lane, 'line', life, seconds)
      arrival.vehicle = vehicle
      if (vehicle === 'car') escort = arrival.id
      run.groups.push(arrival)
      run.spawned += slots[vehicle]
      continue
    }
    const role = index + (variation(run.seed, entry) >>> 16)
    const variant: Variant = run.cleared >= 3 && (run.cleared > 3 || pack > 0) && role % 5 === 2 ? 'guard'
      : run.cleared >= 1 && role % 4 === 1 ? 'runner' : 'line'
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
