/** @file Guard point spending, targeting and order sequence on the independent tactics boards. */

import { expect, test } from 'vitest'
import { unit } from '../../src/ui/tutorialBoard'
import { choose, type Drill } from '../../src/content/tutorialPractice'
import { airDefense, reserve, strike } from '../../src/content/tutorialTactics'
import { airDefenseBoard, strikeBoard, reserveBoard } from '../../src/ui/tutorialTactics'

function follow(drill: Drill, ...actions: string[]) {
  return actions.reduce((step, action) => choose(drill, step, action), 'start')
}

test('the warning lets only the unspecialized crew buy AA, then exposes one blackout choice', () => {
  const locked = follow(airDefense, 'upgrade', 'rapid')
  expect(choose(airDefense, locked, 'aa')).toBe(locked)
  expect(airDefense.steps[locked]).toMatchObject({ rm: 200, points: 1 })
  const post = choose(airDefense, locked, 'post')
  expect(post).toBe(follow(airDefense, 'upgrade', 'post'))
  expect(airDefense.steps[post]).toMatchObject({ rm: 200, points: 1, post: 1 })
  const covered = choose(airDefense, post, 'aa')
  expect(airDefense.steps[covered]).toMatchObject({ rm: 0, points: 1 })
  expect(choose(airDefense, covered, 'aa')).toBe(covered)
  expect(airDefense.steps[choose(airDefense, covered, 'wait')]).toMatchObject({ result: 'retry', points: 1 })
  expect(airDefense.steps[choose(airDefense, covered, 'blackout')]).toMatchObject({ result: 'success', points: 0 })
})

test('the suggested cluster and both markers for either target keep the point until launch', () => {
  expect(follow(strike, 'strike')).toBe('aimCluster')
  for (const step of ['aimCluster', 'aimSingle']) {
    expect(strike.steps[step].points).toBe(1)
    for (const marker of ['current', 'projected']) {
      expect(choose(strike, step, marker + 'Cluster')).toBe('aimCluster')
      expect(choose(strike, step, marker + 'Single')).toBe('aimSingle')
    }
    expect(choose(strike, step, 'cancel')).toBe('start')
  }
  expect(strike.steps.start.points).toBe(1)
  expect(strike.steps[follow(strike, 'strike', 'currentSingle', 'launch')].result).toBe('retry')
  expect(strike.steps[follow(strike, 'strike', 'launch')].result).toBe('success')
})

test('moving an arrived reserve is free and priority requires reopening requests after transit', () => {
  const list = follow(reserve, 'request')
  expect(choose(reserve, list, 'move')).toBe(list)
  const destination = choose(reserve, list, 'gap')
  const transit = choose(reserve, destination, 'move')
  expect(choose(reserve, transit, 'request')).toBe(transit)
  expect(choose(reserve, transit, 'move')).toBe(transit)
  const arrived = choose(reserve, transit, 'arrive')
  expect(arrived).not.toBe(transit)
  expect(reserve.steps[arrived]).toMatchObject({ rm: reserve.steps.start.rm, points: 1 })
  const order = choose(reserve, arrived, 'request')
  expect(reserve.steps[choose(reserve, order, 'priority')]).toMatchObject({ points: 0, result: 'success' })
})

test.each([
  ['blackout', airDefense, ['covered']],
  ['launch', strike, ['aimCluster', 'aimSingle']],
  ['priority', reserve, ['orders']],
] as const)('only a prepared %s action spends a point, at most once', (action, drill, ready) => {
  for (const step of Object.keys(drill.steps)) {
    const end = choose(drill, step, action)
    if (!ready.some(id => id === step)) expect(end).toBe(step)
    else {
      expect(drill.steps[step].points).toBe(1)
      expect(drill.steps[end].points).toBe(0)
      expect(choose(drill, end, action)).toBe(end)
    }
  }
})

test('both air crews, each strike marker and the free reserve site have distinct map buttons', () => {
  const { post, rapid } = airDefenseBoard.pins
  expect(post[0]).toBeLessThan(rapid[0])
  const { currentCluster, projectedCluster, currentSingle, projectedSingle } = strikeBoard.pins
  expect(currentCluster[0]).toBeLessThan(projectedCluster[0])
  expect(currentSingle[0]).toBeLessThan(projectedSingle[0])
  expect(currentCluster[1]).toBeLessThan(currentSingle[1])
  expect(projectedCluster[1]).toBeLessThan(projectedSingle[1])
  expect(reserveBoard.pins.gap[1]).toBeLessThan(50)
})

test('the example of suppression after a direct hit uses a tank throughout', () => {
  for (const x of [320, 500, 770]) {
    expect(strikeBoard.svg.includes(unit('tank', x, 136, 0, .6))).toBe(true)
  }
})
