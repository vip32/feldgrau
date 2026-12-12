/** @file Mixed formations and enemy air warnings for the ten waves of The Last Train. */

import { mission } from './mission'

export type Vehicle = 'truck' | 'car' | 'tank'
export const slots = { truck: 2, car: 2, tank: 4 } as const

// One-based wave, zero-based pack. Spaces between vehicles let each introduction read clearly.
export const formations: Record<number, Record<number, Vehicle>> = {
  3: { 1: 'truck' },
  4: { 3: 'truck' },
  5: { 1: 'car', 5: 'truck' },
  6: { 0: 'truck', 4: 'car' },
  7: { 3: 'tank' },
  8: { 1: 'truck', 4: 'car', 7: 'truck' },
  9: { 0: 'car', 3: 'truck', 6: 'car' },
  10: { 0: 'car', 4: 'tank', 5: 'truck' },
}

export const flights = [
  { wave: 6, seconds: 350, count: 1 },
  { wave: 9, seconds: 535, count: 2 },
  { wave: 10, seconds: 590, count: 2 },
]

/** Summarize a one-based wave, separating foot arrivals from the maximum truck passengers. */
export function preview(wave: number) {
  const counts = {
    infantry: mission.waves[wave - 1]?.count ?? 0, passengers: 0, truck: 0, car: 0, tank: 0,
    flights: flights.find(flight => flight.wave === wave)?.count ?? 0,
  }
  for (const vehicle of Object.values(formations[wave] ?? {})) {
    counts[vehicle]++
    counts.infantry -= slots[vehicle]
    if (vehicle === 'truck') counts.passengers += 2
  }
  return counts
}
