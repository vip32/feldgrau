/** @file Deterministic rules for The Last Train, independent of the renderer and wall clock. */

import type { Vehicle } from '../content/escalation'
import { groupPosition, positions, routes } from '../content/field'
import { mission } from '../content/mission'
import { sites } from '../content/yard'
import { missionStatus } from './mission'
import { enter, lastPack } from './column'
import { airStep, cover, dispatch, experience, restoreCrew } from './crew'
import { fight, volleyTarget } from './combat'
import type { EncounterSink } from './encounters'
import { balance, costsFor, prioritySeconds, rules, startingFunds, stationVersion, type stationVersions, ticksPerSecond } from './rules'

export { balance, rules, startingFunds, ticksPerSecond, radius } from './rules'

export type Difficulty = keyof typeof startingFunds
export type Reply = 'schedule' | 'hold'
export type Carriage = 'passengers' | 'archive'

export type Order =
  | { kind: 'occupy' | 'build' | 'capacity' | 'range' | 'aa' | 'master' | 'ap' | 'reserve' | 'repair' | 'replace'; id: string }
  | { kind: 'delivery' | 'priority' | 'blackout' }
  | { kind: 'volley'; group: number }
  | { kind: 'raid'; lane: number; progress: number }

export type Post = {
  id: string
  upgrade: 'capacity' | 'range' | 'aa' | null
  /** Additional equipment stays with the position across repairs and crew replacements. */
  ap?: boolean
  mastered: boolean
  veteran: boolean
  reliefUsed: boolean
  damaged: boolean
  lost: boolean
  repairedAt: number
  interruptions: number
  credited: number
  experience: number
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
  vehicle?: Vehicle
  captureUntil?: number
  linked?: boolean
  escort?: number
  slowUntil?: number
  suppressedUntil?: number
  variant: Variant
  facing: number
  lastShot: number
  lastHit: number
  entered: number
  travelTicks: number
}

type Location = { x: number; z: number }
type Point = { x: number; y: number; z: number }
export type Moment = {
  tick: number
  id?: string
  amount: number
} & (
  | { kind: 'breach' | 'capture'; lane: number; wave: number }
  | { kind: 'damage' | 'loss' | 'repair' | 'replacement' | 'bonus' | 'missed' }
)

export type BattleEvent = {
  id: number
  tick: number
  /** True only when the selected target caused this attack to switch to AP. */
  ap?: true
  strike?: { hits: number; kills: number; suppressed: number }
  cause?: 'support' | 'raid' | 'wreck'
  kind: 'gun' | 'burst' | 'shell' | 'return' | 'bomb' | 'breach'
  from: Point
  to: Point
}

/**
 * Time and priority expiry use mission ticks. Arrival uses absolute mission seconds.
 * Spawned and cleared are cumulative counts of timetable slots and waves.
 */
