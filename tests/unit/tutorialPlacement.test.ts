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

test('each purchase targets its numbered site without covering the other at small widths', () => {
  const { left, right } = placementBoard.pins
  // The printed badges on the 900 by 410 sheet sit at (270, 315) and (590, 315).
  expect(left[0] * 9).toBeCloseTo(270)
  expect(right[0] * 9).toBeCloseTo(590)
  expect(left[1] * 4.1).toBeCloseTo(315)
  expect(right[1]).toBe(left[1])
  expect((right[0] - left[0]) * 3.6).toBeGreaterThan(28)
})
