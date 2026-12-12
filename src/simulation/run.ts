/** @file Deterministic rules for The Last Train, independent of the renderer and wall clock. */

import { groupPosition, positions, routes } from '../content/field'
import { mission } from '../content/mission'
import { sites } from '../content/yard'
import { missionStatus, travelSeconds } from './mission'

export const ticksPerSecond = 20
export const rules = {
  travelSeconds, actionSeconds: 2, prioritySeconds: 12, rechargeSeconds: 60,
  deliveryReward: 350, waveReward: 100, earlyReward: 50,
  baseRadius: 18, extendedRadius: 27, holdPoints: 1,
} as const

export type Reply = 'schedule' | 'hold'
export type Carriage = 'passengers' | 'archive'

export type Order =
  | { kind: 'occupy' | 'build' | 'capacity' | 'range'; id: string }
  | { kind: 'delivery' | 'priority' }

export type Post = {
  id: string
  upgrade: 'capacity' | 'range' | null
  lastAction: number
}

export type Group = {
  id: number
  lane: number
  progress: number
  health: number
  maxHealth: number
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
  priorityUntil: number
}

const { costs, budget, station, waves, delivery, story } = mission
const entries = waves.flatMap(wave =>
  Array.from({ length: wave.count }, (_, i) => ({
    tick: (wave.startSeconds + i * wave.intervalSeconds) * ticksPerSecond,
    health: wave.health,
    last: i === wave.count - 1,
  })))
const interval = rules.actionSeconds * ticksPerSecond

/** Return a fresh mission. The seed is normalized to an unsigned 32-bit integer and never advances. */
export function createRun(seed = 1942): Run {
  return {
    tick: 0, seed: seed >>> 0, station: station.initial, ...budget,
    status: 'holding', spawned: 0, cleared: 0, delivery: 'open',
    arrivalSeconds: delivery.arrivalSeconds, radio: 'waiting', carriage: 'open', defaulted: false,
    posts: [], groups: [], priorityUntil: 0,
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

// Extend the rear sites across both approaches. A prepared shed can hold on
// its own with well-timed priority orders even if the spare workshop stays closed.
const reachBonus = new Map([['store', 12], ['depot', 8], ['tower', 10]])

/** Return effective coverage in yard units, including the site's reach bonus. */
export function radius(post: Pick<Post, 'id' | 'upgrade'>): number {
  return (post.upgrade === 'range' ? rules.extendedRadius : rules.baseRadius) + (reachBonus.get(post.id) ?? 0)
}

/** Apply one order immediately. Return false on rejection without changing the run or its balances. */
export function issue(run: Run, order: Order): boolean {
  if (run.status !== 'holding' || run.radio === 'pending') return false
  switch (order.kind) {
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
      run.posts.push({ id: order.id, upgrade: null, lastAction: -interval })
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

// Hash each entry independently. A checkpoint needs no mutable random stream.
function lane(seed: number, id: number) {
  const first = Math.imul(seed + id, 0x9e3779b1)
  const mixed = Math.imul(first ^ (first >>> 16), 0x85ebca6b)
  return ((mixed ^ (mixed >>> 16)) >>> 0) % routes.length
}

function advanceGroups(run: Run) {
  const entry = entries[run.spawned]
  if (entry?.tick === run.tick) {
    const id = ++run.spawned
    run.groups.push({ id, lane: lane(run.seed, id), progress: 0, health: entry.health, maxHealth: entry.health })
  }
  for (const group of run.groups) {
    const age = run.tick - entries[group.id - 1].tick
    group.progress = age / (rules.travelSeconds * ticksPerSecond)
    if (group.progress >= 1) {
      run.station = Math.max(0, run.station - station.lossPerBreach)
      group.health = 0
    }
  }
  // The oldest group is closest to the station. Break ties in post placement order.
  for (const post of run.posts) {
    const cooldown = interval / (post.upgrade === 'capacity' ? 2 : 1) / (run.tick <= run.priorityUntil ? 2 : 1)
    if (run.tick - post.lastAction < cooldown) continue
    const site = positions.find(position => position.id === post.id)!
    for (const group of run.groups) {
      if (!group.health) continue
      const { x, z } = groupPosition(group)
      if ((site.x - x) ** 2 + (site.z - z) ** 2 > radius(post) ** 2) continue
      group.health--
      post.lastAction = run.tick
      break
    }
  }
  run.groups = run.groups.filter(group => group.health > 0)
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
  if (run.groups.length || entries[run.spawned]?.tick === run.tick) {
    advanceGroups(run)
    if (!run.groups.length && entries[run.spawned - 1].last && run.station > station.failureAt) {
      run.cleared++
      run.rm += rules.waveReward
    }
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
