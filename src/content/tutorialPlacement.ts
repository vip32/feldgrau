/** @file A placement exercise with equal costs and unequal fields of fire. */

import { de } from './de'
import type { Drill } from './tutorialPractice'

export const placement: Drill = {
  description: 'Zwei freie Bauplätze liegen gleich weit vom Trupp entfernt. Zwischen Platz 1 und der Straße steht eine Mauer.',
  actions: {
    build: { label: de.build, icon: 'build', key: 'Z' },
    left: { label: 'Platz 1', pin: '1' },
    right: { label: 'Platz 2', pin: '2' },
    confirm: { label: de.newSite + ' · 250 ' + de.currency, icon: 'build' },
  },
  steps: {
    start: {
      prompt: 'Öffne „Bauen“. Du kannst Gebäude beziehen oder auf freien Plätzen Außenposten errichten.',
      rm: 250, next: { build: 'preview' },
    },
    preview: {
      prompt: 'Beide Plätze reichen bis zum Trupp. Prüfe das Schussfeld eines Platzes.',
      rm: 250, next: { left: 'left', right: 'right' },
    },
    left: {
      prompt: 'Platz 1 · Die Sichtlinie endet an der Mauer. Bauen oder den Platz wechseln?',
      rm: 250, next: { right: 'right', confirm: 'blocked' },
    },
    right: {
      prompt: 'Platz 2 · Die Sichtlinie reicht bis zum Trupp. Bauen oder den Platz wechseln?',
      rm: 250, next: { left: 'left', confirm: 'clear' },
    },
    blocked: {
      prompt: 'Posten 1 ist besetzt, aber die Mauer versperrt der Besatzung die Sicht auf den Trupp.',
      rm: 0, post: 1, result: 'retry', next: {},
    },
    clear: {
      prompt: 'Posten 2 eröffnet von selbst das Feuer, weil Reichweite und Sicht stimmen.',
      rm: 0, post: 2, result: 'success', next: {},
    },
  },
}
