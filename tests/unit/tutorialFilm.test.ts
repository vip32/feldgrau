/** @file Check chapter order, shared narration and the exact cuts from film to practice. */

import { expect, test } from 'vitest'
import { filmMs, films, lessonIds } from '../../src/content/tutorialFilms'
import { filmFrame } from '../../src/presentation/tutorialFilm'

test('the four quick-start lessons and six optional lessons each have a title and three lines', () => {
  expect(lessonIds).toEqual([
    'objective', 'placement', 'upgrades', 'wave',
    'supply', 'threats', 'repair', 'airDefense', 'strike', 'reserve',
  ])
  expect(Object.keys(films).sort()).toEqual([...lessonIds].sort())
  for (const id of lessonIds) {
    const { title, beats } = films[id]
    expect(title.trim()).not.toBe('')
    expect(beats).toHaveLength(3)
    for (const line of beats) expect(line.trim()).not.toBe('')
  }
})

test('the ten films share a fifteen-second clock including the leader', () => {
  expect(filmMs).toBe(15000)
  expect([0, 4999, 5000, 9999, 10000, 14999, 15000].map(t => filmFrame(t, false)?.beat ?? null))
    .toEqual([0, 0, 1, 1, 2, 2, null])
  for (const start of [0, 5000, 10000]) {
    expect(filmFrame(start, false)?.progress).toBe(0)
    expect(filmFrame(start + 1000, false)?.progress).toBeCloseTo(0.2)
    expect(filmFrame(start + 4999, false)?.progress).toBeCloseTo(0.9998)
  }
  expect(filmFrame(16000, false)).toBeNull()
})

test('reduced motion holds each final pose until the same cut', () => {
  expect(filmFrame(0, true)).toEqual({ beat: 0, progress: 1 })
  expect(filmFrame(6000, true)).toEqual({ beat: 1, progress: 1 })
  expect(filmFrame(10000, true)).toEqual({ beat: 2, progress: 1 })
  expect(filmFrame(15000, true)).toBeNull()
})
