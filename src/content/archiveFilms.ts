/** @file German captions, transcripts and controls for the fictional station introductions. */

import type { ArchiveId } from './archive'

export const filmText = {
  play: 'Kurzfilm',
  stills: 'Bildfolge',
  transcript: 'Filmtext',
  unavailable: 'Sprecher nicht verfügbar.',
} as const

export const films: Record<ArchiveId, { beats: readonly [string, string, string] }> = {
  roof: { beats: ['Ein Mantel über der Dachkante.', 'Die Wache schaut auf die Gleise.', 'Je nach Ausbau wächst die Wache.'] },
  outpost: { beats: ['Sandsäcke im offenen Hof.', 'Ein zweiter Mann tritt dazu.', 'Hier hält die Mannschaft länger durch.'] },
  tower: { beats: ['Die Galerie am Wasserturm.', 'Oben übernimmt die zweite Wache.', 'Der Ausbau ermöglicht Luftschutz.'] },
  reserve: { beats: ['Ein Stabswagen am Gleis.', 'Die Reserve wechselt den Posten.', 'Die Fahrt kostet wertvolle Zeit.'] },
  stuka: { beats: ['Zwei Schatten über dem Zug.', 'Die Stukas drehen zum Bahnhof ab.', 'Sie begleiten den Zug.'] },
  line: { beats: ['Braune Steppjacken im Schnee.', 'Fünf Männer rücken gemeinsam vor.', 'Ein Balken zeigt ihre Stärke.'] },
  runner: { beats: ['Weiße Kapuzen im Nebel.', 'Die Späher überholen die Kolonne.', 'Sie erreichen das Tor schneller.'] },
  guard: { beats: ['Schwere Mäntel und Decken.', 'Der Stoßtrupp biegt um die Ecke.', 'Er hält mehr aus als die anderen.'] },
  truck: { beats: ['Eine Plane über der Ladefläche.', 'Der Lastwagen hält im Schnee.', 'Die Trupps gehen zu Fuß weiter.'] },
  car: { beats: ['Ein Wimpel im Wind.', 'Die Kolonne folgt dem Wagen.', 'Die Begleiter erhöhen den Druck.'] },
  tank: { beats: ['Breite Ketten im Schnee.', 'Ein Panzer rollt zum Bahnhof.', 'Am Tor beginnt die Besetzung.'] },
  flight: { beats: ['Zwei verschiedene Umrisse.', 'Die Flieger drehen wieder ab.', 'Markierte Posten können ausfallen.'] },
}
