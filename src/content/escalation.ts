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

// One-based wave, zero-based pack. Offsets in seconds from the pack clock.
// The second group on the first wave closes the gap from the other end.
// Keep vehicles, escorts and the already dense late surges together.
export const stagger: Record<number, { packs: number[]; seconds: number[] }> = {
  1: { packs: [1], seconds: [-1.2, -.55, 0, 0] },
  2: { packs: [0, 1, 2, 3], seconds: [0, 1, 4, 9] },
  3: { packs: [0, 2, 3], seconds: [0, 1.3, 3.8, 6] },
  4: { packs: [1, 2, 4, 5], seconds: [0, .8, 2.4] },
  6: { packs: [1, 2, 3, 5], seconds: [0, .3, .7, 1.5] },
}

export const flights = [
  { wave: 6, seconds: 350, count: 1 },
  { wave: 9, seconds: 535, count: 2 },
  { wave: 10, seconds: 590, count: 2 },
]

/** Return the number of passenger groups that continue on foot for this truck's arrival. */
export function passengerCount(atStop: boolean) {
  return atStop ? 2 : 1
}

/** Summarize a one-based wave, separating foot arrivals from the maximum truck passengers. */
export function preview(wave: number) {
  const counts = {
    infantry: mission.waves[wave - 1]?.count ?? 0, passengers: 0, truck: 0, car: 0, tank: 0,
    flights: flights.find(flight => flight.wave === wave)?.count ?? 0,
  }
  for (const vehicle of Object.values(formations[wave] ?? {})) {
    counts[vehicle]++
    counts.infantry -= slots[vehicle]
    if (vehicle === 'truck') counts.passengers += passengerCount(true)
  }
  return counts
}
