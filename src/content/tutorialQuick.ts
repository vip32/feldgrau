/** @file German commands and feedback for the objective, upgrade and wave exercises. */

import { de } from './de'
import type { Drill } from './tutorialPractice'

export const mapLabels = {
  plan: de.briefing,
  planKey: 'B',
  goal: 'Fahne halten',
  normal: 'Normal',
  ap: 'AP',
  burst: de.volley,
  cooldown: '5 ' + de.seconds,
}

export const objective: Drill = {
  description: `Im Einsatz öffnet ${mapLabels.planKey} den Einsatzplan. Zwei Straßen treffen an der Fahne zusammen. Ein Pfeil und ein Trupp sind auf der oberen Straße zu sehen.`,
  actions: {
    objective: { label: 'Fahne', pin: '1' },
    squad: { label: 'Trupp', pin: '2' },
    upper: { label: 'Obere Straße', pin: '1' },
    lower: { label: 'Untere Straße', pin: '2' },
  },
  steps: {
    start: {
      prompt: 'Lies den Einsatzplan. Welche Markierung zeigt das Ziel, das du halten musst?',
      next: { objective: 'approaches', squad: 'wrongMarker' },
    },
    wrongMarker: {
      prompt: 'Das ist der angreifende Trupp, der ohne Gegenwehr bis zur Fahne durchbricht.',
      next: {}, result: 'retry',
    },
    approaches: {
      prompt: 'Die Fahne ist dein Ziel. Über welche Straße rückt der Feind vor?',
      next: { upper: 'breach', lower: 'wrongRoad' },
    },
    wrongRoad: {
      prompt: 'Die untere Straße bleibt leer, während der Feind oben zur Fahne durchbricht.',
      next: {}, result: 'retry',
    },
    breach: {
      prompt: 'Der Angriff kommt von oben – fange ihn früh ab, sonst schadet der Durchbruch dem Ziel.',
      next: {}, result: 'success',
    },
  },
}

export const upgrades: Drill = {
  description: 'Posten 2 ist besetzt. Infanterie und ein Lkw sind nahe, Panzer und Befehlswagen folgen.',
  actions: {
    upgrade: { label: de.upgrade, icon: 'upgrade', key: 'X' },
    post: { label: 'Posten 2', pin: '2' },
    rapid: { label: de.capacity + ' · 100 ' + de.currency },
    ap: { label: de.ap + ' · 100 ' + de.currency },
  },
  steps: {
    start: {
      prompt: 'Öffne „Ausbau“, um den Posten für die anrückende Kolonne zu rüsten.',
      post: 2, rm: 200, next: { upgrade: 'select' },
    },
    select: {
      prompt: 'Wähle den besetzten Posten 2.',
      post: 2, rm: 200, next: { post: 'role' },
    },
    role: {
      prompt: 'Kaufe Schnellfeuer. AP-Munition setzt Schnellfeuer oder Sprenggranaten voraus.',
      post: 2, rm: 200, next: { rapid: 'equipped' },
    },
    equipped: {
      prompt: 'Der Posten feuert jetzt doppelt so oft. Öffne „Ausbau“ erneut.',
      post: 2, rm: 100, next: { upgrade: 'reopen' },
    },
    reopen: {
      prompt: 'Wähle Posten 2 noch einmal für die Zusatzmunition.',
      post: 2, rm: 100, next: { post: 'ammunition' },
    },
    ammunition: {
      prompt: 'Rüste den Posten mit AP-Munition gegen Panzer und Befehlswagen aus.',
      post: 2, rm: 100, next: { ap: 'armed' },
    },
    armed: {
      prompt: 'Der Posten wählt automatisch AP gegen Panzer und Befehlswagen, normale Munition gegen Infanterie und Lkw.',
      post: 2, rm: 0, result: 'success', next: {},
    },
  },
}

export const wave: Drill = {
  description: 'Ein Späher mit gelbem Pfeil nähert sich der Fahne. Der hintere Trupp ist außerhalb der Reichweite von Posten 2.',
  actions: {
    start: { label: de.mode.ready, icon: 'resume', key: 'V' },
    pause: { label: de.mode.playing, icon: 'freeze', key: 'V' },
    resume: { label: de.mode.paused, icon: 'resume', key: 'V' },
    leader: { label: de.volley + ' · Späher', icon: 'home', pin: '1', key: 'I' },
    blocked: { label: de.volley + ' · Hinterer Trupp', pin: '2' },
  },
  steps: {
    start: {
      prompt: 'Der Posten ist bereit. Starte die Welle.',
      post: 2, next: { start: 'running' },
    },
    running: {
      prompt: 'Posten 2 feuert selbstständig. Pausiere, um die Spitze der Kolonne zu prüfen.',
      post: 2, next: { pause: 'paused' },
    },
    paused: {
      prompt: 'Der Späher mit dem gelben Pfeil zieht vorbei. Setze die Welle fort.',
      post: 2, next: { resume: 'aim' },
    },
    aim: {
      prompt: 'Klicke für eine kostenlose Salve auf die Spitze der Kolonne oder drücke I.',
      post: 2, next: { leader: 'held', blocked: 'tooFar' },
    },
    tooFar: {
      prompt: 'Der hintere Trupp ist zu weit weg. Die Salve bleibt bereit – wähle den Späher.',
      post: 2, next: { leader: 'held', blocked: 'tooFar' },
    },
    held: {
      prompt: 'Die kostenlose Salve stoppt den Späher vor dem Ziel und ist in fünf Sekunden wieder bereit.',
      post: 2, result: 'success', next: {},
    },
  },
}
