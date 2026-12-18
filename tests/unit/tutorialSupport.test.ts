/** @file Check delivery timing, recognition choices and the two kinds of crew interruption. */

import { expect, test } from 'vitest'
import { choose, type Drill, type Step } from '../../src/content/tutorialPractice'
import { repair, supply, threats } from '../../src/content/tutorialSupport'
import { repairBoard, threatsBoard } from '../../src/ui/tutorialSupport'

function follow(drill: Drill, ...actions: string[]): Step {
  const end = actions.reduce((at, action) => choose(drill, at, action), 'start')
  return drill.steps[end]
}

test('a delivery costs money immediately and pays once on arrival without spending a point', () => {
  expect(follow(supply, 'delivery', 'arrival')).toBe(supply.steps.start)
  expect(follow(supply, 'request', 'arrival')).toMatchObject({ rm: 150, points: 1 })
  const booked = follow(supply, 'request', 'delivery')
  expect(booked).toMatchObject({ rm: 0, points: 1 })
  expect(booked.result).toBeUndefined()
  expect(follow(supply, 'request', 'delivery', 'delivery')).toBe(booked)
  expect(follow(supply, 'request', 'delivery', 'arrival', 'arrival'))
    .toMatchObject({ rm: 350, points: 1, result: 'success' })
})

test('choosing priority spends the last point and leaves the delivery unbooked', () => {
  const spent = follow(supply, 'request', 'priority')
  expect(spent).toMatchObject({ rm: 150, points: 0, result: 'retry' })
  expect(follow(supply, 'request', 'priority', 'arrival')).toBe(spent)
})

test.each(['infantry', 'truck', 'car'])('identifying the %s leaves capture underway until retry', action => {
  const miss = follow(threats, action)
  expect(miss.result).toBe('retry')
  expect(follow(threats, action, 'tank')).toBe(miss)
})

test('recognizing the tank completes the lesson without issuing an order', () => {
  const stop = follow(threats, 'tank')
  expect(stop.result).toBe('success')
  expect(stop.rm).toBeUndefined()
  expect(stop.points).toBeUndefined()
})

test('a temporary interruption clears for free and cannot be repaired', () => {
  const recovered = follow(repair, 'upgrade', 'recovering')
  expect(recovered).toMatchObject({ rm: 50, result: 'retry' })
  expect(follow(repair, 'upgrade', 'recovering', 'repair')).toBe(recovered)
})

test('only selecting the damaged post makes a paid repair available', () => {
  expect(follow(repair, 'damaged', 'repair')).toBe(repair.steps.start)
  const plan = follow(repair, 'upgrade')
  expect(follow(repair, 'upgrade', 'repair')).toBe(plan)
  expect(follow(repair, 'upgrade', 'damaged')).toMatchObject({ rm: 50, post: 2 })
  expect(follow(repair, 'upgrade', 'damaged', 'repair')).toMatchObject({ rm: 0, post: 2, result: 'success' })
})

test('the map choices have separate hit areas on a 360 px wide drawing', () => {
  for (const [drawing, choices] of [
    [repairBoard, ['recovering', 'damaged']],
    [threatsBoard, ['truck', 'infantry', 'car', 'tank']],
  ] as const) {
    const pins = choices.map(id => drawing.pins[id])
    for (const [i, [x, y]] of pins.entries()) {
      for (const [otherX, otherY] of pins.slice(i + 1)) {
        expect(Math.hypot((x - otherX) * 3.6, (y - otherY) * 1.64)).toBeGreaterThan(28)
      }
    }
  }
})
