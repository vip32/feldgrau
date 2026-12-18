/** @file Exercise both practice purchases without touching a running mission. */

import { expect, test } from 'vitest'
import { placement } from '../../src/content/tutorialPlacement'
import { choose } from '../../src/content/tutorialPractice'
import { placementBoard } from '../../src/ui/tutorialPlacement'

test.each([['left', 1, 'retry'], ['right', 2, 'success']] as const)(
  'buy %s only once and keep the crew until retry', (side, post, result) => {
    const preview = choose(placement, 'start', 'build')
    const site = choose(placement, preview, side)
    expect(placement.steps[site].rm).toBe(250)
    const end = choose(placement, site, 'confirm')
    expect(placement.steps[end]).toMatchObject({ rm: 0, post, result })
    for (const action of ['confirm', 'build', 'left', 'right']) {
      expect(choose(placement, end, action)).toBe(end)
    }
    expect(placement.steps.start.rm).toBe(250)
    expect(placement.steps.start.post).toBeUndefined()
  },
)

test('a free change of site buys only the last selection', () => {
  const preview = choose(placement, 'start', 'build')
  expect(choose(placement, preview, 'confirm')).toBe(preview)
  const left = choose(placement, preview, 'left')
  const right = choose(placement, left, 'right')
  expect(placement.steps[right].rm).toBe(250)
  expect(choose(placement, right, 'left')).toBe(left)
  const end = choose(placement, right, 'confirm')
  expect(placement.steps[end]).toMatchObject({ post: 2, result: 'success' })
})

test('out-of-order and inherited actions cannot advance the practice', () => {
  for (const action of ['left', 'confirm', 'toString', '__proto__']) {
    expect(choose(placement, 'start', action)).toBe('start')
  }
})

test('each purchase has a separate reachable map pin', () => {
  const { left, right } = placementBoard.pins
  expect(left[0]).toBeLessThan(right[0])
  for (const value of [...left, ...right]) {
    expect(value).toBeGreaterThan(0)
    expect(value).toBeLessThan(100)
  }
})
