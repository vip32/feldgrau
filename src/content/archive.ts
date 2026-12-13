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
  fresh: 'Neu',
  seen: 'Gesichtet',
  behavior: 'Im Einsatz',
  base: 'Grundausstattung',
  group: 'Gruppe',
  figure: 'Figur',
  figures: 'Einzelfiguren',
  turntable: 'Modellansicht',
  turnHelp: 'Ziehen oder Pfeiltasten zum Drehen und Neigen. Mausrad oder + und − zum Zoomen. Pos1 setzt die Ansicht zurück.',
  loading: 'Modell wird geladen …',
  loadError: 'Das Modell konnte nicht geladen werden.',
  orbit: {
    left: de.rotateLeft, right: de.rotateRight, up: 'Blickwinkel erhöhen', down: 'Blickwinkel senken',
    out: de.zoomOut, home: de.reset, in: de.zoomIn,
  },
  temporary: 'Änderungen am Archiv bleiben nur in diesem Fenster erhalten.',
  discovery: 'Neue Akte',
  discoveries: 'neue Akten',
  endurance: 'Belastungsgrenze',
  manual: 'Handbuch',
  desk: 'Zum Modell',
  gameValues: 'Spielwerte',
  sample: 'Beispiel ohne Veteranenbonus',
  plates: { side: 'Seite', front: 'Vorn', overhead: 'Draufsicht' },
  printing: 'Zeichnungen werden angefertigt …',
  printError: 'Die Zeichnungen konnten nicht erstellt werden.',
  demo: 'Beispiel ansehen',
  example: 'Beispiel',
  next: 'Nächstes Bild',
  finish: 'Zum Handbuch',
  skip: 'Überspringen',
  demoError: 'Das Beispiel konnte nicht gezeigt werden.',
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

/** In-world file labels, recognition notes and roles for the station roster. */
export const archiveNotes = {
  roof: ['Gebäudewache', 'Feldgraue Mäntel über der Dachkante.', 'Erst die Wache auf dem Dach schützt den Bahnhof. Der Ausbau bestimmt ihre Aufgabe.'],
  outpost: ['Hofwache', 'Ein niedriger Stand zwischen Sandsäcken.', 'Im offenen Hof hält die Besatzung mehr Druck aus als eine Dachwache.'],
  tower: ['Beobachtung', 'Eine schmale Galerie hoch über den Gleisen.', 'Der Turm lässt sich für den Luftschutz ausbauen. Dann deckt die Wache andere Posten.'],
  reserve: ['Verstärkung', 'Ein offener Stabswagen mit zwei Männern.', 'Die Reserve hilft an einem von vier Plätzen im Hof. Jeder weitere Wechsel kostet nur Fahrzeit.'],
  stuka: ['Verbindung', 'Zwei versetzte Silhouetten mit geknickten Flügeln.', 'Das Paar begleitet den Zug. In der vierten Welle übermittelt die Besatzung einen Funkspruch vom Nebengleis.'],
  line: ['Fußtrupp', 'Braune Steppjacken und dunkle Mützen.', 'Fünf Männer ziehen gemeinsam zum Bahnhofstor. Der ganze Trupp teilt sich einen Balken.'],
  runner: ['Vorausabteilung', 'Helle Kapuzen, die im Schnee fast verschwinden.', 'Die Späher überholen langsamere Gruppen. Sie erreichen das Tor früher, halten aber weniger aus.'],
  guard: ['Schwerer Trupp', 'Lange Mäntel und fest verschnürte Deckenrollen.', 'Die Männer rücken dicht beieinander vor. Sie brauchen länger bis zum Tor und halten mehr aus.'],
  truck: ['Truppentransport', 'Eine gewölbte Plane über der Ladefläche.', 'Am Halt steigen zwei Trupps aus. Endet die Fahrt vorher, geht nur einer zu Fuß weiter.'],
  car: ['Kolonnenführung', 'Der kleine Wimpel hebt sich vom Schnee ab.', 'Solange der Wagen mitfährt, erhöhen seine markierten Begleiter den Druck auf die Posten.'],
  tank: ['Besetzung', 'Eine gedrungene Silhouette auf breiten Ketten.', 'Am Bahnhofstor beginnt die Besetzung. Läuft die Frist ab, verliert der Bahnhof Betriebspunkte.'],
  flight: ['Fliegeralarm', 'Zwei verschiedene Leitwerke über den Dächern.', 'Markierte Posten können kurz ausfallen. Die Verdunkelung verkürzt die Pause.'],
} as const satisfies Record<ArchiveId, readonly [string, string, string]>

export const archiveValues = {
  cost: 'Gesamtkosten', relief: 'Entlastung nach Abwehr', cover: 'Max. gedeckte Posten', price: 'Anforderung',
  drive: 'Fahrzeit', change: 'Verlegung', free: 'Kostenlos', radio: 'Funkspruch', pair: 'Maschinen',
  size: 'Mannschaft', group: 'Männer im Trupp', health: 'Stärke', varies: 'Je nach Welle',
  breach: 'Verlust am Tor', variation: 'Ab Welle 6', extra: 'Häufiger', original: 'Regulär',
  first: 'Erstmals in Welle', stop: 'Am Halt', drop: 'Bei früherem Halt', passengers: 'Trupps', passenger: 'Trupp',
  penalty: 'Verlust nach Besetzung', countdown: 'Besetzung', siren: 'Vorwarnung',
  delay: 'Ausfall am Posten', blackout: 'Bei Verdunkelung', speed: 'Tempo', quick: 'Schnell',
  service: 'Einsatz', flying: 'Überflug', seconds: 's', points: 'Punkte',
} as const

/** Three German captions for each silent paper exercise. */
export const examples = {
  roof: ['Das Dach ist leer.', 'Die Wache steigt hinauf.', 'Der Posten ist besetzt.'],
  outpost: ['Ein Mann am Außenposten.', 'Ausbau der Stellung.', 'Jetzt sind zwei Mann am Posten.'],
  tower: ['Eine Wache auf der Galerie.', 'Umbau für den Luftschutz.', 'Zwei Männer übernehmen die Wache.'],
  reserve: ['Ruf zum Außenposten.', 'Der Wagen ist unterwegs.', 'Die Reserve ist eingetroffen.'],
  stuka: ['Zwei Maschinen nähern sich.', 'Das Paar überquert den Bahnhof.', 'Die Maschinen ziehen weiter.'],
  line: ['Fünf Männer kommen an.', 'Der Trupp rückt gemeinsam vor.', 'Ein Balken für den ganzen Trupp.'],
  runner: ['Die Späher liegen zurück.', 'Die Späher holen auf.', 'Die hellen Kapuzen sind vorn.'],
  guard: ['Der Stoßtrupp rückt an.', 'Der Weg knickt ab.', 'Der Trupp bleibt dicht zusammen.'],
  truck: ['Die Fahrt zum Haltepunkt.', 'Der Wagen hält.', 'Zwei Trupps gehen zu Fuß weiter.'],
  car: ['Der Wimpel fährt voraus.', 'Die markierte Gruppe folgt.', 'Die Verbindung bleibt bestehen.'],
  tank: ['Ketten neben Fußspuren.', 'Beide Gruppen rücken vor.', 'Die Infanterie kommt zuerst an.'],
  flight: ['Welle 9 · Zwei gedeckte Posten.', 'Zwei Umrisse über den Gleisen.', 'Beide Maschinen drehen ab.'],
} as const satisfies Record<ArchiveId, readonly [string, string, string]>
