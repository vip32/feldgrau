/** @file Validate each projector route, action, destination and accessible description. */

import { expect, test } from 'vitest'
import { lessonIds } from '../../src/content/tutorialFilms'
import { lessons } from '../../src/ui/tutorialLessons'

test('each of the ten films has exactly one drill', () => {
  expect(Object.keys(lessons).sort()).toEqual([...lessonIds].sort())
})

test.each(lessonIds)('%s has no dead steps or unreachable outcomes', id => {
  const {board,drill} = lessons[id]!
  expect(drill.description.trim()).not.toBe('')
  const reached = new Set(['start'])
  const actions = new Set<string>()
  for (const step of reached) {
    const {prompt,next,result} = drill.steps[step]
    expect(prompt.trim()).not.toBe('')
    expect(Object.keys(next).length === 0).toBe(!!result)
    for (const [action,to] of Object.entries(next)) {
      expect(drill.actions[action].label.trim()).not.toBe('')
      if (drill.actions[action].pin) expect(board.pins[action]).toBeDefined()
      actions.add(action)
      reached.add(to)
    }
  }
  expect([...reached].sort()).toEqual(Object.keys(drill.steps).sort())
  expect([...actions].sort()).toEqual(Object.keys(drill.actions).sort())
  expect([...reached].some(step => drill.steps[step].result === 'success')).toBe(true)
})
