/** @file German instructions for the air warning, fixed Stuka target and mobile reserve. */

import { de } from './de'
import type { Drill } from './tutorialPractice'

const point = ' · 1 ' + de.pointUnit
export const basicPost = 'Ohne Ausbau'

export const airDefense: Drill = {
  description: 'Zwei Flugzeuge greifen an. Außenposten 1 ist intakt und noch nicht ausgebaut. Posten 2 hat Schnellfeuer.',
  actions: {
    upgrade: { label: de.upgrade, icon: 'upgrade', key: 'X' },
    post: { label: 'Außenposten 1 · ' + basicPost, pin: '1' },
    rapid: { label: 'Posten 2 · ' + de.capacity, pin: '2' },
    aa: { label: de.aa + ' · 200 ' + de.currency },
    blackout: { label: de.blackout + point, key: 'O' },
    wait: { label: 'Abwarten' },
  },
  steps: {
    start: {
      prompt: 'Fliegeralarm! Öffne „Ausbau“, um vor dem Angriff eine Flak aufzustellen.',
      rm: 200, points: 1, next: { upgrade: 'select' },
    },
    select: {
      prompt: 'Wähle einen intakten Außenposten ohne Spezialisierung.',
      rm: 200, points: 1, next: { post: 'role', rapid: 'locked' },
    },
    locked: {
      prompt: 'Posten 2 hat bereits Schnellfeuer. Wähle den Außenposten ohne Ausbau.',
      rm: 200, points: 1, post: 2, next: { post: 'role' },
    },
    role: {
      prompt: 'Stelle Flak auf. Sie deckt ein Ziel pro Angriff und verzichtet dauerhaft auf Bodenfeuer.',
      rm: 200, points: 1, post: 1, next: { aa: 'covered', rapid: 'locked' },
    },
    covered: {
      prompt: 'Die Flak schützt Posten 1. Verkürze den Ausfall von Posten 2 vor dem Einschlag.',
      rm: 0, points: 1, next: { blackout: 'short', wait: 'long' },
    },
    short: {
      prompt: 'Die Flak fängt den ersten Angriff ab, die Verdunkelung kürzt den Ausfall von 6 auf 2 Sekunden.',
      rm: 0, points: 0, result: 'success', next: {},
    },
    long: {
      prompt: 'Posten 2 fällt für 6 Sekunden aus. Ordne beim nächsten Alarm rechtzeitig Verdunkelung an.',
      rm: 0, points: 1, result: 'retry', next: {},
    },
  },
}

const targets = {
  currentCluster: 'aimCluster', projectedCluster: 'aimCluster',
  currentSingle: 'aimSingle', projectedSingle: 'aimSingle',
  cancel: 'start',
}

export const strike: Drill = {
  description: 'Oben rücken zwei Trupps mit einem Panzer vor. Unten steht ein einzelner Trupp im Feuer eines Bodenpostens.',
  actions: {
    strike: { label: de.air, icon: 'flight', key: 'K' },
    currentCluster: { label: 'Gruppe A · Jetzt', pin: 'A' },
    projectedCluster: { label: 'Gruppe A · In 2 Sekunden', pin: 'A' },
    currentSingle: { label: 'Einzeltrupp B · Jetzt', pin: 'B' },
    projectedSingle: { label: 'Einzeltrupp B · In 2 Sekunden', pin: 'B' },
    launch: { label: de.launch + point },
    cancel: { label: de.cancel },
  },
  steps: {
    start: {
      prompt: 'Rufe die Stukas. Die Trupps marschieren bis zum Einschlag noch 2 Sekunden weiter.',
      points: 1, next: { strike: 'aimCluster' },
    },
    aimCluster: {
      prompt: 'Gruppe A · Kreis jetzt, Raute in 2 Sek. Klick oder Pfeiltasten zum Wechseln, Enter bestätigt.',
      points: 1, next: { launch: 'hit', ...targets },
    },
    aimSingle: {
      prompt: 'Einzeltrupp B unter Beschuss. Der Einschlag bleibt auf der Raute. Bestätigen oder Ziel wechseln?',
      points: 1, next: { launch: 'miss', ...targets },
    },
    hit: {
      prompt: 'Treffer nach 2 Sekunden! Der Panzer fährt weiter, kann aber 3 Sekunden lang nicht feuern.',
      points: 0, result: 'success', next: {},
    },
    miss: {
      prompt: 'Der Posten hat B schon gestoppt. Die Bomben fallen ins Leere. Ziele auf die Gruppe bei A.',
      points: 0, result: 'retry', next: {},
    },
  },
}

export const reserve: Drill = {
  description: 'Die mobile Reserve steht bei Posten 1 an der unteren Straße. Oben bleibt Platz 2 frei. Unten rückt eine Kolonne an.',
  actions: {
    request: { label: de.request, icon: 'request', key: 'L' },
    gap: { label: 'Platz 2 · Obere Straße', pin: '2' },
    move: { label: de.move + ' · 0 ' + de.currency },
    arrive: { label: '4 Sekunden später', icon: 'right' },
    priority: { label: de.priority + point, icon: 'command' },
  },
  steps: {
    start: {
      prompt: 'Die mobile Reserve ist bei Posten 1 eingetroffen. Öffne „Anfordern“.',
      rm: 0, points: 1, next: { request: 'sites' },
    },
    sites: {
      prompt: 'Wähle den freien Platz an der offenen Straße. Die Reserve braucht dort keinen Außenposten.',
      rm: 0, points: 1, next: { gap: 'target' },
    },
    target: {
      prompt: 'Verlege die Reserve zu Platz 2. Nach der ersten Ankunft ist jeder Standortwechsel kostenlos.',
      rm: 0, points: 1, next: { move: 'moving' },
    },
    moving: {
      prompt: 'Während der Fahrt feuert die Reserve nicht. Springe zur Ankunft.',
      rm: 0, points: 1, next: { arrive: 'arrived' },
    },
    arrived: {
      prompt: 'Die Reserve feuert oben von selbst. Unten drängt die Kolonne nach. Öffne „Anfordern“ erneut.',
      rm: 0, points: 1, next: { request: 'orders' },
    },
    orders: {
      prompt: 'Gib einen Eilauftrag für die Bodenposten. Die Dauer hängt vom Einsatz ab.',
      rm: 0, points: 1, next: { priority: 'boosted' },
    },
    boosted: {
      prompt: 'Bodenposten feuern kurzzeitig doppelt so oft. Der Takt der Reserve bleibt gleich.',
      rm: 0, points: 0, result: 'success', next: {},
    },
  },
}
