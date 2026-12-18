/** @file Resolves squad movement, two-way combat, temporary suppression and timed air support. */

import { groupPosition, positions } from '../content/field'
import { mission } from '../content/mission'
import { postOrigin, reserveHeight } from '../content/post'
import { credit, interrupt, leaveDebris, scar } from './crew'
import { dismount } from './column'
import type { EncounterSink } from './encounters'
import { balance, blastRadius, damageDelay, radius, rules, ticksPerSecond } from './rules'
import { clearView, groupHeight } from './sight'
import type { BattleEvent, Group, Post, Run } from './run'

type Location = { x: number; z: number }
const distance = (a: Location, b: Location) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
const facing = (a: Location, b: Location) => Math.atan2(a.z - b.z, b.x - a.x)
const sites = new Map<string, typeof positions[number]>(positions.map(p => [p.id, p]))

// Only the recorded portion of a version 5 checkpoint predates cover.
function visible(run: Run, origin: BattleEvent['from'], at: Location, roof?: string) {
  return run.replayingUntil !== undefined || clearView(origin, at, roof)
}

function emit(run: Run, kind: BattleEvent['kind'], from: BattleEvent['from'], to: BattleEvent['to'], cause?: BattleEvent['cause']) {
  const event: BattleEvent = { id: ++run.eventId, tick: run.tick, kind, from, to, cause }
  run.events.push(event)
  return event
}

function deadline(group: Group) {
  return group.captureUntil ?? group.entered + group.travelTicks
}

// Exact binary fractions allow regular, AP and support hits to share the same health bar.
function ordinaryFactor(run: Run, group: Group) {
  if (run.ruleVersion < 10) return 1
  return group.vehicle === 'tank' ? rules.ordinaryTank : group.vehicle === 'car' ? rules.ordinaryCar : 1
}

function fire(run: Run, post: Post, group: Group, kind: 'gun' | 'burst' | 'shell',
  origin: BattleEvent['from'], target: BattleEvent['to']) {
  const normal = ordinaryFactor(run, group)
  const event = emit(run, kind, origin, target)
  if (!post.ap || normal === 1) return normal
  event.ap = true
  return rules.apMultiplier
}

function damage(run: Run, group: Group, points: number, post?: Post) {
  group.health = Math.max(0, group.health - points)
  group.lastHit = run.tick
  if (post && !group.health) credit(run, post)
  if (post?.upgrade === 'range' && post.mastered && group.vehicle && !group.slowUntil && !group.captureUntil) {
    group.slowUntil = run.tick + rules.slowSeconds * ticksPerSecond
  }
}

/** Return how many pressure marks this defense can take before an automatic two-second pause. */
export function endurance(run: Run, post: Pick<Post, 'id' | 'veteran'>) {
  const ground = run.ruleVersion >= 9 && post.id === 'grid4' ? rules.eastEndurance : rules.postEndurance
  return (sites.get(post.id)?.height ? 4 : ground) + Number(post.veteran)
}

/** Check a clicked squad or the most urgent reachable group. Distinguish cover from an unavailable crew. */
export function volleyChoice(run: Run, id?: number): Run['volley'] | 'blocked' {
  if (run.tick < run.volleyReady || run.status !== 'holding' || run.radio === 'pending') return null
  let chosen = null
  let blocked = false
  let soonest = Infinity
  for (const group of run.groups) {
    if (id !== undefined && group.id !== id) continue
    const dueAt = deadline(group)
    if (dueAt <= run.tick + 1 || dueAt >= soonest) continue
    const at = groupPosition(group)
    let post: Post | undefined
    const armored = ordinaryFactor(run, group) < 1
    for (const p of run.posts) {
      const site = sites.get(p.id)!
      if (p.lost || p.upgrade === 'aa' || p.disabledUntil > run.tick || distance(site, at) > radius(p) ** 2) continue
      if (!visible(run, postOrigin(site, p.upgrade), at, p.id)) {
        blocked = true
        continue
      }
      if (!post || p.ap) post = p
      if (!armored || p.ap) break
    }
    if (!post) continue
    soonest = dueAt
    chosen = { group: group.id, post: post.id }
  }
  return chosen ?? (blocked ? 'blocked' : null)
}

/** Find a valid crew and group for a manual order. Unavailable or obstructed orders return null. */
export function volleyTarget(run: Run, id?: number): Run['volley'] {
  const choice = volleyChoice(run, id)
  return choice === 'blocked' ? null : choice
}

/**
 * Aim two mission seconds ahead along the actual road, including an existing slowdown.
 * Save the fixed point, so a later hit, dismount or death cannot retarget the pass.
 */
export function strikeTarget(run: Run, group: Group) {
  const { lane, progress } = group
  if (run.ruleVersion < 12) return { kind: 'raid', lane, progress } as const
  const lead = rules.raidDelay * ticksPerSecond
  const slowEnd = Math.min(run.tick + lead, group.slowUntil ?? run.tick)
  // Movement skips even ticks while slowed, including the last tick of the effect.
  const skipped = Math.max(0, Math.floor(slowEnd / 2) - Math.floor(run.tick / 2))
  const stop = group.vehicle === 'truck' ? rules.truckStop : 1
  const aim = Math.min(stop, progress + (lead - skipped) / group.travelTicks)
  return { kind: 'raid', lane, progress: aim } as const
}

