/** @file Checks the short mission's timetable, balance constraints and objective boundaries. */

import { expect, test } from 'vitest'
import { mission } from '../../src/content/mission'
import { assertMission, missionStatus } from '../../src/simulation/mission'

const { station, waves, budget, costs, delivery, departureSeconds } = mission

test('the playtest allows a shed, either upgrade and a booking on the initial budget', () => {
  expect(waves).toHaveLength(3)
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
  const changed = { ...mission, station: { ...station, failureAt: 20 }, departureSeconds: 240 }
  assertMission(changed)
  expect(missionStatus(changed, 210, 21)).toBe('holding')
  expect(missionStatus(changed, 240, 20)).toBe('stationLost')
  expect(missionStatus(changed, 240, 21)).toBe('departed')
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

test('spawn schedules are nonempty, ordered, disjoint and finish before departure', () => {
  const wave = { startSeconds: 10, count: 3, intervalSeconds: 5 }
  const next = { ...wave, startSeconds: 21 }
  assertMission({ ...mission, waves: [wave, next] })
  expect(() => assertMission({ ...mission, waves: [] })).toThrow(/wave/)
  expect(() => assertMission({ ...mission, waves: [{ ...wave, count: 0 }] })).toThrow(/count/)
  expect(() => assertMission({ ...mission, waves: [{ ...wave, intervalSeconds: 0 }] })).toThrow(/intervalSeconds/)
  expect(() => assertMission({ ...mission, waves: [next, wave] })).toThrow(/startSeconds/)
  expect(() => assertMission({ ...mission, waves: [wave, { ...next, startSeconds: 20 }] })).toThrow(/startSeconds/)
  const late = { ...wave, startSeconds: departureSeconds - 10 }
  expect(() => assertMission({ ...mission, waves: [late] })).toThrow(/departure/)
})
