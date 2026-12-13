/** @file Stable station file IDs, index groups and German unit archive labels. */

import { de } from './de'

export const archiveIds = [
  'roof', 'outpost', 'tower', 'reserve', 'stuka',
  'line', 'runner', 'guard', 'truck', 'car', 'tank', 'flight',
] as const
export type ArchiveId = typeof archiveIds[number]

export const archiveText = {
  title: 'Einheitenarchiv',
  sides: { german: 'Deutschland', soviet: 'Sowjetunion' },
  categories: { personnel: 'Mannschaften', vehicles: 'Fahrzeuge', aircraft: 'Flugzeuge' },
  empty: 'Begegnest du am Bahnhof einer Einheit zum ersten Mal, erscheint hier ihre Akte.',
  file: 'Akte',
  open: 'Akte öffnen',
  close: de.close,
  index: 'Zur Übersicht',
  locked: 'Noch nicht gesichtet',
  unread: 'Ungelesen',
  temporary: 'Änderungen am Archiv bleiben nur in diesem Fenster erhalten.',
  discovery: 'Neue Akte',
  discoveries: 'neue Akten',
  endurance: 'Belastungsgrenze',
} as const

export const archiveRoles = {
  roof: { side: 'german', category: 'personnel', name: 'Dachbesatzung' },
  outpost: { side: 'german', category: 'personnel', name: 'Besatzung am Außenposten' },
  tower: { side: 'german', category: 'personnel', name: 'Besatzung am Wasserturm' },
  reserve: { side: 'german', category: 'vehicles', name: de.reserve },
  stuka: { side: 'german', category: 'aircraft', name: 'Stuka-Paar' },
  line: { side: 'soviet', category: 'personnel', name: de.line },
  runner: { side: 'soviet', category: 'personnel', name: de.runner },
  guard: { side: 'soviet', category: 'personnel', name: de.guard },
  truck: { side: 'soviet', category: 'vehicles', name: 'Transport-Lkw' },
  car: { side: 'soviet', category: 'vehicles', name: de.car },
  tank: { side: 'soviet', category: 'vehicles', name: de.tank },
  flight: { side: 'soviet', category: 'aircraft', name: de.flights },
} as const satisfies Record<ArchiveId, {
  side: keyof typeof archiveText.sides
  category: keyof typeof archiveText.categories
  name: string
}>
