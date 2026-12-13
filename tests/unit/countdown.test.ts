/** @file Checks the last minute's synchronized steam, music and platform calls across clock changes. */

import { afterEach, expect, test, vi } from 'vitest'
import { mission } from '../../src/content/mission'
import { lines } from '../../src/content/voice'
import { countdown, stationCues } from '../../src/presentation/stationCues'
import { platformCue, scoreLevel } from '../../src/presentation/yardSound'
import { createRun, ticksPerSecond } from '../../src/simulation/run'
import { playback } from '../../src/ui/playback'

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const tickAt = (remaining: number) => (mission.departureSeconds - remaining) * ticksPerSecond

test('the vent, whistle and score build across short gaps before a quiet departure downbeat', () => {
  const run = createRun()
  let pressure = 0, level = 0
  for (const [remaining, effect] of [[45, 'steam'], [22, 'steam'], [15, 'whistle'], [5, 'steam']] as const) {
    const now = mission.departureSeconds - remaining
    expect(platformCue(now - .15, now)).toBe(effect)
    expect(platformCue(now, now + .15)).toBeNull()
    expect(platformCue(now - 8, now + .15)).toBeNull()
    run.tick = tickAt(remaining)
    const gain = scoreLevel(run, false, false)
    expect(gain).toBeGreaterThan(level)
    expect(scoreLevel(run, true, false)).toBeLessThan(gain)
    level = gain
    run.tick = tickAt(remaining === 5 ? 1 : remaining - 1)
    const cues = stationCues(run, 0, false)
    expect(cues.pressure).toBeGreaterThan(pressure)
    expect(stationCues(run, 0, true).pressure).toBe(0)
    pressure = cues.pressure
  }
  expect(scoreLevel(run, false, false)).toBe(0)
  expect(scoreLevel(run, false, true)).toBeGreaterThan(level)
})

test('the last call plays once at 3×, captions work muted, and a restored checkpoint stays quiet', () => {
  vi.useFakeTimers()
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('document', { createElement: () => ({}), addEventListener: vi.fn() })
  const play = vi.fn(async () => {})
  vi.stubGlobal('Audio', class {
    play = play
    pause = vi.fn()
    removeAttribute = vi.fn()
    load = vi.fn()
  })
  const spoken = { hidden: true, innerHTML: '' }
  const overlay = {
    querySelector: (id: string) => id === '#spoken' ? spoken : id === '#transmission' ? { querySelector: () => null } : null,
    append: vi.fn(), toggleAttribute: vi.fn(),
  } as unknown as HTMLElement
  const media = playback(overlay, vi.fn(), vi.fn())
  let run = createRun()
  const display = (remaining: number, captions = true) => {
    run.tick = tickAt(remaining)
    media.update(run, 50, true, captions)
  }
  display(61)
  display(60)
  expect(spoken.innerHTML).toContain(lines.lastMinute.text)
  expect(play).not.toHaveBeenCalled()
  vi.advanceTimersByTime(10_000)
  media.mute(false)
  display(30)
  expect(spoken.innerHTML).toContain(lines.signal.text)
  vi.advanceTimersByTime(7000)
  display(countdown.standBack, false)
  expect(spoken.hidden).toBe(true)
  display(countdown.standBack)
  expect(spoken.hidden).toBe(false)
  expect(spoken.innerHTML).toContain(lines.standBack.text)
  expect(play).toHaveBeenCalledTimes(2)
  run = createRun()
  display(countdown.standBack)
  expect(spoken.hidden).toBe(true)
  expect(media.speaking()).toBe(false)
  expect(play).toHaveBeenCalledTimes(2)
  expect(vi.getTimerCount()).toBe(0)
})