/** Suggest the first sight covering the largest predicted cluster, or index zero on older or empty runs. */
export function suggestedStrike(run: Run) {
  if (run.ruleVersion < 12) return 0
  const points = run.groups.map(group => groupPosition(strikeTarget(run, group)))
  const reach = blastRadius(run) ** 2
  let best = 0
  let most = 0
  for (const [i, point] of points.entries()) {
    let count = 0
    for (const other of points) if (distance(point, other) <= reach) count++
    if (count > most) {
      most = count
      best = i
    }
  }
  return best
}

// Resolve in stable placement order. Faster squads can overtake the front line.
function defend(run: Run, post: Post, points: Location[]) {
  if (post.lost || post.upgrade === 'aa') return
  const heavy = post.upgrade === 'range'
  const rapid = post.upgrade === 'capacity'
  const delay = rules.actionSeconds * ticksPerSecond * (heavy ? 2 : rapid ? .5 : 1)
  const cadence = delay * (post.damaged ? damageDelay(run) : 1) / (run.priorityUntil > run.tick ? 2 : 1)
  const due = post.lastAction + cadence
  if (post.disabledUntil > run.tick || run.tick < due) return
  const site = sites.get(post.id)!
  const origin = postOrigin(site, post.upgrade)
  const reach = radius(post) ** 2
  let chosen = -1
  let prefersArmor = false
  let soonest = Infinity
  for (const [i, group] of run.groups.entries()) {
    const preferred = !!post.ap && ordinaryFactor(run, group) < 1
    if (prefersArmor && !preferred) continue
    const dueAt = deadline(group)
    if (group.health && (preferred !== prefersArmor || dueAt < soonest)
      && distance(site, points[i]) <= reach && visible(run, origin, points[i], post.id)) {
      chosen = i
      prefersArmor = preferred
      soonest = dueAt
    }
  }
  if (chosen < 0) return
  const target = { ...points[chosen], y: groupHeight }
  post.facing = facing(site, target)
  // A boosted rapid post alternates three and two ticks. Carry only the half-tick
  // rounding error, never a backlog from an idle or interrupted post.
  post.lastAction = Math.ceil(due) === run.tick ? due : run.tick
  const factor = fire(run, post, run.groups[chosen], heavy ? 'shell' : rapid ? 'burst' : 'gun', origin, target)
  if (heavy) {
    const amount = balance(run).areaDamage
    run.groups.forEach((g, i) => {
      if (g.health && distance(points[i], target) <= 5.5 ** 2 && visible(run, target, points[i])) {
        damage(run, g, amount * (i === chosen ? factor : ordinaryFactor(run, g)), post)
      }
    })
  } else damage(run, run.groups[chosen], factor, post)
}

// Shots from the attackers build pressure. The temporary interruption is a
// gameplay state on the post, so no scenery or building geometry is destroyed.
function respond(run: Run, group: Group, at: Location) {
  if (group.vehicle === 'truck' || (group.suppressedUntil ?? 0) > run.tick) return
  const age = run.tick - group.entered
  const guard = group.variant === 'guard' || group.vehicle === 'tank'
  if (age < 12 + group.id % 13 || run.tick - group.lastShot < (guard ? 36 : 55)) return
  let nearest: Post | undefined
  let score = (guard ? 21 : 16) ** 2
  for (const post of run.posts) {
    if (post.lost || post.upgrade === 'aa' || post.disabledUntil > run.tick) continue
    const site = sites.get(post.id)!
    const d = distance(at, site)
    if (d < score && visible(run, postOrigin(site, post.upgrade), at, post.id)) {
      score = d
      nearest = post
    }
  }
  if (!nearest && group.progress < .6) return
  const target = nearest ? postOrigin(sites.get(nearest.id)!, nearest.upgrade) : { x: 0, y: .5, z: -6 }
  if (!nearest && !visible(run, target, at)) return
  group.lastShot = run.tick
  group.facing = facing(at, target)
  emit(run, 'return', { ...at, y: 1.35 }, target)
  if (!nearest) return
  // The tower holds pressure steady through the flyout. Existing damage and downtime remain.
  if (run.air && run.tick >= run.air.impactTick && run.air.towerCover?.includes(nearest.id)) return
  nearest.pressure += (guard ? 2 : 1) + Number(!!group.linked)
  if (nearest.pressure >= endurance(run, nearest)) {
    nearest.pressure = 0
    if (nearest.mastered && nearest.upgrade === 'capacity' && !nearest.reliefUsed) {
      nearest.reliefUsed = true
      return
    }
    nearest.disabledUntil = run.tick + rules.rallySeconds * ticksPerSecond
    interrupt(run, nearest)
  }
}

