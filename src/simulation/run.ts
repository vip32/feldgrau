/** @file Deterministic rules for The Last Train, independent of the renderer and wall clock. */

import { groupPosition, positions, routes } from '../content/field'
import { mission } from '../content/mission'
import { sites } from '../content/yard'
import { missionStatus } from './mission'
import { fight, volleyTarget } from './combat'
import { rules, ticksPerSecond } from './rules'

export { rules, ticksPerSecond, radius } from './rules'

export type Reply = 'schedule' | 'hold'
export type Carriage = 'passengers' | 'archive'

export type Order =
  | { kind: 'occupy' | 'build' | 'capacity' | 'range'; id: string }
  | { kind: 'delivery' | 'priority' }
  | { kind: 'volley'; group: number }
  | { kind: 'raid'; lane: number; progress: number }

export type Post = {
  id: string
  upgrade: 'capacity' | 'range' | null
  lastAction: number
  disabledUntil: number
  pressure: number
  facing: number
}

export type Variant = 'line' | 'runner' | 'guard'
export type Group = {
  id: number
  lane: number
  progress: number
  health: number
  maxHealth: number
  variant: Variant
  facing: number
  lastShot: number
  lastHit: number
  entered: number
  travelTicks: number
}

type Point = { x: number; y: number; z: number }
export type BattleEvent = {
  id: number
  tick: number
  kind: 'gun' | 'burst' | 'shell' | 'return' | 'bomb' | 'breach'
  from: Point
  to: Point
}

/**
 * Time and priority expiry use mission ticks. Arrival uses absolute mission seconds.
 * Spawned and cleared are cumulative counts of groups and waves.
 */
export type Run = {
  tick: number
  seed: number
  station: number
  rm: number
  commandPoints: number
  status: ReturnType<typeof missionStatus>
  spawned: number
  cleared: number
  delivery: 'open' | 'booked' | 'missed' | 'arrived'
  arrivalSeconds: number
  radio: 'waiting' | 'pending' | Reply
  carriage: 'open' | Carriage
  defaulted: boolean
  posts: Post[]
  groups: Group[]
  fallen: (Group & { fellAt: number })[]
  events: BattleEvent[]
  eventId: number
  raid: { x: number; z: number; impactTick: number } | null
  volley: { post: string; group: number } | null
  volleyReady: number
  raidReady: number
  strikes: number
  repelled: number
  priorityUntil: number
}

const { costs, budget, station, waves, delivery, story } = mission
const entries = waves.flatMap(wave =>
  Array.from({ length: wave.count }, (_, i) => ({
    tick: (wave.startSeconds + Math.floor(i / wave.pack) * wave.intervalSeconds) * ticksPerSecond,
    index: i,
    health: wave.health,
    last: i === wave.count - 1,
  })))
// A new post is ready on its first tick even with the longest action interval.
const initialAction = -2 * rules.actionSeconds * ticksPerSecond

/** Return a fresh mission. The seed is normalized to an unsigned 32-bit integer and never advances. */
export function createRun(seed = 1942): Run {
  return {
    tick: 0, seed: seed >>> 0, station: station.initial, ...budget,
    status: 'holding', spawned: 0, cleared: 0, delivery: 'open',
    arrivalSeconds: delivery.arrivalSeconds, radio: 'waiting', carriage: 'open', defaulted: false,
    posts: [], groups: [], priorityUntil: 0,
    volley: null, volleyReady: 0,
    fallen: [], events: [], eventId: 0, raid: null, raidReady: 0, strikes: 0, repelled: 0,
  }
}

/**
 * Resolve the mandatory radio pause once. Either train carries any booked freight.
 * Holding also brings the electricians even if no freight was booked.
 */
export function reply(run: Run, choice: Reply): boolean {
  if (run.radio !== 'pending' || (choice !== 'schedule' && choice !== 'hold')) return false
  if (choice === 'hold') {
    if (run.commandPoints < rules.holdPoints) return false
    run.commandPoints -= rules.holdPoints
    run.arrivalSeconds += story.delaySeconds
  }
  run.radio = choice
  return true
}

/** Report whether the electricians have powered the spare workshop at dusk. */
export function workshopOpen(run: Run): boolean {
  return run.radio === 'hold' && run.tick >= story.duskSeconds * ticksPerSecond
}

/** Commit one carriage choice during the two-wave window. The clock resolves silence at its close. */
export function assign(run: Run, cargo: Carriage): boolean {
  if (run.status !== 'holding' || run.carriage !== 'open' || (cargo !== 'passengers' && cargo !== 'archive')
    || run.tick < story.choiceSeconds * ticksPerSecond || run.tick >= story.defaultSeconds * ticksPerSecond) return false
  run.carriage = cargo
  return true
}

