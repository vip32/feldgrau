/** @file Checks the Stalingrad opening, chapter dossier and routes to the playable yard. */

import { expect, test, type Page } from '@playwright/test'
import { de } from '../../src/content/de'
import { dossierText } from '../../src/content/dossier'
import { mission } from '../../src/content/mission'
import { openingText } from '../../src/content/opening'
import { clock } from '../../src/ui/mission'
import { deployFresh, yardState } from './stationDriver'

const slot = 'feldgrau.stalingrad.checkpoint'
const bunker = '#opening [data-entry="bunker"]'
const table = '#bunker [data-object="table"]'
const deploy = '#deployment [data-deploy]'
const film = '#opening[data-stage="film"]'

async function openTitle(page: Page) {
  await page.goto('./')
  await expect(page.locator('#opening')).toHaveAttribute('data-stage', 'title')
  await expect(page.locator('#opening')).toBeVisible()
  await expect(page.locator(bunker)).toBeFocused()
}

async function expectSetup(page: Page) {
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
  await expect(page.locator('#yard')).toBeFocused()
  await expect(page.locator('#opening, #deployment')).toHaveCount(0)
  await expect(page.locator('#dossier')).toBeHidden()
  await expect(page.locator('#briefing')).toBeHidden()
  await expect(page.locator('#elapsed')).toHaveText('00:00')
  await expect(page.locator('#money')).toHaveText(mission.budget.rm + ' ' + de.currency)
  await expect(page.locator('#points')).toHaveText(mission.budget.commandPoints + ' ' + de.pointUnit)
}

