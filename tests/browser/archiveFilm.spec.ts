/** @file Check station film entry, captions, replay and cancellation on the built archive. */

import { expect, test, type Page, type Request } from '@playwright/test'
import type { ArchiveId } from '../../src/content/archive'
import { films } from '../../src/content/archiveFilms'
import { deployFresh } from './stationDriver'

const key = 'feldgrau.stalingrad.units'
const caption = '#archive[data-view="film"] .legend p'
const replay = '#archive[data-view="desk"] [data-film]'
const skip = '#archive[data-view="film"] [data-skip]'

test.use({ reducedMotion: 'no-preference', viewport: { width: 640, height: 360 } })

async function title(page: Page, id: ArchiveId) {
  await page.addInitScript(({ key, id }) => {
    localStorage.setItem(key, JSON.stringify({ version: 1, discovered: [id], read: [], viewed: [] }))
  }, { key, id })
  await page.goto('./#yard')
}

async function room(page: Page, id: ArchiveId, sound = false) {
  await title(page, id)
  if (sound) {
    await page.locator('[data-entry="sound"]').click()
    await expect(page.locator('[data-entry="sound"]')).toHaveAttribute('aria-pressed', 'true')
    await page.locator('[data-entry="captions"]').click()
    await expect(page.locator('[data-entry="captions"]')).toHaveAttribute('aria-pressed', 'false')
  }
  await page.locator('[data-entry="bunker"]').click()
  await expect(page.locator('#bunker .room')).toBeVisible()
}

function record(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key)!), key)
}

test('discovery and focus wait for Enter, then all three captions play once while muted', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => { if (/\/stuka(?:-[\w-]+)?\.mp3$/.test(request.url())) requests.push(request.url()) })
  await page.goto('./#yard')
  await deployFresh(page)
  await page.keyboard.press('F2')
  await expect(page.locator('#bunker .room')).toBeVisible()
  await page.keyboard.press('9')
  const file = page.locator('#archive [data-file="stuka"]')
  await expect(file).toBeFocused()
  await expect(page.locator('#archive')).toHaveAttribute('data-view', 'index')
  expect(await record(page)).toMatchObject({ discovered: ['stuka'], read: [], viewed: [] })
  // A slow renderer can advance a whole shot between two Playwright calls.
  // Start collecting visible captions in the page before the film can start.
  const projection = await page.locator('#archive .legend p').evaluateHandle((line, key) => {
    const beats: string[] = []
    let first: unknown
    const observer = new MutationObserver(() => {
      if (!line.textContent || !line.checkVisibility({ visibilityProperty: true })) return
      if (!beats.length) first = JSON.parse(localStorage.getItem(key)!)
      beats.push(line.textContent)
    })
    observer.observe(line, { childList: true })
    return () => {
      observer.disconnect()
      return { beats, first }
    }
  }, key)
  await file.press('Enter')
  await expect(page.locator(replay)).toBeVisible()
  const { beats, first } = await projection.evaluate(finish => finish())
  expect(beats).toEqual(films.stuka.beats)
  expect(first).toMatchObject({ read: ['stuka'], viewed: [] })
  expect((await record(page)).viewed).toEqual(['stuka'])
  await page.locator('#archive [data-index]').click()
  await expect(file).toBeFocused()
  await file.press('Enter')
  await expect(page.locator('#archive .stage')).toHaveAttribute('data-state', 'ready')
  await expect(page.locator(replay)).toBeVisible()
  expect(requests).toEqual([])
})

test('Escape skips to inspection before returning to the same scrolled briefing link', async ({ page }) => {
  await title(page, 'flight')
  await deployFresh(page)
  await page.keyboard.press('b')
  const briefing = page.locator('#briefing')
  await briefing.locator('[data-section="threats"] summary').click()
  const link = briefing.locator('[data-archive="flight"]')
  await link.scrollIntoViewIfNeeded()
  const scroll = await briefing.evaluate(node => node.scrollTop)
  expect(scroll).toBeGreaterThan(0)
  await link.click()
  await expect(page.locator(caption)).toHaveText(films.flight.beats[0])
  await page.keyboard.press('Escape')
  await expect(page.locator('#archive')).toHaveAttribute('data-view', 'desk', { timeout: 3000 })
  expect((await record(page)).viewed).toEqual(['flight'])
  await page.keyboard.press('Escape')
  await expect(page.locator('#archive')).toBeHidden()
  await expect(link).toBeFocused()
  expect(await briefing.evaluate(node => node.scrollTop)).toBe(scroll)
})

