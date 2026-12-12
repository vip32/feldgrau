/** @file German transcripts shared by the fictional station announcements, radio and subtitles. */

import { openingText } from './opening'

const station = openingText.source
const flight = 'Flugbesatzung'
const master = 'Bahnhofsvorsteher'

export const lines = {
  first: { source: station, text: openingText.first },
  last: { source: station, text: openingText.last },
  radio: { source: flight, text: 'Zwei Elektriker sind noch unterwegs. Warten wir dreißig Sekunden?' },
  hold: { source: flight, text: 'Verstanden. Der Zug wartet auf die Elektriker.' },
  schedule: { source: flight, text: 'Verstanden. Der Zug fährt pünktlich ab.' },
  crew: { source: master, text: 'Das Licht ist an. Die zweite Werkstatt ist offen.' },
  closed: { source: master, text: 'Nur die Lampe des Wärters brennt. Die Werkstatt bleibt zu.' },
  archive: { source: master, text: 'Das Archiv braucht den letzten Waggon. Am Gleis warten noch Menschen.' },
  choice: { source: master, text: 'Menschen oder Akten? Ohne Antwort fahren die Menschen mit.' },
  passengers: { source: station, text: 'Alle einsteigen. Die Akten bleiben hier.' },
  files: { source: station, text: 'Die Akten sind verladen. Die Reisenden bleiben hier.' },
  departed: { source: station, text: 'Gleis zwei ist frei. Der letzte Zug ist fort.' },
  lost: { source: master, text: 'Der Bahnhof steht still. Der Zug kann nicht mehr abfahren.' },
} as const

export type Cue = keyof typeof lines
