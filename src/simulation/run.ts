/** @file Deterministic three-wave yard rules, independent of the renderer and wall clock. */

import { groupPosition, positions, routes } from '../content/field'
import { mission } from '../content/mission'
import { sites } from '../content/yard'
import { missionStatus } from './mission'

export const ticksPerSecond = 20
export const rules = {
  travelSeconds: 14, actionSeconds: 2, prioritySeconds: 12, rechargeSeconds: 60,
  deliveryReward: 350, waveReward: 100, earlyReward: 50,
  baseRadius: 18, extendedRadius: 27,
} as const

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

/** All clocks are mission ticks. Spawned and cleared are cumulative counts of groups and waves. */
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
  posts: Post[]
  groups: Group[]
  priorityUntil: number
}

const { costs, budget, station, waves, delivery } = mission
const entries = waves.flatMap((wave, index) =>
  Array.from({ length: wave.count }, (_, i) => ({
    tick: (wave.startSeconds + i * wave.intervalSeconds) * ticksPerSecond,
    health: 5 + 3 * index,
    last: i === wave.count - 1,
  })))
const interval = rules.actionSeconds * ticksPerSecond

/** Return a fresh mission. The seed is normalized to an unsigned 32-bit integer and never advances. */
export function createRun(seed = 1942): Run {
  return {
    tick: 0, seed: seed >>> 0, station: station.initial, ...budget,
    status: 'holding', spawned: 0, cleared: 0, delivery: 'open',
    posts: [], groups: [], priorityUntil: 0,
  }
}

/** Return the post's circular coverage in yard units, including the water tower's height advantage. */
export function radius(post: Pick<Post, 'id' | 'upgrade'>): number {
  return (post.upgrade === 'range' ? rules.extendedRadius : rules.baseRadius) + (post.id === 'tower' ? 10 : 0)
}

/** Apply one order immediately. Return false on rejection without changing the run or its balances. */
export function issue(run: Run, order: Order): boolean {
  if (run.status !== 'holding') return false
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

/** Advance by 50 ms of mission time, settling breaches before departure. Terminal runs stay frozen. */
export function tick(run: Run): void {
  if (run.status !== 'holding') return
  run.tick++
  if (run.tick % (rules.rechargeSeconds * ticksPerSecond) === 0) {
    run.commandPoints = Math.min(budget.commandPoints, run.commandPoints + 1)
  }
  if (run.tick === delivery.bookingClosesSeconds * ticksPerSecond && run.delivery === 'open') {
    run.delivery = 'missed'
  }
  if (run.tick === delivery.arrivalSeconds * ticksPerSecond && run.delivery === 'booked') {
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
  return run.status === 'holding' && start !== undefined && run.tick < start * ticksPerSecond ? start : null
}

/** Trade the remaining preparation time for a bonus, settling every skipped tick. Return false outside a gap. */
export function earlyStart(run: Run): boolean {
  const start = nextWave(run)
  if (start === null) return false
  run.rm += rules.earlyReward
  while (run.tick < start * ticksPerSecond) tick(run)
  return true
}