/** Apply one order immediately. Return false on rejection without changing the run or its balances. */
export function issue(run: Run, order: Order): boolean {
  if (run.status !== 'holding' || run.radio === 'pending') return false
  switch (order.kind) {
    case 'volley': {
      if (!Number.isInteger(order.group)) return false
      const volley = volleyTarget(run, order.group)
      if (!volley) return false
      run.volley = volley
      run.volleyReady = run.tick + rules.volleyCooldown * ticksPerSecond
      return true
    }
    case 'raid': {
      if (!run.groups.length || run.raid || run.tick < run.raidReady || run.commandPoints < rules.raidPoints
        || !Number.isInteger(order.lane) || !routes[order.lane] || !Number.isFinite(order.progress)
        || order.progress < 0 || order.progress > 1) return false
      run.raid = { ...groupPosition(order), impactTick: run.tick + rules.raidDelay * ticksPerSecond }
      run.raidReady = run.tick + rules.raidCooldown * ticksPerSecond
      run.commandPoints -= rules.raidPoints
      run.strikes++
      return true
    }
    case 'priority':
      if (run.commandPoints < costs.priorityPoints || run.priorityUntil > run.tick) return false
      run.commandPoints -= costs.priorityPoints
      run.priorityUntil = run.tick + rules.prioritySeconds * ticksPerSecond
      return true
    case 'delivery':
      if (run.delivery !== 'open' || run.tick >= delivery.bookingClosesSeconds * ticksPerSecond) return false
      if (run.rm < costs.delivery) return false
      run.delivery = 'booked'
      break
    case 'occupy':
    case 'build': {
      if (order.id === 'workshop' && !workshopOpen(run)) return false
      if (run.rm < costs[order.kind] || !positions.some(site => site.id === order.id)) return false
      if (sites.some(site => site.id === order.id) !== (order.kind === 'occupy')) return false
      if (run.posts.some(post => post.id === order.id)) return false
      run.posts.push({ id: order.id, upgrade: null, lastAction: initialAction, pressure: 0, disabledUntil: 0, facing: 0 })
      break
    }
    case 'capacity':
    case 'range': {
      const post = run.posts.find(post => post.id === order.id)
      if (!post || post.upgrade || run.rm < costs[order.kind]) return false
      post.upgrade = order.kind
      break
    }
    default: return false
  }
  run.rm -= costs[order.kind]
  return true
}

// Rotate the six entry roads by seed and wave. Simultaneous squads never overlap at spawn.
function enter(run: Run) {
  while (entries[run.spawned]?.tick === run.tick) {
    const { index, health } = entries[run.spawned]
    const id = ++run.spawned
    const lane = (index + run.seed + 2 * run.cleared) % routes.length
    const variant: Variant = run.cleared >= 2 && index % 5 === 2 ? 'guard'
      : run.cleared >= 1 && index % 4 === 1 ? 'runner' : 'line'
    const maxHealth = Math.max(1, health + (variant === 'guard' ? 4 : variant === 'runner' ? -2 : 0))
    const seconds = variant === 'runner' ? 11 : variant === 'guard' ? rules.travelSeconds : 15
    run.groups.push({
      id, lane, variant, maxHealth, health: maxHealth, progress: 0,
      lastShot: -100, lastHit: -100, facing: 0, entered: run.tick, travelTicks: seconds * ticksPerSecond,
    })
  }
}

/** Advance by 50 ms of mission time, settling breaches before departure. Pending decisions and terminal runs stay frozen. */
export function tick(run: Run): void {
  if (run.status !== 'holding' || run.radio === 'pending') return
  run.tick++
  if (run.tick === story.radioSeconds * ticksPerSecond) run.radio = 'pending'
  if (run.tick === story.defaultSeconds * ticksPerSecond && run.carriage === 'open') {
    run.carriage = 'passengers'
    run.defaulted = true
  }
  if (run.tick % (rules.rechargeSeconds * ticksPerSecond) === 0) {
    run.commandPoints = Math.min(budget.commandPoints, run.commandPoints + 1)
  }
  if (run.tick === delivery.bookingClosesSeconds * ticksPerSecond && run.delivery === 'open') {
    run.delivery = 'missed'
  }
  if (run.tick === run.arrivalSeconds * ticksPerSecond && run.delivery === 'booked') {
    run.delivery = 'arrived'
    run.rm += rules.deliveryReward
  }
  enter(run)
  const active = run.groups.length > 0
  if (active || run.events.length || run.fallen.length || run.raid) fight(run)
  if (active && !run.groups.length && entries[run.spawned - 1].last && run.station > station.failureAt) {
    run.cleared++
    run.rm += rules.waveReward
    for (const post of run.posts) post.pressure = 0
  }
  run.status = missionStatus(mission, run.tick / ticksPerSecond, run.station)
}

/** Return the next start in absolute mission seconds, or null during a wave or after the last one. */
export function nextWave(run: Run): number | null {
  const start = waves[run.cleared]?.startSeconds
  return run.status === 'holding' && run.radio !== 'pending' && start !== undefined && run.tick < start * ticksPerSecond ? start : null
}

/** Trade the remaining preparation time for a bonus, settling every skipped tick. Return false outside a gap. */
export function earlyStart(run: Run): boolean {
  const start = nextWave(run)
  if (start === null) return false
  run.rm += rules.earlyReward
  while (run.tick < start * ticksPerSecond && run.status === 'holding' && run.radio !== 'pending') tick(run)
  return true
}