export type Run = {
  tick: number
  /** Present only during version 5 replay. Cleared on reaching the original checkpoint. */
  replayingUntil?: number
  /** Number of waves to replay on a pre-stagger checkpoint’s original timetable. */
  packedWaves?: number
  /** Versions 5 and 6 migrate to 7, keeping their recorded cover and timetable boundaries. */
  ruleVersion: typeof stationVersions[number]
  seed: number
  difficulty: Difficulty
  bonusWave: number
  bonus: 'upcoming' | 'active' | 'earned' | 'missed'
  spent: number
  repairs: number
  losses: number
  moments: Moment[]
  station: number
  rm: number
  commandPoints: number
  status: ReturnType<typeof missionStatus>
  spawned: number
  training: boolean
  instructor: string | null
  intercepted: number
  disrupted: number
  vehicles: number
  blackouts: number
  totalEnemies: number
  escaped: number
  withdrawn: number
  air: { impactTick: number; targets: string[]; covered: string[]; towerCover?: string[]; blackout: boolean } | null
  reserve: {
    site: string; arriveTick: number; from: Location; to: Location; startTick: number
    lastAction: number; facing: number
  } | null
  departedTrucks: { lane: number; progress: number; tick: number }[]
  wrecks: (Group & { fellAt: number })[]
  scrap: Location[]
  kits: { wave: number; tick: number; lane: number; progress: number }[]
  scars: (Location & { tick: number; site?: string })[]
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

const { budget, station, waves, delivery, story } = mission
// A new post is ready on its first tick even with the longest action interval.
const initialAction = -2 * rules.actionSeconds * ticksPerSecond

/** Return a fresh mission. The seed is normalized to an unsigned 32-bit integer and never advances. */
export function createRun(seed = 1942, training = false, instructor: string | null = null, difficulty: Difficulty = 'soldier'): Run {
  seed >>>= 0
  return {
    tick: 0, ruleVersion: stationVersion, seed, difficulty, station: station.initial, rm: startingFunds[difficulty], commandPoints: budget.commandPoints,
    bonusWave: 4 + (seed + 1) % 5, bonus: 'upcoming', spent: 0, repairs: 0, losses: 0, moments: [],
    status: 'holding', spawned: 0, cleared: 0, delivery: 'open',
    arrivalSeconds: delivery.arrivalSeconds, radio: 'waiting', carriage: 'open', defaulted: false,
    training, instructor, intercepted: 0, disrupted: 0, vehicles: 0, blackouts: 0, totalEnemies: 0, escaped: 0, withdrawn: 0,
    air: null, reserve: null, departedTrucks: [], wrecks: [], scrap: [], kits: [], scars: [],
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
  const costs = costsFor(run)
  switch (order.kind) {
    case 'reserve': return dispatch(run, order.id)
    case 'repair':
    case 'replace':
      if (!restoreCrew(run, order.id, order.kind)) return false
      break
    case 'blackout': {
      const air = run.air
      if (!air || air.blackout || run.tick >= air.impactTick || air.covered.length >= air.targets.length
        || run.commandPoints < rules.blackoutPoints) return false
      air.blackout = true
      run.commandPoints -= rules.blackoutPoints
      run.blackouts++
      return true
    }
    case 'ap': {
      const post = run.posts.find(p => p.id === order.id)
      if (run.ruleVersion < 10 || !post?.upgrade || post.upgrade === 'aa' || post.lost || post.ap || run.rm < costs.ap) return false
      post.ap = true
      break
    }
    case 'master': {
      const post = run.posts.find(p => p.id === order.id)
      if (!post?.upgrade || post.lost || post.mastered || run.tick < story.duskSeconds * ticksPerSecond || run.rm < costs.master) return false
      post.mastered = true
      cover(run)
      break
    }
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
      run.priorityUntil = run.tick + prioritySeconds(run) * ticksPerSecond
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
      run.posts.push({
        id: order.id, upgrade: null, lastAction: initialAction, pressure: 0, disabledUntil: 0, facing: 0,
        damaged: false, lost: false, repairedAt: -1, interruptions: 0, credited: 0,
        mastered: false, reliefUsed: false, ...experience(run, order.id),
      })
      break
    }
    case 'aa':
    case 'capacity':
    case 'range': {
      const post = run.posts.find(post => post.id === order.id)
      if (!post || post.lost || post.upgrade || run.rm < costs[order.kind]) return false
      if (order.kind === 'aa') {
        if (post.id !== 'tower' && !post.id.startsWith('grid')) return false
        if (post.damaged || run.volley?.post === post.id) return false
        Object.assign(post, experience(run, post.id, true))
        post.pressure = 0
        post.disabledUntil = 0
      }
      post.upgrade = order.kind
      cover(run)
      break
    }
    default: return false
  }
  run.rm -= costs[order.kind]
  run.spent += costs[order.kind]
  return true
}

/** Advance 50 ms, reporting encounters and settling breaches before departure. Pending decisions and terminal runs stay frozen. */
export function tick(run: Run, sink?: EncounterSink): void {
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
  airStep(run)
  if (run.air?.targets.length && run.tick === run.air.impactTick - rules.passLeadSeconds * ticksPerSecond) {
    sink?.({ tick: run.tick, role: 'flight' })
  }
  if (run.tick === waves[run.bonusWave - 1].startSeconds * ticksPerSecond) run.bonus = 'active'
  enter(run, sink)
  const active = run.groups.length > 0
  if (active || run.events.length || run.fallen.length || run.departedTrucks.length || run.raid) fight(run, sink)
  if (active && !run.groups.length && lastPack(run) && run.station > station.failureAt) {
    run.cleared++
    run.rm += rules.waveReward
    if (run.bonus === 'active') {
      run.bonus = 'earned'
      run.rm += rules.bonusReward
      run.moments.push({ tick: run.tick, kind: 'bonus', amount: rules.bonusReward })
    }
    for (const post of run.posts) {
      post.pressure = 0
      post.interruptions = 0
      post.reliefUsed = false
    }
  }
  run.status = missionStatus(mission, run.tick / ticksPerSecond, run.station)
}

/** Return the next start in absolute mission seconds, or null during a wave or after the last one. */
export function nextWave(run: Run): number | null {
  const start = waves[run.cleared]?.startSeconds
  return run.status === 'holding' && run.radio !== 'pending' && start !== undefined && run.tick < start * ticksPerSecond ? start : null
}

/** Trade preparation time for a bonus, reporting encounters on every skipped tick. Return false outside a gap. */
export function earlyStart(run: Run, sink?: EncounterSink): boolean {
  const start = nextWave(run)
  if (start === null) return false
  run.rm += balance(run).earlyReward
  while (run.tick < start * ticksPerSecond && run.status === 'holding' && run.radio !== 'pending') tick(run, sink)
  return true
}
