/** @file German transcripts shared by the fictional station announcements, radio and subtitles. */

import { openingText } from './opening'

const station = openingText.source
const flight = 'Flugbesatzung'
const master = 'Bahnhofsvorsteher'

const post = 'Posten'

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
  ready: { source: post, text: 'Posten bezogen. Wir sind bereit.' },
  relief: { source: post, text: 'Ablösung eingetroffen!' },
  fixed: { source: post, text: 'Wir sind wieder einsatzbereit.' },
  damaged: { source: post, text: 'Schäden am Posten! Wir brauchen Hilfe!' },
  abandoned: { source: post, text: 'Keine Antwort mehr. Der Posten ist verwaist.' },
  danger: { source: master, text: 'Die Lampen fallen aus. Haltet das Tor frei!' },
  critical: { source: master, text: 'Notbeleuchtung! Zum Zug, schnell!' },
  boarding: { source: station, text: 'Noch eine Minute! Alle einsteigen. Die Akten bleiben hier.' },
  lastMinute: { source: station, text: 'Noch eine Minute bis zur Abfahrt. Den Bahnsteig räumen!' },
  signal: { source: master, text: 'Ausfahrt frei! Türen schließen!' },
  standBack: { source: station, text: 'Zurück vom Gleis!' },
  departed: { source: station, text: 'Gleis zwei ist frei. Der letzte Zug ist fort.' },
  lost: { source: master, text: 'Der Bahnhof steht still. Der Zug kann nicht mehr abfahren.' },
} as const

export type Cue = keyof typeof lines
