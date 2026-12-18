/** @file Ordered bunker lessons and the German script shared by speech, captions and transcripts. */

export const lessonIds = [
  'objective', 'placement', 'upgrades', 'wave',
  'supply', 'threats', 'repair', 'airDefense', 'strike', 'reserve',
] as const

export type LessonId = typeof lessonIds[number]
export const filmMs = 15000

export const films: Record<LessonId, { title: string, beats: readonly [string, string, string] }> = {
  objective: {
    title: 'Ziel und Anmarsch',
    beats: [
      'Lies den Auftrag und prüfe den Plan.',
      'Zwei Straßen führen zum Ziel.',
      'Auf welchem Weg rückt der Feind vor?',
    ],
  },
  placement: {
    title: 'Freies Schussfeld',
    beats: [
      'Zwei Stellungen kommen in Frage.',
      'Von beiden reicht das Feuer bis zur Straße.',
      'Wo hat die Besatzung freie Sicht auf den Trupp?',
    ],
  },
  upgrades: {
    title: 'Den Posten ausbauen',
    beats: [
      'Der Posten ist besetzt.',
      'Die Infanterie steht schon dicht vor uns.',
      'Wie rüsten wir den Posten auch gegen Panzer aus?',
    ],
  },
  wave: {
    title: 'Welle und Salve',
    beats: [
      'Die erste Welle rückt an.',
      'Der Posten eröffnet selbst das Feuer.',
      'Ein Späher zieht vorbei. Wohin geht die Salve?',
    ],
  },
  supply: {
    title: 'Nachschub anfordern',
    beats: [
      'Die Kasse ist fast leer.',
      'Nachschub ist zu haben, doch die Lieferung braucht Zeit.',
      'Halte den letzten Kommandopunkt frei.',
    ],
  },
  threats: {
    title: 'Besetzung erkennen',
    beats: [
      'Vom Lastwagen springen Soldaten ab.',
      'Der Befehlswagen führt seine Begleitung heran.',
      'Wer beginnt am Ziel mit der Besetzung?',
    ],
  },
  repair: {
    title: 'Schäden beheben',
    beats: [
      'Beide Posten liegen unter Beschuss.',
      'Ein kurzer Ausfall geht von selbst vorüber.',
      'Wo ist eine Reparatur nötig?',
    ],
  },
  airDefense: {
    title: 'Fliegeralarm',
    beats: [
      'Feindliche Flieger im Anflug!',
      'Zwei Besatzungen sind bedroht.',
      'Wo können wir noch rechtzeitig Flak aufstellen?',
    ],
  },
  strike: {
    title: 'Stukas einweisen',
    beats: [
      'Unsere Stukas warten auf das Ziel.',
      'Bis zum Einschlag marschieren die Trupps weiter.',
      'Wo stehen sie in zwei Sekunden?',
    ],
  },
  reserve: {
    title: 'Reserve und Eilauftrag',
    beats: [
      'Ein Zugang liegt völlig offen.',
      'Auf der anderen Straße drängt die Kolonne nach.',
      'Wo brauchen wir die mobile Reserve?',
    ],
  },
}
