/** @file Checks the pilot's timetable, balance constraints and objective boundaries. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { assertMission, missionStatus } from '../../src/simulation/mission'

const { station, waves, budget, costs, delivery, departureSeconds, story } = mission

test('the playtest allows a shed, either upgrade and a booking on the initial budget', () => {
  expect(waves).toHaveLength(10)
  expect(delivery.spaces).toBe(1)
  expect(costs.occupy + Math.max(costs.capacity, costs.range) + costs.delivery).toBeLessThanOrEqual(budget.rm)
  expect(costs.priorityPoints).toBeLessThanOrEqual(budget.commandPoints)
})

test('enough breaches can end the mission before departure', () => {
  const breaches = Math.ceil((station.initial - station.failureAt) / station.lossPerBreach)
  const beforeDeparture = departureSeconds - 1
  expect(waves.reduce((total, wave) => total + wave.count, 0)).toBeGreaterThanOrEqual(breaches)
  expect(missionStatus(mission, 0, station.initial)).toBe('holding')
  expect(missionStatus(mission, beforeDeparture, station.initial - (breaches - 1) * station.lossPerBreach)).toBe('holding')
  expect(missionStatus(mission, beforeDeparture, station.initial - breaches * station.lossPerBreach)).toBe('stationLost')
})

test('the station must survive the departure tick, including any breach on that tick', () => {
  const surviving = station.failureAt + 1
  expect(missionStatus(mission, departureSeconds - .01, surviving)).toBe('holding')
  expect(missionStatus(mission, departureSeconds, surviving)).toBe('departed')
  expect(missionStatus(mission, departureSeconds + .01, surviving)).toBe('departed')
  expect(missionStatus(mission, departureSeconds, station.failureAt)).toBe('stationLost')
  expect(missionStatus(mission, departureSeconds, station.failureAt - 1)).toBe('stationLost')
})

test('the objective uses the mission threshold and departure time', () => {
  const changed = { ...mission, station: { ...station, failureAt: 20 }, departureSeconds: 660 }
  assertMission(changed)
  expect(missionStatus(changed, 210, 21)).toBe('holding')
  expect(missionStatus(changed, 660, 20)).toBe('stationLost')
  expect(missionStatus(changed, 660, 21)).toBe('departed')
})

test('invalid readings cannot yield a mission result', () => {
  expect(() => missionStatus(mission, -1, station.initial)).toThrow(RangeError)
  expect(() => missionStatus(mission, Infinity, station.initial)).toThrow(RangeError)
  expect(() => missionStatus(mission, departureSeconds, NaN)).toThrow(RangeError)
})

test('rejects invalid station values, starting resources and prices', () => {
  expect(() => assertMission({ ...mission, station: { ...station, failureAt: station.initial } })).toThrow(/initial/)
  expect(() => assertMission({ ...mission, station: { ...station, lossPerBreach: 0 } })).toThrow(/lossPerBreach/)
  expect(() => assertMission({ ...mission, budget: { ...budget, rm: -1 } })).toThrow(/budget.rm/)
  expect(() => assertMission({ ...mission, costs: { ...costs, priorityPoints: .5 } })).toThrow(/priorityPoints/)
  expect(() => assertMission({ ...mission, costs: { ...costs, build: NaN } })).toThrow(/costs.build/)
})

test('bookings need space and must close before a delivery that precedes departure', () => {
  const bookingClosesSeconds = delivery.arrivalSeconds
  expect(() => assertMission({ ...mission, delivery: { ...delivery, spaces: 0 } })).toThrow(/spaces/)
  expect(() => assertMission({ ...mission, delivery: { ...delivery, bookingClosesSeconds } })).toThrow(/arrivalSeconds/)
  expect(() => assertMission({ ...mission, departureSeconds: delivery.arrivalSeconds })).toThrow(/Delivery/)
})

test('spawn schedules leave time for all groups to reach the station before each new wave and departure', () => {
  const wave = waves[0]
  assertMission(mission)
  for (const pack of [0, 1.5, 3, 8]) {
    expect(() => assertMission({ ...mission, waves: [{ ...wave, pack }, ...waves.slice(1)] })).toThrow(/pack/)
  }
  expect(() => assertMission({ ...mission, waves: [] })).toThrow(/wave/)
  expect(() => assertMission({ ...mission, waves: [{ ...wave, count: 0 }] })).toThrow(/count/)
  expect(() => assertMission({ ...mission, waves: [{ ...wave, health: 0 }] })).toThrow(/health/)
  expect(() => assertMission({ ...mission, waves: [{ ...wave, intervalSeconds: 0 }] })).toThrow(/intervalSeconds/)
  expect(() => assertMission({ ...mission, waves: [waves[1], wave] })).toThrow(/startSeconds/)
  const overlap = { ...wave, startSeconds: wave.startSeconds + 20 }
  expect(() => assertMission({ ...mission, waves: [wave, overlap] })).toThrow(/startSeconds/)
  const late = { ...wave, startSeconds: departureSeconds - 20 }
  expect(() => assertMission({ ...mission, waves: [late] })).toThrow(/departure/)
})

test('the radio interrupts wave four with both arrivals before dusk, leaving two waves to assign the carriage', () => {
  expect(story.radioSeconds).toBeGreaterThan(waves[3].startSeconds)
  expect(delivery.arrivalSeconds - story.radioSeconds).toBe(80)
  expect(delivery.arrivalSeconds + story.delaySeconds - story.radioSeconds).toBe(110)
  expect(story.choiceSeconds).toBe(waves[7].startSeconds)
  expect(story.defaultSeconds).toBe(waves[9].startSeconds)
  for (const invalid of [
    { radioSeconds: delivery.bookingClosesSeconds - 1 }, { radioSeconds: delivery.arrivalSeconds },
    { radioSeconds: waves[3].startSeconds }, { radioSeconds: waves[4].startSeconds - 1 }, { delaySeconds: 0 },
    { duskSeconds: delivery.arrivalSeconds + story.delaySeconds }, { archiveSeconds: story.duskSeconds },
    { choiceSeconds: story.archiveSeconds }, { defaultSeconds: story.choiceSeconds },
    { defaultSeconds: departureSeconds },
  ]) {
    expect(() => assertMission({ ...mission, story: { ...story, ...invalid } })).toThrow(RangeError)
  }
})
