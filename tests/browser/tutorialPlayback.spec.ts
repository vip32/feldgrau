/** @file Check real Web Audio playback, captions and silent fallback on the bunker projector. */

import { expect, test, type Page } from '@playwright/test'
import { films, lessonIds } from '../../src/content/tutorialFilms'
import { openIndex, pick } from './tutorialDriver'

test.use({ reducedMotion: 'no-preference', viewport: { width: 640, height: 360 } })

async function placement(page: Page) {
  await openIndex(page)
  // Step the film clock independently of the real download and audio device.
  await page.clock.install({ time: 0 })
  await page.clock.pauseAt(10000)
  const probe = await page.evaluateHandle(() => {
    const active = new Set<AudioBufferSourceNode>()
    const offsets: number[] = []
    const buffers = AudioBufferSourceNode.prototype
    buffers.start = new Proxy(buffers.start, {
      apply(start, source: AudioBufferSourceNode, args) {
        const result = Reflect.apply(start, source, args)
        if (!source.loop) offsets.push(args[1] ?? 0)
        active.add(source)
        source.addEventListener('ended', () => active.delete(source))
        return result
      },
    })
    return () => ({
      offsets,
      voices: [...active].filter(source => !source.loop).length,
      loops: [...active].filter(source => source.loop).length,
    })
  })
  const host = page.locator('#tutorial')
  await host.locator('[data-lesson="placement"]').click()
  await expect(host).toHaveAttribute('data-view', 'film')
  return { host, mix: () => probe.evaluate(read => read()), caption: host.locator('[data-film-caption]') }
}

test('only the selected lesson loads on unmute and caption changes leave the sound alone', async ({ page }) => {
  const requests: string[] = []
  const lesson = new RegExp(`/(${lessonIds.join('|')})(?:-[\\w-]+)?\\.mp3$`)
  page.on('request', request => {
    const match = lesson.exec(request.url())
    if (match) requests.push(match[1])
  })
  const { host, mix, caption } = await placement(page)
  await expect(caption).toHaveText(films.placement.beats[0])
  await page.clock.fastForward(6100)
  await expect(caption).toHaveText(films.placement.beats[1])
  expect(requests).toEqual([])
  expect(await mix()).toEqual({ voices: 0, loops: 0, offsets: [] })
  await page.keyboard.press('Shift+m')
  await expect.poll(mix).toEqual({ voices: 1, loops: 1, offsets: [6.1] })
  await page.keyboard.press('u')
  await expect(caption).toBeHidden()
  await host.locator('[data-film-subtitles]').click()
  await expect(caption).toBeVisible()
  expect(await mix()).toEqual({ voices: 1, loops: 1, offsets: [6.1] })
  expect(requests).toEqual(['placement'])
  const audio = host.locator('[data-film-audio]')
  await audio.click()
  await expect.poll(mix).toMatchObject({ voices: 0, loops: 0 })
  await page.clock.fastForward(4100)
  await expect(caption).toHaveText(films.placement.beats[2])
  await audio.click()
  await expect.poll(mix).toEqual({ voices: 1, loops: 1, offsets: [6.1, 10.2] })
  await page.clock.fastForward(4900)
  await expect(host).toHaveAttribute('data-view', 'practice')
  await expect.poll(mix).toMatchObject({ voices: 0, loops: 0 })
})

test('hiding pauses the film until manual resume from the same time', async ({ page }) => {
  const { host, mix, caption } = await placement(page)
  const visibility = (hidden: boolean) => page.evaluate(hidden => {
    Object.defineProperties(document, {
      hidden: { configurable: true, value: hidden },
      visibilityState: { configurable: true, value: hidden ? 'hidden' : 'visible' },
    })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
  await page.keyboard.press('Shift+m')
  await expect.poll(mix).toEqual({ voices: 1, loops: 1, offsets: [0] })
  await page.clock.fastForward(3200)
  await visibility(true)
  await expect.poll(mix).toMatchObject({ voices: 0, loops: 0 })
  await page.clock.fastForward(20000)
  await visibility(false)
  await page.clock.fastForward(6000)
  await expect(host).toHaveAttribute('data-paused', 'true')
  await expect(caption).toHaveText(films.placement.beats[0])
  expect(await mix()).toEqual({ voices: 0, loops: 0, offsets: [0] })
  await host.locator('[data-film-pause]').click()
  await expect.poll(mix).toEqual({ voices: 1, loops: 1, offsets: [0, 3.2] })
  await page.clock.fastForward(2000)
  await expect(caption).toHaveText(films.placement.beats[1])
  await host.locator('[data-film-pause]').click()
  await expect.poll(mix).toMatchObject({ voices: 0, loops: 0 })
})

test('a failed download leaves the transcript and a full silent exercise available', async ({ page }) => {
  await page.route(/\/placement(?:-[\w-]+)?\.mp3$/, route => route.fulfill({ status: 404 }))
  const { host, mix, caption } = await placement(page)
  await page.keyboard.press('u')
  await page.keyboard.press('Shift+m')
  await expect(host.locator('[data-film-error]')).toBeVisible()
  await expect(caption).toBeHidden()
  const transcript = host.locator('[data-film-transcript]')
  await transcript.locator('summary').click()
  for (const line of films.placement.beats) await expect(transcript.getByText(line)).toBeVisible()
  await transcript.locator('summary').click()
  await page.clock.fastForward(5500)
  await expect(host).toHaveAttribute('data-beat', '1')
  await page.clock.fastForward(9600)
  await expect(host).toHaveAttribute('data-view', 'practice')
  await pick(page, 'build', 'right', 'confirm')
  await expect(host).toHaveAttribute('data-result', 'success')
  expect(await mix()).toEqual({ voices: 0, loops: 0, offsets: [] })
})

test('a refused device restores mute and leaves practice accessible', async ({ page }) => {
  const { host } = await placement(page)
  await page.evaluate(() => { Object.defineProperty(window, 'AudioContext', { value: undefined }) })
  const audio = host.locator('[data-film-audio]')
  await audio.click()
  await expect(host.locator('[data-film-error]')).toBeVisible()
  await expect(audio).toHaveAttribute('aria-pressed', 'false')
  await host.locator('[data-skip-film]').click()
  await expect(host).toHaveAttribute('data-view', 'practice')
})

test('rapid replay and skip leave one voice and one caption on the next visit', async ({ page }) => {
  const { host, mix, caption } = await placement(page)
  await page.keyboard.press('Shift+m')
  await expect.poll(mix).toEqual({ voices: 1, loops: 1, offsets: [0] })
  await page.clock.fastForward(5700)
  await host.locator('[data-film-replay]').click()
  await expect(caption).toHaveText(films.placement.beats[0])
  await expect.poll(mix).toEqual({ voices: 1, loops: 1, offsets: [0, 0] })
  // Replay and skip in a single task before the new download can resolve.
  await host.evaluate(node => {
    node.querySelector<HTMLButtonElement>('[data-film-replay]')!.click()
    node.querySelector<HTMLButtonElement>('[data-skip-film]')!.click()
  })
  await expect(host).toHaveAttribute('data-view', 'practice')
  await expect.poll(mix).toMatchObject({ voices: 0, loops: 0 })
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-object="projector"]')).toBeFocused()
  await page.keyboard.press('8')
  await host.locator('[data-lesson="objective"]').click()
  await expect(caption).toHaveText([films.objective.beats[0]])
  await expect.poll(mix).toEqual({ voices: 1, loops: 1, offsets: [0, 0, 0] })
  await page.keyboard.press('Escape')
  await expect.poll(mix).toMatchObject({ voices: 0, loops: 0 })
})
