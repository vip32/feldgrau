/** @file Checks workshop lighting, the mutually exclusive carriage loads and train motion. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { departureDuration, departureShot } from '../../src/presentation/departureShot'
import { platformState } from '../../src/presentation/platform'
import { lastWagonX } from '../../src/presentation/railway'
import { createRun, earlyStart, ticksPerSecond } from '../../src/simulation/run'

const { story } = mission

test('the first wave clears the yard workers while the passengers stay on the platform', () => {
  const run = createRun()
  expect(platformState(run)).toMatchObject({ workers: true, waiting: true })
  earlyStart(run)
  expect(platformState(run)).toMatchObject({ workers: false, waiting: true })
})

test('the workshop shows the closed sign or powers its seven circuits one by one after dusk', () => {
  const run = createRun()
  run.tick = story.duskSeconds * ticksPerSecond - 1
  run.radio = 'schedule'
  expect(platformState(run)).toMatchObject({ lights: 0, closed: false })
  run.tick++
  expect(platformState(run)).toMatchObject({ lights: 0, closed: true })
  run.radio = 'hold'
  for (let second = 0; second < 9; second++) {
    expect(platformState(run)).toMatchObject({ lights: Math.min(second + 1, 7), closed: false })
    run.tick += ticksPerSecond
  }
  // Loading a pre-dusk checkpoint must also turn the lights off.
  run.tick = story.radioSeconds * ticksPerSecond
  expect(platformState(run)).toMatchObject({ lights: 0, closed: false })
})

test('the assignment removes exactly its own platform group and displays the same load on board', () => {
  const run = createRun()
  run.tick = story.archiveSeconds * ticksPerSecond - 1
  expect(platformState(run)).toMatchObject({ files: false, waiting: true })
  run.tick++
  expect(platformState(run)).toMatchObject({ files: true, waiting: true, passengers: false, archive: false })
  run.tick = story.choiceSeconds * ticksPerSecond
  for (const reply of ['schedule', 'hold'] as const) {
    run.radio = reply
    run.carriage = 'passengers'
    expect(platformState(run)).toMatchObject({ files: true, waiting: false, passengers: true, archive: false })
    run.carriage = 'archive'
    expect(platformState(run)).toMatchObject({ files: false, waiting: true, passengers: false, archive: true })
  }
})

test('departure accelerates from rest until the last wagon clears the fog boundary', () => {
  let previous = departureShot(0)
  expect(previous).toEqual({ offset: 0, speed: 0 })
  expect(departureShot(-1)).toEqual(previous)
  for (let frame = 1; frame <= departureDuration * 30; frame++) {
    const shot = departureShot(frame / 30)
    expect(shot.speed).toBeGreaterThan(previous.speed)
    expect(previous.offset - shot.offset).toBeCloseTo((previous.speed + shot.speed) / 60, 6)
    previous = shot
  }
  expect(previous.offset + lastWagonX + 4.3).toBeLessThan(-69)
  expect(departureShot(departureDuration + 1)).toEqual(previous)
})
