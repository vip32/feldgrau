/** @file Converts the timetable's squad slots into mixed arrivals and truck passengers. */

import { formations, passengerCount, slots, stagger, type Vehicle } from '../content/escalation'
import { routes } from '../content/field'
import { mission } from '../content/mission'
import type { EncounterSink } from './encounters'
import { balance, latePressure, rules, ticksPerSecond } from './rules'
import type { Group, Run, Variant } from './run'

const entries = mission.waves.flatMap((wave, w) =>
  Array.from({ length: wave.count }, (_, index) => {
    const pack = Math.floor(index / wave.pack)
    const offset = index % wave.pack
    const rhythm = stagger[w + 1]
    const vehicle: Vehicle | undefined = formations[w + 1]?.[pack]
    return {
      tick: (wave.startSeconds + pack * wave.intervalSeconds) * ticksPerSecond,
      // Only the four packs following the last tank close up, from five seconds to 4.5.
      advance: w === 9 ? Math.max(0, pack - 4) * .5 * ticksPerSecond : 0,
      delay: !vehicle && rhythm?.packs.includes(pack) ? Math.round(rhythm.seconds[offset] * ticksPerSecond) : 0,
      wave: w, pack, index, offset, vehicle, health: wave.health, last: index === wave.count - 1,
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

function arrivalTick(run: Run, entry: Entry) {
  const { seed, packedWaves = 0 } = run
  const { wave, flexible, tick, delay } = entry
  // Shift the whole pack with the seed, preserving its internal spacing.
  const drift = !flexible || seed === 1942 ? 0 : variation(seed, entry) % (ticksPerSecond * 2 + 1) - ticksPerSecond
  const advance = entry.advance && latePressure(run) ? entry.advance : 0
  return tick - advance + drift + (wave < packedWaves ? 0 : delay)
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

function makeGroup(id: number, entered: number, lane: number, variant: Variant, maxHealth: number, seconds: number): Group {
  return {
    id, lane, variant, maxHealth, health: maxHealth, progress: 0,
    lastShot: -100, lastHit: -100, facing: 0, entered, travelTicks: seconds * ticksPerSecond,
  }
}

function formation(run: Run, entry: Entry, tick: number, id: number) {
  const { seed } = run
  const { wave, index, pack, offset, vehicle, health } = entry
  const lane = laneFor(seed, entry)
  if (vehicle && offset === 0) {
    const life = vehicle === 'tank' ? health * 5 + 7 : vehicle === 'car' ? health + 4 : health
    const seconds = vehicle === 'tank' ? 17 : vehicle === 'car' ? 14 : 13
    const arrival = makeGroup(id, tick, lane, 'line', life, seconds)
    arrival.vehicle = vehicle
    return arrival
  }
  const role = index + (variation(seed, entry) >>> 16)
  const guard = (wave > 3 || wave === 3 && pack > 0) && role % 5 === 2
  // From wave six promote a second share of line squads. Keep every runner,
  // vehicle, lane and arrival time, including the preview through the fog.
  const runner = wave >= 1 && role % 4 === 1
  const extra = wave >= 5 && balance(run).reinforced && role % 5 === 3 && !runner
  const variant = guard || extra ? 'guard' : runner ? 'runner' : 'line'
  const life = Math.max(1, health + (variant === 'guard' ? 4 : variant === 'runner' ? -2 : 0))
  const seconds = variant === 'runner' ? 11 : variant === 'guard' ? rules.travelSeconds : 15
  return makeGroup(id, tick, lane, variant, life, seconds)
}

/**
 * Sample the next few seconds of the timetable for presentation only. The
 * detached figures have negative progress and no live ID, marker or orders.
 * No slots, passengers or rewards are consumed while they approach.
 */
export function approaching(run: Run, horizonTicks: number): Group[] {
  const next: Group[] = []
  if (run.status !== 'holding') return next
  for (let i = run.spawned; i < entries.length;) {
    const entry = entries[i]
    const due = arrivalTick(run, entry)
    if (due > run.tick + horizonTicks) break
    if (due > run.tick) {
      const group = formation(run, entry, due, 0)
      group.progress = (run.tick - due) / group.travelTicks
      next.push(group)
    }
    i += entry.vehicle && !entry.offset ? slots[entry.vehicle] : 1
  }
  return next
}

/** Admit groups due this tick, assigning live IDs and reporting their roles at the route entrance. */
export function enter(run: Run, sink?: EncounterSink) {
  let escort: number | undefined
  while (run.spawned < entries.length && arrivalTick(run, entries[run.spawned]) === run.tick) {
    const entry = entries[run.spawned]
    const group = formation(run, entry, run.tick, ++run.totalEnemies)
    if (group.vehicle === 'car') escort = group.id
    else if (entry.vehicle === 'car') {
      group.linked = true
      group.escort = escort
    }
    run.groups.push(group)
    sink?.({ tick: run.tick, role: group.vehicle ?? group.variant })
    run.spawned += group.vehicle ? slots[group.vehicle] : 1
  }
}

/** Report one surviving squad or two at the scheduled stop. Use the dismount tick even for staggered positions. */
export function dismount(run: Run, truck: Group, sink?: EncounterSink) {
  for (let i = 0; i < passengerCount(!!truck.health); i++) {
    const squad = makeGroup(++run.totalEnemies, run.tick, truck.lane, 'line', mission.waves[run.cleared].health, 15)
    const distance = Math.round(Math.max(0, truck.progress - i * .095) * squad.travelTicks)
    squad.entered -= distance
    squad.progress = distance / squad.travelTicks
    squad.lastShot = run.tick
    run.groups.push(squad)
    sink?.({ tick: run.tick, role: squad.variant })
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
