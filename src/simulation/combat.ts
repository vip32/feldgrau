/** @file Resolves squad movement, two-way combat, temporary suppression and timed air support. */

import { groupPosition, positions } from '../content/field'
import { mission } from '../content/mission'
import { postOrigin } from '../content/post'
import { radius, rules, ticksPerSecond } from './rules'
import type { BattleEvent, Group, Post, Run } from './run'

type Location = { x: number; z: number }
const distance = (a: Location, b: Location) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
const facing = (a: Location, b: Location) => Math.atan2(a.z - b.z, b.x - a.x)
const sites = new Map<string, typeof positions[number]>(positions.map(p => [p.id, p]))

function emit(run: Run, kind: BattleEvent['kind'], from: BattleEvent['from'], to: BattleEvent['to']) {
  run.events.push({ id: ++run.eventId, tick: run.tick, kind, from, to })
}

function damage(group: Group, points: number, tick: number) {
  group.health = Math.max(0, group.health - points)
  group.lastHit = tick
}

/** Return how many pressure marks this defense can take before an automatic two-second pause. */
export function endurance(post: Post) {
  return sites.get(post.id)?.height ? 4 : 7
}

/** Find a ready crew for a clicked squad, or for the most urgent reachable group if no ID is given. */
export function volleyTarget(run: Run, id?: number): Run['volley'] {
  if (run.tick < run.volleyReady || run.status !== 'holding' || run.radio === 'pending') return null
  let chosen = null
  let soonest = Infinity
  for (const group of run.groups) {
    if (id !== undefined && group.id !== id) continue
    const deadline = group.entered + group.travelTicks
    if (deadline <= run.tick + 1 || deadline >= soonest) continue
    const at = groupPosition(group)
    const post = run.posts.find(p => p.disabledUntil <= run.tick && distance(sites.get(p.id)!, at) <= radius(p) ** 2)
    if (!post) continue
    soonest = deadline
    chosen = { group: group.id, post: post.id }
  }
  return chosen
}

// Resolve in stable placement order. Faster squads can overtake the front line.
function defend(run: Run, post: Post, points: Location[]) {
  const heavy = post.upgrade === 'range'
  const rapid = post.upgrade === 'capacity'
  const delay = rules.actionSeconds * ticksPerSecond * (heavy ? 2 : rapid ? .5 : 1)
  const cadence = run.priorityUntil > run.tick ? delay / 2 : delay
  const due = post.lastAction + cadence
  if (post.disabledUntil > run.tick || run.tick < due) return
  const site = sites.get(post.id)!
  const reach = radius(post) ** 2
  let chosen = -1
  let soonest = Infinity
  for (const [i, group] of run.groups.entries()) {
    const deadline = group.entered + group.travelTicks
    if (group.health && deadline < soonest && distance(site, points[i]) <= reach) {
      chosen = i
      soonest = deadline
    }
  }
  if (chosen < 0) return
  const target = points[chosen]
  post.facing = facing(site, target)
  // A boosted rapid post alternates three and two ticks. Carry only the half-tick
  // rounding error, never a backlog from an idle or interrupted post.
  post.lastAction = Math.ceil(due) === run.tick ? due : run.tick
  emit(run, heavy ? 'shell' : rapid ? 'burst' : 'gun', postOrigin(site, post.upgrade), { ...target, y: 1.15 })
  if (heavy) {
    run.groups.forEach((g, i) => {
      if (g.health && distance(points[i], target) <= 5 ** 2) damage(g, 3, run.tick)
    })
  } else damage(run.groups[chosen], 1, run.tick)
}

// Shots from the attackers build pressure. The temporary interruption is a
// gameplay state on the post, so no scenery or building geometry is destroyed.
function respond(run: Run, group: Group, at: Location) {
  const age = run.tick - group.entered
  const guard = group.variant === 'guard'
  if (age < 12 + group.id % 13 || run.tick - group.lastShot < (guard ? 36 : 55)) return
  let nearest: Post | undefined
  let score = (guard ? 21 : 16) ** 2
  for (const post of run.posts) {
    if (post.disabledUntil > run.tick) continue
    const d = distance(at, sites.get(post.id)!)
    if (d < score) {
      score = d
      nearest = post
    }
  }
  if (!nearest && group.progress < .6) return
  const target = nearest ? postOrigin(sites.get(nearest.id)!, nearest.upgrade) : { x: 0, y: .5, z: -6 }
  group.lastShot = run.tick
  group.facing = facing(at, target)
  emit(run, 'return', { ...at, y: 1.35 }, target)
  if (!nearest) return
  nearest.pressure += guard ? 2 : 1
  if (nearest.pressure >= endurance(nearest)) {
    nearest.pressure = 0
    nearest.disabledUntil = run.tick + rules.rallySeconds * ticksPerSecond
  }
}

/** Resolve one fixed game step, retaining a bounded history for animation and audio. */
export function fight(run: Run) {
  while (run.events.length && run.tick - run.events[0].tick > rules.eventTicks) run.events.shift()
  while (run.fallen.length && run.tick - run.fallen[0].fellAt > rules.fallenTicks) run.fallen.shift()
  const points = run.groups.map(group => {
    group.progress = (run.tick - group.entered) / group.travelTicks
    const point = groupPosition(group)
    if (group.progress >= 1) {
      run.station = Math.max(0, run.station - mission.station.lossPerBreach)
      group.health = 0
      emit(run, 'breach', { ...point, y: 0 }, { ...point, y: .2 })
    }
    return point
  })
  if (run.volley) {
    // Resolve the reserved burst on the next step so pausing and undo never play effects.
    const { group, post } = run.volley
    const i = run.groups.findIndex(g => g.id === group)
    const crew = run.posts.find(p => p.id === post)!
    const site = sites.get(post)!
    crew.facing = facing(site, points[i])
    emit(run, 'burst', postOrigin(site, crew.upgrade), { ...points[i], y: 1.15 })
    damage(run.groups[i], 4, run.tick)
    run.volley = null
  }
  if (run.raid && run.raid.impactTick <= run.tick) {
    const { x, z } = run.raid
    emit(run, 'bomb', { x, y: 13, z }, { x, y: 0, z })
    run.groups.forEach((g, i) => {
      if (g.health && distance(points[i], { x, z }) <= rules.bombRadius ** 2) damage(g, 14, run.tick)
    })
    run.raid = null
  }
  for (const post of run.posts) defend(run, post, points)
  run.groups.forEach((group, i) => {
    if (group.health) respond(run, group, points[i])
    else if (group.progress < 1) {
      run.fallen.push({ ...group, fellAt: run.tick })
      run.repelled++
    }
  })
  run.groups = run.groups.filter(group => group.health > 0)
}