test('reduced motion starts at the transcript and ordered stills restore the inspected crew', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await room(page, 'tower')
  const mix = await observeMix(page)
  await page.keyboard.press('9')
  await page.locator('#archive [data-file="crew"]').click()
  const stage = page.locator('#archive .stage')
  await expect(page.locator(replay)).toBeVisible()
  const transcript = page.locator('#archive [data-transcript]')
  for (const beat of films.tower.beats) await expect(transcript).toContainText(beat)
  expect(await record(page)).toMatchObject({ read: ['tower'], viewed: [] })
  await page.locator('#archive [data-configuration]').selectOption('capacity-mastered')
  await page.locator('#archive [data-member="2"]').click()
  await expect(stage).toHaveAttribute('data-portrait', '2')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('+')
  await expect(stage).not.toHaveAttribute('data-zoom', '1')
  const pose = () => stage.evaluate(node => {
    const d = (node as HTMLElement).dataset
    return [d.variant, d.portrait, d.yaw, d.elevation, d.zoom]
  })
  const before = await pose()
  await page.locator(replay).click()
  for (const [i, beat] of films.tower.beats.entries()) {
    if (i) await page.locator('#archive [data-next]').click()
    await expect(page.locator(caption)).toHaveText(beat)
    await expect(page.locator(caption)).toBeInViewport()
    if (!i) await page.keyboard.press('Shift+m')
  }
  await expect.poll(mix).toMatchObject({ voices: 0, sources: 1 })
  await page.locator(skip).click()
  await expect(page.locator(replay)).toBeVisible()
  await expect(stage).toHaveAttribute('data-state', 'ready')
  await expect.poll(pose).toEqual(before)
})

// Observe the real, detached narrator and Web Audio sources after entry to the quiet bunker.
async function observeMix(page: Page, trackOffsets = false) {
  const probe = await page.evaluateHandle(trackOffsets => {
    const voices = new Set<HTMLMediaElement>()
    const sources = new Set<AudioBufferSourceNode>()
    const narration: number[] = [], music: number[] = []
    const media = HTMLMediaElement.prototype
    media.play = new Proxy(media.play, {
      apply(play, voice: HTMLMediaElement, args) {
        if (!voices.has(voice)) voice.addEventListener('playing', () => narration.push(voice.currentTime))
        voices.add(voice)
        return Reflect.apply(play, voice, args)
      },
    })
    const buffers = AudioBufferSourceNode.prototype
    buffers.start = new Proxy(buffers.start, {
      apply(start, source: AudioBufferSourceNode, args) {
        if (!source.loop) music.push(args[1] ?? 0)
        source.addEventListener('ended', () => sources.delete(source))
        sources.add(source)
        return Reflect.apply(start, source, args)
      },
    })
    return () => ({
      ...(trackOffsets ? { narration, music } : {}),
      starts: narration.length, voices: voices.size,
      // Closing a context can stop its render thread before it dispatches the final ended event.
      sources: [...sources].filter(source => source.context.state !== 'closed').length,
      playing: [...voices].filter(v => !v.paused && !v.muted && v.volume > 0).map(v => v.currentSrc),
    })
  }, trackOffsets)
  return () => probe.evaluate(read => read())
}

test('unmuting joins the current shot once and subtitle changes leave both tracks alone', async ({ page }) => {
  await room(page, 'truck')
  const mix = await observeMix(page, true)
  await page.keyboard.press('9')
  await page.keyboard.press('Enter')
  await expect(page.locator(caption)).toHaveText(films.truck.beats[1])
  expect(await mix()).toMatchObject({ starts: 0, sources: 0 })
  for (const count of [1, 2]) {
    await page.keyboard.press('Shift+m')
    await expect.poll(mix, { timeout: 2000 }).toMatchObject({ starts: count, voices: 1, sources: 2 })
    await page.keyboard.press('u')
    const { narration = [], music = [] } = await mix()
    expect(narration).toHaveLength(count)
    expect(narration[count - 1]).toBeGreaterThanOrEqual(3)
    expect(music).toHaveLength(count)
    expect(Math.abs(music[count - 1] - narration[count - 1])).toBeLessThan(.25)
    await page.keyboard.press('Shift+m')
    await expect.poll(mix).toMatchObject({ starts: count, sources: 0, playing: [] })
  }
})