function reserveAction(run: Run, points: Location[]) {
  const reserve = run.reserve
  if (!reserve || run.tick < reserve.arriveTick || run.tick - reserve.lastAction < rules.reserveActionSeconds * ticksPerSecond) return
  const origin = { ...reserve.to, y: reserveHeight }
  let chosen = -1
  for (const [i, group] of run.groups.entries()) {
    if (group.health && distance(reserve.to, points[i]) <= rules.baseRadius ** 2
      && (chosen < 0 || deadline(group) < deadline(run.groups[chosen])) && visible(run, origin, points[i])) chosen = i
  }
  if (chosen < 0) return
  reserve.facing = facing(reserve.to, points[chosen])
  reserve.lastAction = run.tick
  emit(run, 'gun', origin, { ...points[chosen], y: groupHeight })
  damage(run, run.groups[chosen], ordinaryFactor(run, run.groups[chosen]))
}

function move(run: Run, group: Group) {
  if (group.slowUntil && run.tick <= group.slowUntil && run.tick % 2 === 0) group.entered++
  group.progress = Math.min(1, (run.tick - group.entered) / group.travelTicks)
  const point = groupPosition(group)
  if (group.progress < 1) return point
  if (group.vehicle === 'tank') {
    group.captureUntil ??= run.tick + rules.captureSeconds * ticksPerSecond
    if (group.captureUntil > run.tick) return point
  }
  const penalty = mission.station.lossPerBreach * (group.vehicle === 'tank' ? 2 : 1)
  const amount = Math.min(run.station, penalty)
  run.station -= amount
  if (amount) run.moments.push({
    tick: run.tick, kind: group.vehicle === 'tank' ? 'capture' : 'breach',
    lane: group.lane, wave: run.cleared + 1, amount,
  })
  if (run.bonus === 'active') {
    run.bonus = 'missed'
    run.moments.push({ tick: run.tick, kind: 'missed', amount: rules.bonusReward })
  }
  group.health = 0
  run.escaped++
  emit(run, 'breach', { ...point, y: 0 }, { ...point, y: .2 })
  return point
}

function settle(run: Run, group: Group, at: Location, sink?: EncounterSink) {
  if (!group.health && (group.progress < 1 || (group.captureUntil ?? 0) > run.tick)) {
    leaveDebris(run, group)
    if (group.vehicle) {
      run.vehicles++
      scar(run, at)
      emit(run, 'bomb', { ...at, y: 1 }, { ...at, y: 0 }, 'wreck')
    }
    run.repelled++
  }
  if (group.vehicle === 'truck' && (!group.health || group.progress >= rules.truckStop)) {
    dismount(run, group, sink)
  } else if (group.health) respond(run, group, at)
}

/** Resolve one fixed step, reporting dismounts and retaining a bounded history for animation and audio. */
export function fight(run: Run, sink?: EncounterSink) {
  while (run.events.length && run.tick - run.events[0].tick > rules.eventTicks) run.events.shift()
  while (run.departedTrucks.length && run.tick - run.departedTrucks[0].tick >= 7 * ticksPerSecond) run.departedTrucks.shift()
  while (run.fallen.length && run.tick - run.fallen[0].fellAt > rules.fallenTicks) run.fallen.shift()
  const points = run.groups.map(group => move(run, group))
  if (run.volley) {
    // Resolve the reserved burst on the next step so pausing and undo never play effects.
    const { group, post } = run.volley
    const i = run.groups.findIndex(g => g.id === group)
    const crew = run.posts.find(p => p.id === post)!
    const site = sites.get(post)!
    const origin = postOrigin(site, crew.upgrade)
    if (run.groups[i]?.health && visible(run, origin, points[i], post)
      && (run.replayingUntil !== undefined || distance(site, points[i]) <= radius(crew) ** 2)) {
      crew.facing = facing(site, points[i])
      const factor = fire(run, crew, run.groups[i], 'burst', origin, { ...points[i], y: groupHeight })
      damage(run, run.groups[i], 4 * factor, crew)
    } else run.volleyReady = run.tick
    run.volley = null
  }
  if (run.raid && run.raid.impactTick <= run.tick) {
    const { x, z } = run.raid
    scar(run, run.raid)
    const event = emit(run, 'bomb', { x, y: 13, z }, { x, y: 0, z }, 'support')
    const result = { hits: 0, kills: 0, suppressed: 0 }
    const reach = blastRadius(run) ** 2
    run.groups.forEach((group, i) => {
      if (!group.health || distance(points[i], event.to) > reach) return
      result.hits++
      damage(run, group, 14)
      if (!group.health) result.kills++
      else if (run.ruleVersion >= 12 && group.vehicle !== 'truck') {
        group.suppressedUntil = run.tick + rules.suppressionSeconds * ticksPerSecond
        result.suppressed++
      }
    })
    event.strike = result
    run.raid = null
  }
  for (const post of run.posts) defend(run, post, points)
  reserveAction(run, points)
  // Resolve the link before anyone answers, even if the car was defeated on this tick.
  for (const group of run.groups) {
    if (group.linked) group.linked = run.groups.some(g => g.id === group.escort && g.health)
  }
  // forEach snapshots the original length. Dismounted passengers first act on the following tick.
  run.groups.forEach((group, i) => settle(run, group, points[i], sink))
  run.groups = run.groups.filter(group => group.health > 0)
}
