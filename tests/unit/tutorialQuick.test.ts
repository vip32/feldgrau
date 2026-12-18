/** @file Check recognition, staged upgrades and the held burst in a fresh quick-start lesson. */

import { expect, test } from 'vitest'
import { choose, type Drill, type Step } from '../../src/content/tutorialPractice'
import { objective, upgrades, wave } from '../../src/content/tutorialQuick'
import { placementBoard } from '../../src/ui/tutorialPlacement'
import { upgradesBoard } from '../../src/ui/tutorialQuick'

function follow(drill: Drill, ...actions: string[]): Step {
  const end = actions.reduce((step, action) => choose(drill, step, action), 'start')
  return drill.steps[end]
}

test('recognition requires both the defended marker and the threatened approach', () => {
  expect(follow(objective, 'upper')).toBe(objective.steps.start)
  expect(follow(objective, 'squad').result).toBe('retry')
  expect(follow(objective, 'objective', 'lower').result).toBe('retry')
  expect(follow(objective, 'objective', 'upper').result).toBe('success')
})

test('AP stays locked until a role is bought and the same post selected again', () => {
  const select = ['upgrade', 'post']
  const rapid = [...select, 'rapid']
  expect(follow(upgrades, ...select, 'ap')).toBe(follow(upgrades, ...select))
  expect(follow(upgrades, ...rapid)).toMatchObject({ rm: 100, post: 2 })
  for (const extra of [['rapid'], ['ap'], ['post', 'ap'], ['upgrade', 'ap']]) {
    expect(follow(upgrades, ...rapid, ...extra)).toBe(follow(upgrades, ...rapid, ...extra.slice(0, -1)))
  }
  expect(follow(upgrades, ...rapid, ...select, 'ap')).toMatchObject({ rm: 0, post: 2, result: 'success' })
  expect(upgrades.steps.start).toMatchObject({ rm: 200, post: 2 })
})

test('upgrading uses the same badge as the second build site', () => {
  expect(upgradesBoard.pins.post).toEqual(placementBoard.pins.right)
})

test('the wave waits for start, pause and resume before the free burst', () => {
  const sequence = ['start', 'pause', 'resume']
  let step = 'start'
  for (const action of sequence) {
    expect(choose(wave, step, 'leader')).toBe(step)
    expect(wave.actions[action].key).toBe('V')
    const next = choose(wave, step, action)
    expect(next).not.toBe(step)
    expect(choose(wave, next, action)).toBe(next)
    step = next
  }
  expect(wave.actions.leader.key).toBe('I')
  const complete = follow(wave, ...sequence, 'leader')
  expect(complete.result).toBe('success')
  const blocked = follow(wave, ...sequence, 'blocked')
  expect(blocked.result).toBeUndefined()
  expect(blocked).not.toBe(follow(wave, ...sequence))
  expect(follow(wave, ...sequence, 'blocked', 'leader')).toBe(complete)
  expect(Object.keys(complete.next)).toEqual([])
})