test('a stream that cannot seek keeps the transcript available instead of restarting narration', async ({ page }) => {
  await room(page, 'truck')
  const mix = await observeMix(page)
  await page.route(/\/truck(?:-[\w-]+)?\.mp3$/, route => route.fulfill({ path: 'src/voices/units/truck.mp3' }))
  await page.keyboard.press('9')
  await page.keyboard.press('Enter')
  await expect(page.locator(caption)).toHaveText(films.truck.beats[1])
  await page.keyboard.press('Shift+m')
  await expect(page.locator('#archive [data-film-error]')).toBeVisible({ timeout: 2000 })
  expect(await mix()).toMatchObject({ starts: 0, playing: [] })
  await page.locator(skip).click()
  await expect(page.locator('#archive [data-transcript]')).toHaveAttribute('open', '')
})

test('audible replay respects disabled subtitles and hiding the tab cuts speech, cue and room', async ({ page }) => {
  await room(page, 'truck', true)
  const mix = await observeMix(page)
  const playing = [expect.stringMatching(/\/truck(?:-[\w-]+)?\.mp3$/)]
  await page.keyboard.press('9')
  const truck = page.locator('#archive [data-file="truck"]')
  await truck.hover()
  await expect(truck).toBeFocused()
  expect(await mix()).toMatchObject({ starts: 0, voices: 0 })
  await truck.press('Enter')
  await expect.poll(mix).toEqual({ starts: 1, voices: 1, sources: 2, playing })
  await expect(page.locator(caption)).toBeHidden()
  await page.locator(skip).click()
  await expect.poll(mix, { timeout: 2000 }).toEqual({ starts: 1, voices: 1, sources: 1, playing: [] })
  await page.locator(replay).click()
  await expect.poll(mix).toEqual({ starts: 2, voices: 1, sources: 2, playing })
  const visibility = (hidden: boolean) => page.evaluate(hidden => {
    Object.defineProperties(document, {
      hidden: { configurable: true, value: hidden },
      visibilityState: { configurable: true, value: hidden ? 'hidden' : 'visible' },
    })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await visibility(true)
  await expect.poll(mix, { timeout: 2000 }).toEqual({ starts: 2, voices: 1, sources: 0, playing: [] })
  await visibility(false)
  await expect(page.locator(replay)).toBeVisible()
  await expect(page.locator(caption)).toBeHidden()
  await expect.poll(mix).toEqual({ starts: 2, voices: 1, sources: 1, playing: [] })
})

test('a missing recording leaves the silent film usable and retry starts a fresh narration', async ({ page }) => {
  await room(page, 'truck', true)
  const mix = await observeMix(page)
  await page.route(/\/truck(?:-[\w-]+)?\.mp3$/, route => route.fulfill({ status: 404 }), { times: 1 })
  await page.keyboard.press('9')
  await page.keyboard.press('Enter')
  await expect(page.locator('#archive [data-film-error]')).toBeVisible()
  await expect(page.locator(skip)).toBeInViewport()
  await page.locator('#archive [data-film-retry]').click()
  await expect.poll(mix).toMatchObject({ starts: 1, voices: 1, sources: 2 })
  await expect(page.locator('#archive [data-film-error]')).toBeHidden()
  await page.keyboard.press('u')
  await expect(page.locator(caption)).toBeVisible()
  await page.keyboard.press('Shift+m')
  await expect.poll(mix).toMatchObject({ starts: 1, sources: 0, playing: [] })
  await page.locator(skip).click()
  await expect(page.locator(replay)).toBeVisible()
})

test('switching files cancels the narrator and closing releases the room', async ({ page }) => {
  await page.addInitScript(key => {
    localStorage.setItem(key, JSON.stringify({ version: 1, discovered: ['line', 'truck'], read: [], viewed: ['line'] }))
  }, key)
  await page.goto('./#yard')
  await page.locator('[data-entry="sound"]').click()
  await expect(page.locator('[data-entry="sound"]')).toHaveAttribute('aria-pressed', 'true')
  await page.locator('[data-entry="bunker"]').click()
  const mix = await observeMix(page)
  await page.keyboard.press('9')
  const truck = page.locator('#archive [data-file="truck"]')
  await expect(truck).toBeFocused()
  // Hold the first shot while Chromium decodes the real clip. This checks cancellation
  // independently of the film's 500 ms startup deadline on a busy software renderer.
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(10000)
  await truck.press('Enter')
  await expect.poll(async () => {
    await page.clock.fastForward(40)
    return page.locator(caption).textContent()
  }, { intervals: [50] }).toBe(films.truck.beats[0])
  const playing = [expect.stringMatching(/\/truck(?:-[\w-]+)?\.mp3$/)]
  await expect.poll(mix).toMatchObject({ starts: 1, sources: 2, playing })
  await page.clock.resume()
  await page.locator('#archive [data-file="line"]').click()
  await expect.poll(mix).toMatchObject({ starts: 1, sources: 1, playing: [] })
  await expect(page.locator(replay)).toBeVisible()
  expect((await record(page)).viewed).toEqual(['line'])
  const members = page.locator('#archive [data-member]')
  await expect(members).toHaveCount(6)
  await page.locator('#archive [data-close]').click()
  await expect.poll(mix).toMatchObject({ starts: 1, sources: 0, playing: [] })
  await expect(members).toHaveCount(0, { timeout: 1000 })
})

test('the phone projector holds its framing across short and long lines', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await room(page, 'outpost')
  await page.keyboard.press('9')
  await page.keyboard.press('Enter')
  await page.locator(replay).click()
  const screen = page.locator('#archive .mount')
  const heights: number[] = []
  for (const [i, beat] of films.outpost.beats.entries()) {
    if (i) await page.locator('#archive [data-next]').click()
    await expect(page.locator(caption)).toHaveText(beat)
    await expect(page.locator(caption)).toBeInViewport({ ratio: 1 })
    await expect(page.locator(skip)).toBeInViewport({ ratio: 1 })
    heights.push(await screen.evaluate(el => el.clientHeight))
  }
  expect(heights[0]).toBeGreaterThan(0)
  expect(new Set(heights).size).toBe(1)
})

test('a late recording cannot start after closing during download', async ({ page }) => {
  await room(page, 'truck', true)
  const mix = await observeMix(page)
  const clip = /\/truck(?:-[\w-]+)?\.mp3$/
  let release!: () => void
  const pause = new Promise<void>(resolve => { release = resolve })
  await page.route(clip, async route => {
    await pause
    await route.continue()
  })
  const requested = page.waitForRequest(clip)
  const finished = new Promise<void>(resolve => {
    const check = (request: Request) => { if (clip.test(request.url())) resolve() }
    page.on('requestfailed', check)
    page.on('requestfinished', check)
  })
  await page.keyboard.press('9')
  await page.keyboard.press('Enter')
  try {
    await requested
    // Close in the same browser task as the check so the startup timeout cannot win between them.
    const pending = await page.evaluate(() => {
      const waiting = document.querySelector<HTMLElement>('#archive [data-film-error]')!.hidden
      document.querySelector<HTMLButtonElement>('#archive [data-close]')!.click()
      return waiting
    })
    expect(pending).toBe(true)
  } finally { release() }
  await finished
  await expect(page.locator('#archive')).toBeHidden()
  expect(await mix()).toMatchObject({ starts: 0, voices: 0, sources: 0, playing: [] })
  expect((await record(page)).viewed).toEqual([])
})

test('natural completion reports a failed write and still remembers the film in memory', async ({ page }) => {
  await room(page, 'truck')
  await page.keyboard.press('9')
  await page.keyboard.press('Enter')
  await expect(page.locator(caption)).toHaveText(films.truck.beats[0])
  await page.evaluate(() => {
    Storage.prototype.setItem = () => { throw new DOMException('Storage full', 'QuotaExceededError') }
  })
  await expect(page.locator(replay)).toBeVisible()
  await expect(page.locator('#archive > [role="status"]')).toBeVisible({ timeout: 1000 })
  await page.locator('#archive [data-index]').click()
  await page.locator('#archive [data-file="truck"]').press('Enter')
  await expect(page.locator(replay)).toBeVisible({ timeout: 1000 })
})
