/** @file Check station AP purchase visibility, budget gates and the guide before the first armored wave. */

import { expect, test } from 'vitest'
import { de } from '../../src/content/de'
import { mission } from '../../src/content/mission'
import { createRun, issue, ticksPerSecond, type Run } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { money } from '../../src/ui/mission'
import { earlySheet, orderSheet } from '../../src/ui/orders'
import { guide } from '../../src/ui/story'

function upgrade(run: Run) {
  return orderSheet(run, 'tower', 'upgrade', false)
}

test.each(['capacity', 'range'] as const)('AP remains independent of the %s final upgrade and repair', role => {
  const run = createRun()
  expect(issue(run, { kind: 'occupy', id: 'tower' })).toBe(true)
  expect(issue(run, { kind: role, id: 'tower' })).toBe(true)
  expect(upgrade(run)).toMatch(/data-issue="ap"\s*>/)
  expect(upgrade(run)).toContain(de.apEffect)
  expect(upgrade(run)).toContain(money(run.rm - mission.costs.ap))
  expect(upgrade(run)).toContain(de.atDusk)

  run.tick = mission.story.duskSeconds * ticksPerSecond
  expect(issue(run, { kind: 'master', id: 'tower' })).toBe(true)
  run.posts[0].damaged = true
  run.rm = mission.costs.ap - 1
  expect(upgrade(run)).toContain('data-issue="ap" disabled')
  run.rm++
  expect(upgrade(run)).toMatch(/data-issue="ap"\s*>/)
  expect(upgrade(run)).toMatch(/data-issue="repair"\s*>/)
  run.posts[0].lost = true
  expect(upgrade(run)).not.toContain('data-issue="ap"')
  expect(upgrade(run)).toContain('data-issue="replace"')
})

test('the role picker explains how to unlock AP without offering it to an empty site, base crew or AA', () => {
  const run = createRun()
  expect(upgrade(run)).not.toContain('data-issue="ap"')
  expect(issue(run, { kind: 'occupy', id: 'tower' })).toBe(true)
  expect(upgrade(run)).not.toContain('data-issue="ap"')
  expect(upgrade(run)).toContain(de.apRequires)
  expect(issue(run, { kind: 'aa', id: 'tower' })).toBe(true)
  expect(upgrade(run)).not.toContain(de.ap)
  expect(upgrade(run)).not.toContain('data-issue="ap"')
})

test('wave five points to an eligible post until one has AP, leaving earlier rules alone', () => {
  const run = createRun()
  expect(issue(run, { kind: 'occupy', id: 'tower' })).toBe(true)
  expect(issue(run, { kind: 'range', id: 'tower' })).toBe(true)
  run.tick = 265 * ticksPerSecond
  run.cleared = 4
  expect(guide(run)).toContain('data-instruct="ap"')
  expect(guide(run)).toContain(money(mission.costs.ap))
  expect(earlySheet(run)).toContain(de.apHint)
  const legacy = { ...run, ruleVersion: 9 } as const
  expect(guide(legacy)).not.toContain('data-instruct="ap"')
  expect(earlySheet(legacy)).not.toContain(de.apHint)
  expect(upgrade(legacy)).not.toContain(de.ap)
  expect(issue(run, { kind: 'ap', id: 'tower' })).toBe(true)
  expect(guide(run)).not.toContain('data-instruct="ap"')
  expect(earlySheet(run)).not.toContain(de.apHint)
  expect(upgrade(run)).toContain(de.apEquipped)
  expect(upgrade(run)).toMatch(/data-issue="ap" disabled/)
})

test('the reminder leaves the reserve prompt in place and expires when the first armored wave starts', () => {
  const run = createRun()
  expect(issue(run, { kind: 'occupy', id: 'tower' })).toBe(true)
  expect(issue(run, { kind: 'capacity', id: 'tower' })).toBe(true)
  run.cleared = 3
  run.tick = 230 * ticksPerSecond
  expect(guide(run)).toContain(de.reserve)
  run.tick = 250 * ticksPerSecond
  expect(guide(run)).toContain(de.apHint)
  run.cleared = 4
  run.tick = 270 * ticksPerSecond
  expect(guide(run)).not.toContain(de.apHint)
})

test('a queued AP purchase is labeled pending only for its own post', () => {
  const game = new Session(null, 'recruit')
  for (const id of ['tower', 'depot']) {
    expect(game.order({ kind: 'occupy', id })).toBe(true)
    expect(game.order({ kind: 'capacity', id })).toBe(true)
  }
  expect(game.order({ kind: 'ap', id: 'tower' })).toBe(true)
  game.toggle()
  game.toggle()
  expect(game.order({ kind: 'ap', id: 'depot' })).toBe(true)
  expect(orderSheet(game.preview, 'depot', 'upgrade', true, game.queue)).toContain(de.pending)
  expect(orderSheet(game.preview, 'tower', 'upgrade', true, game.queue)).toContain(de.apEquipped)
})
