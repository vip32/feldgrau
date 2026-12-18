/** @file German practice orders for supply and repairs, plus a question about capture. */

import { de } from './de'
import { refinement } from './refinement'
import type { Drill } from './tutorialPractice'

export const armorLabel = 'AP'

export const supply: Drill = {
  description: 'Ein Lkw wartet mit Nachschub. In der Kasse liegen 150 RM. Ein Kommandopunkt ist frei.',
  actions: {
    request: { label: de.request, icon: 'request', key: 'L' },
    delivery: { label: de.delivery + ' · 150 ' + de.currency, icon: 'coins' },
    priority: { label: de.priority + ' · 1 ' + de.pointUnit, icon: 'command' },
    arrival: { label: 'Bis zur Ankunft vorspulen', icon: 'right' },
  },
  steps: {
    start: {
      prompt: 'Hier gibt es Nachschub. Öffne „Anfordern“.',
      rm: 150, points: 1, next: { request: 'orders' },
    },
    orders: {
      prompt: 'Buche die Lieferung und spare den Kommandopunkt.',
      rm: 150, points: 1, next: { delivery: 'transit', priority: 'spent' },
    },
    spent: {
      prompt: 'Der Eilauftrag kostet den letzten Punkt. Die Lieferung bleibt offen.',
      rm: 150, points: 0, result: 'retry', next: {},
    },
    transit: {
      prompt: '150 RM bezahlt. Die Fracht ist unterwegs. Springe zur Ankunft.',
      rm: 0, points: 1, next: { arrival: 'delivered' },
    },
    delivered: {
      prompt: 'Erst bei Ankunft erhältst du 350 RM. Der Kommandopunkt bleibt frei.',
      rm: 350, points: 1, result: 'success', next: {},
    },
  },
}

export const threats: Drill = {
  description: 'Der Lkw setzt Trupps ab. Der Befehlswagen führt Infanterie. Am Ziel schließt sich ein Ring um den Panzer.',
  actions: {
    truck: { label: 'A · ' + de.truck, pin: 'A' },
    infantry: { label: 'B · ' + de.line, pin: 'B' },
    car: { label: 'C · ' + de.car, pin: 'C' },
    tank: { label: 'D · ' + de.tank, pin: 'D' },
  },
  steps: {
    start: {
      prompt: 'Achte auf den Ring am Ziel. Wer besetzt es? A · Lkw, B · Infanterie, C · Befehlswagen oder D · Panzer?',
      next: { truck: 'unloading', infantry: 'marching', car: 'escorting', tank: 'stopped' },
    },
    unloading: {
      prompt: 'Der Lkw setzt Trupps ab. Der Ring am Ziel schließt sich weiter.',
      result: 'retry', next: {},
    },
    marching: {
      prompt: 'Die Infanterie versucht durchzubrechen. Achte auf den Ring am Ziel.',
      result: 'retry', next: {},
    },
    escorting: {
      prompt: 'Der Befehlswagen verstärkt seine Begleitung. Der Ring am Ziel wächst weiter.',
      result: 'retry', next: {},
    },
    stopped: {
      prompt: 'Der Posten wählt den Panzer von selbst und stoppt die Besetzung mit AP-Munition.',
      result: 'success', next: {},
    },
  },
}

export const repair: Drill = {
  description: 'Gegenfeuer setzt beide Posten unter Druck. Bei Posten 1 läuft die Uhr ab, bei Posten 2 bleibt ein Ausrufezeichen.',
  actions: {
    upgrade: { label: de.upgrade, icon: 'upgrade', key: 'X' },
    recovering: { label: 'Posten 1 · ' + de.back, pin: '1' },
    damaged: { label: 'Posten 2 · ' + refinement.damaged, pin: '2' },
    repair: { label: de.repair + ' · 50 ' + de.currency, icon: 'upgrade' },
  },
  steps: {
    start: {
      prompt: 'Ab „Soldat“ kann Gegenfeuer bleibende Schäden anrichten. Öffne „Ausbau“.',
      rm: 50, next: { upgrade: 'inspect' },
    },
    inspect: {
      prompt: 'Ein kurzer Ausfall endet von selbst. Welcher Posten bleibt beschädigt?',
      rm: 50, next: { recovering: 'ready', damaged: 'slowed' },
    },
    ready: {
      prompt: 'Posten 1 feuert nach der Pause wieder normal. Das kostet nichts.',
      post: 1, rm: 50, result: 'retry', next: {},
    },
    slowed: {
      prompt: 'Das Ausrufezeichen meldet einen Schaden. Repariere Posten 2, damit er wieder schneller lädt.',
      post: 2, rm: 50, next: { repair: 'restored' },
    },
    restored: {
      prompt: 'Wieder volle Feuerrate. Auf „Veteran“ droht ohne Reparatur der Verlust der Besatzung. Ersatz kostet mehr.',
      post: 2, rm: 0, result: 'success', next: {},
    },
  },
}