test.describe('train opening', () => {
  // Limit the WebGL workload on software renderers.
  test.use({ reducedMotion: 'no-preference', viewport: { width: 640, height: 360 } })

  test('the untouched station is still the current attempt', async ({ page }) => {
    await page.goto('./#yard')
    const resume = page.locator('#opening [data-entry="continue"]')
    await expect(page.locator(bunker)).toBeFocused()
    await expect(page.locator('#opening nav button')).toHaveCount(1)
    await page.keyboard.press('Escape')
    await expect(page.locator(bunker)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator(table)).toBeFocused()
    await page.keyboard.press('1')
    await expect(page.locator('#deployment')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator(table)).toBeFocused()
    await page.locator(table).click()
    await page.locator(deploy).click()
    await expect(page.locator('#opening')).toHaveAttribute('data-stage', 'film')
    await page.keyboard.press('Escape')
    await expect(page.locator('#yard')).toBeFocused({ timeout: 3_000 })
    await expectSetup(page)
    await page.keyboard.press('F2')
    await expect(page.locator(table)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(resume).toBeFocused()
    await expect(resume.locator('time')).toHaveText('00:00')
    await expect(page.locator('#opening nav button')).toHaveCount(2)
    await resume.click()
    await expect(page.locator('#yard')).toBeFocused()
    await expect(page.locator('#deployment, #opening[data-stage="film"]')).toHaveCount(0)
    await expectSetup(page)
  })

  test('clicking the artwork keeps title shortcuts and film skip active', async ({ page }) => {
    await openTitle(page)
    await page.mouse.click(320, 180)
    await page.keyboard.press('u')
    await expect(page.locator('[data-entry="captions"]')).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press(',')
    await expect(page.locator('#settings')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.locator(bunker).click()
    await page.locator(table).click()
    await page.locator(deploy).click()
    await expect(page.locator(film)).toBeVisible()
    await page.mouse.click(320, 180)
    await page.keyboard.press('Escape')
    await expect(page.locator('#yard')).toBeFocused({ timeout: 3_000 })
    await expectSetup(page)
  })

  test('the arrival pauses when hidden and reaches setup after eight visible seconds', async ({ page }) => {
    await openTitle(page)
    await page.keyboard.press('v')
    await expect(page.locator(bunker)).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('1')
    await expect(page.locator('#deployment input:checked')).toBeFocused()

    // Step visible film time without queuing hundreds of frames on software WebGL.
    await page.clock.install({ time: 0 })
    await page.clock.pauseAt(1000)
    await page.keyboard.press('Enter')
    const opening = page.locator(film)
    await expect(opening).toBeVisible()
    await page.keyboard.press('b')
    await expect(page.locator('#briefing')).toBeHidden()
    await page.clock.fastForward(50)
    await page.clock.fastForward(9100) // Simulate a long stall after the first frame.
    await expect(opening.locator('.film-caption')).toContainText(openingText.first)
    const visibility = (hidden: boolean) => page.evaluate(hidden => {
      Object.defineProperty(document, 'hidden', { configurable: true, value: hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
    const progress = opening.locator('.film-progress')
    const stopped = await progress.getAttribute('style')
    await visibility(true)
    await page.clock.fastForward(20000)
    await visibility(false)
    await page.clock.fastForward(50)
    expect(await progress.getAttribute('style')).toBe(stopped)
    await page.setViewportSize({ width: 720, height: 400 })
    for (let i = 0; i < 6; i++) await page.clock.fastForward(500)
    await expect(opening.locator('.film-caption')).toContainText(openingText.first)
    await page.clock.fastForward(500)
    await expect(opening.locator('.film-caption')).toContainText(openingText.last)
    for (let i = 0; i < 7; i++) await page.clock.fastForward(500)
    await expect(opening).toBeVisible()
    await page.clock.fastForward(500)
    await expect(opening).toHaveCount(0)
    await page.clock.resume()
    await expectSetup(page)
    await expect(page.locator('[data-action="time"]')).toHaveAttribute('aria-busy', 'false')
    await expect(page.locator('#overlay')).toHaveAttribute('data-flight', 'idle')
  })

  test('sound and captions stay independent across title settings, arrival and setup', async ({ page }) => {
    await openTitle(page)
    const sound = page.locator('#opening [data-entry="sound"]')
    const captions = page.locator('#opening [data-entry="captions"]')
    await expect(sound).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press(',')
    await expect(page.locator('#settings')).toBeVisible()
    await page.keyboard.press('u')
    await page.keyboard.press('Escape')
    await expect(page.locator(bunker)).toBeFocused()
    await expect(captions).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Shift+m')
    await expect(sound).toHaveAttribute('aria-pressed', 'true')
    await page.locator(bunker).click()
    await page.locator(table).click()
    await page.locator(deploy).click()
    const skip = page.locator('#opening [data-entry="skip"]')
    await expect(skip).toContainText(openingText.skip)
    await expect(sound).toHaveAttribute('aria-pressed', 'true')
    await expect(captions).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.film-caption')).toBeHidden()
    await page.keyboard.press('u')
    await sound.click()
    await expect(page.locator('.film-caption')).toBeVisible()
    await expect(sound).toHaveAttribute('aria-pressed', 'false')
    await skip.click()
    await expect(page.locator('#yard')).toBeFocused({ timeout: 3_000 })
    await expectSetup(page)
    await expect(page.locator('[data-action="captions"]')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-action="audio"]')).toHaveAttribute('aria-pressed', 'false')
    // A skip preserves the scheduled opening pass and its fade into dusk.
    await expect(page.locator('[data-action="time"]')).toHaveAttribute('aria-busy', 'true')
  })

  for (const ending of ['completed', 'skipped']) {
    test('a ' + ending + ' chapter replay restores the file and preserves yard state', async ({ page }) => {
      await openTitle(page)
      await deployFresh(page)
      await page.keyboard.press('2')
      await page.keyboard.press('+')
      await page.keyboard.press('t')
      const lighting = page.locator('[data-action="time"]')
      await expect(lighting).toHaveAttribute('aria-busy', 'false')
      await page.keyboard.press('g')
      await page.keyboard.press('f')
      const freeze = page.locator('[data-action="freeze"]')
      await expect(freeze).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('#overlay')).toHaveAttribute('data-flight', 'passing')
      const before = await yardState(page)
      await page.keyboard.press('F2')
      await page.keyboard.press('4')
      const dossier = page.locator('#dossier')
      const replay = dossier.locator('[data-replay]')
      await dossier.locator('.dispatch-sheet summary').click()
      await replay.scrollIntoViewIfNeeded()
      const scroll = await dossier.evaluate(el => el.scrollTop)
      expect(scroll).toBeGreaterThan(0)
      if (ending === 'completed') {
        await page.clock.install({ time: 0 })
        await page.clock.pauseAt(1000)
      }
      await replay.press('Enter')
      await expect(page.locator(film)).toBeVisible()
      await expect(dossier).toBeHidden()
      await expect(page.locator('#bunker')).toBeHidden()
      if (ending === 'completed') {
        await page.clock.fastForward(50)
        for (let i = 0; i < 16; i++) await page.clock.fastForward(500)
        await page.clock.resume()
      } else {
        await page.keyboard.press('Escape')
      }
      await expect(replay).toBeFocused({ timeout: 3_000 })
      await expect(dossier.locator('[data-tab="chapter"]')).toHaveAttribute('aria-selected', 'true')
      expect(await dossier.evaluate(el => el.scrollTop)).toBe(scroll)
      await page.keyboard.press('Escape')
      await expect(page.locator('[data-object="cabinet"]')).toBeFocused()
      await page.keyboard.press('F2')
      await expect(page.locator('#yard')).toBeFocused()
      expect(await yardState(page)).toEqual(before)
      await expect(lighting).toHaveAttribute('aria-pressed', 'false')
      await expect(freeze).toHaveAttribute('aria-pressed', 'true')
      await expect(page.locator('#overlay')).toHaveAttribute('data-flight', 'passing')
    })
  }
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the chapter file separates history and fiction without resetting orders', async ({ page }) => {
    await openTitle(page)
    await page.locator(bunker).click()
    const cabinet = page.locator('[data-object="cabinet"]')
    await cabinet.click()
    const dossier = page.locator('#dossier')
    await expect(dossier.locator('#dossier-title')).toContainText(dossierText.title)
    const { chapter, date, commander, history, fiction, goal, map } = dossierText
    for (const text of [de.city, de.chapter, chapter, date, commander, history, fiction, goal]) {
      await expect(dossier.getByRole('tabpanel')).toContainText(text)
    }
    await expect(dossier.getByRole('img', { name: map })).toBeVisible()
    const { waves, delivery, departureSeconds } = mission
    const schedule = [waves[0].startSeconds, delivery.bookingClosesSeconds, delivery.arrivalSeconds, departureSeconds]
    await expect(dossier.locator('.rail-record time')).toHaveText(schedule.map(clock))
    await page.keyboard.press('v')
    await page.keyboard.press('Escape')
    await expect(cabinet).toBeFocused()
    await page.locator(table).click()
    await page.locator(deploy).click()
    await expect(page.locator('#yard')).toBeFocused({ timeout: 3_000 })
    await expectSetup(page)

    await page.locator('.timetable').click()
    await page.locator('[data-issue="delivery"]').click()
    await page.keyboard.press('F2')
    await cabinet.click()
    await expect(dossier).toBeVisible()
    await page.keyboard.press('v')
    await page.keyboard.press('Escape')
    await expect(cabinet).toBeFocused()
    await page.locator(table).click()
    await expect(page.locator('#yard')).toBeFocused()
    await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
    await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'booked')
    await expect(page.locator('#money')).toHaveText(mission.budget.rm - mission.costs.delivery + ' ' + de.currency)
    await expect(page.locator('#elapsed')).toHaveText('00:00')
  })

  test('an unreadable save permits fresh play and remains until confirmed restart', async ({ page }) => {
    await page.addInitScript(key => localStorage.setItem(key, '{'), slot)
    await openTitle(page)
    await expect(page.locator('[data-entry="continue"]')).toHaveCount(0)
    await deployFresh(page)
    await expectSetup(page)
    await expect(page.locator('#news')).toContainText(de.expired)
    expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBe('{')
    await page.keyboard.press('Escape')
    await page.locator('#pause [data-pause="restart"]').click()
    await page.locator(deploy).click()
    await page.locator('#confirmation [data-accept]').click()
    await expectSetup(page)
    expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBeNull()
  })
})
