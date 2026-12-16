/** @file Checks the Stalingrad opening, chapter dossier and routes to the playable yard. */

import { expect, test, type Page } from '@playwright/test'
import { de } from '../../src/content/de'
import { dossierText } from '../../src/content/dossier'
import { mission } from '../../src/content/mission'
import { openingText } from '../../src/content/opening'

async function openTitle(page: Page) {
  await page.goto('./')
  await expect(page.locator('#opening')).toHaveAttribute('data-stage', 'title')
  await expect(page.locator('#opening')).toBeVisible()
  await expect(page.locator('[data-entry="watch"]')).toBeEnabled()
}

async function expectSetup(page: Page) {
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
  await expect(page.locator('#opening')).toBeHidden()
  await expect(page.locator('#dossier')).toBeHidden()
  await expect(page.locator('#briefing')).toBeHidden()
  await expect(page.locator('#elapsed')).toHaveText('00:00')
  await expect(page.locator('#money')).toHaveText(mission.budget.rm + ' ' + de.currency)
  await expect(page.locator('#points')).toHaveText(mission.budget.commandPoints + ' ' + de.pointUnit)
}

test.describe('train opening', () => {
  // Limit the WebGL workload on software renderers.
  test.use({ reducedMotion: 'no-preference', viewport: { width: 640, height: 360 } })

  test('the film reaches the dossier, and Escape can skip the replay without starting a wave', async ({ page }) => {
    await openTitle(page)
    // Step visible film time without queuing hundreds of frames on software WebGL.
    // Install after startup so loading and shader compilation use the real browser clock.
    await page.clock.install({ time: 0 })
    await page.clock.pauseAt(1000)
    const opening = page.locator('#opening')
    const dossier = page.locator('#dossier')
    await page.keyboard.press('v')
    await expect(opening).toHaveAttribute('data-stage', 'title')
    await page.keyboard.press('Enter')
    await expect(opening).toHaveAttribute('data-stage', 'film')
    await page.keyboard.press('b')
    await expect(page.locator('#briefing')).toBeHidden()
    await page.clock.fastForward(50)
    await page.clock.fastForward(9100) // Simulate a long stall after the first frame.
    await expect(opening).toHaveAttribute('data-stage', 'film')
    await expect(opening.locator('.film-caption')).toContainText(openingText.first)
    for (let i = 0; i < 8; i++) await page.clock.fastForward(500)
    await expect(opening.locator('.film-caption')).toContainText(openingText.last)
    for (let i = 0; i < 8; i++) await page.clock.fastForward(500)
    await expect(dossier).toBeVisible()
    await page.clock.resume()

    await dossier.locator('[data-entry="title"]').click()
    await expect(opening).toHaveAttribute('data-stage', 'title')
    await page.locator('[data-entry="watch"]').click()
    await expect(opening).toHaveAttribute('data-stage', 'film')
    await page.keyboard.press('Escape')
    // The full film lasts eight seconds. Waiting for it to finish would mask a broken skip.
    await expect(dossier).toBeVisible({ timeout: 3_000 })
    await dossier.locator('[data-entry="enter"]').press('Enter')
    await expect(page.locator('#bunker .room')).toBeVisible()
    await page.keyboard.press('1')
    await expect(page.locator('#bunker .pin')).toBeFocused()
    await page.keyboard.press('Enter')
    await page.locator('[data-enter-yard]').click()
    await page.locator('#deployment [data-deploy]').click()
    await expectSetup(page)
  })

  test('skipping, replaying and entering the yard keep the sound and subtitle choices', async ({ page }) => {
    await openTitle(page)
    const sound = page.locator('[data-entry="sound"]')
    const watch = page.locator('[data-entry="watch"]')
    const skip = page.locator('[data-entry="skip"]')
    await expect(sound).toHaveAttribute('aria-pressed', 'false')
    await page.keyboard.press('Shift+m')
    await expect(sound).toHaveAttribute('aria-pressed', 'true')
    await watch.click()
    await expect(skip).toContainText(openingText.skip)
    await skip.click()
    await expect(page.locator('#dossier')).toBeVisible({ timeout: 3_000 })
    await page.keyboard.press('Escape')
    await expect(sound).toHaveAttribute('aria-pressed', 'true')
    await watch.click()
    await expect(page.locator('#opening')).toHaveAttribute('data-stage', 'film')
    await page.keyboard.press('u')
    await expect(page.locator('[data-entry="captions"]')).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('.film-caption')).toBeHidden()
    await page.locator('[data-entry="direct"]').click()
    await page.locator('#deployment [data-deploy]').click()
    await expectSetup(page)
    await expect(page.locator('[data-action="captions"]')).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('[data-action="audio"]')).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('static chapter entry', () => {
  test.use({ reducedMotion: 'reduce' })

  test('the dossier separates history and fiction and can be reopened without resetting orders', async ({ page }) => {
    await openTitle(page)
    await expect(page.locator('[data-entry="watch"]')).toContainText(openingText.dossier)
    await page.locator('[data-entry="watch"]').click()
    const dossier = page.locator('#dossier')
    await expect(dossier).toBeVisible({ timeout: 3_000 })
    await expect(dossier.locator('#dossier-title')).toContainText(de.chapter)
    const { chapter, date, commander, history, fiction, goal, map } = dossierText
    for (const text of [de.city, chapter, date, commander, history, fiction, goal]) {
      await expect(dossier).toContainText(text)
    }
    await expect(dossier.getByRole('img', { name: map })).toBeVisible()
    const { waves, delivery, departureSeconds } = mission
    const schedule = [waves[0].startSeconds, delivery.bookingClosesSeconds, delivery.arrivalSeconds, departureSeconds]
    await expect(dossier.locator('time')).toHaveText(schedule.map(seconds =>
      [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':')))
    await page.keyboard.press('v')
    await dossier.locator('[data-entry="enter"]').click()
    await page.locator('#bunker .room [data-room="yard"]').click()
    await page.locator('#deployment [data-deploy]').click()
    await expectSetup(page)

    await page.locator('.timetable').click()
    await page.locator('[data-issue="delivery"]').click()
    await page.keyboard.press('b')
    const briefing = page.locator('#briefing')
    const reopen = briefing.locator('[data-entry="dossier"]')
    await reopen.click()
    await expect(dossier).toBeVisible()
    await expect(dossier.locator('[data-entry="title"]')).toBeHidden()
    await page.keyboard.press('v')
    await page.keyboard.press('Escape')
    await expect(dossier).toBeHidden()
    await expect(reopen).toBeFocused()
    await reopen.click()
    await dossier.locator('[data-entry="enter"]').click()
    await expect(dossier).toBeHidden()
    await expect(briefing).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(briefing).toBeHidden()
    await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
    await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'booked')
    await expect(page.locator('#money')).toHaveText(mission.budget.rm - mission.costs.delivery + ' ' + de.currency)
    await expect(page.locator('#elapsed')).toHaveText('00:00')
  })

  test('an unreadable save keeps the title available and direct entry opens a fresh yard', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('feldgrau.stalingrad.checkpoint', '{'))
    await openTitle(page)
    const direct = page.locator('[data-entry="direct"]')
    await expect(direct).toContainText(openingText.direct)
    await page.keyboard.press('Space')
    await expect(page.locator('#dossier')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#opening')).toHaveAttribute('data-stage', 'title')
    await direct.click()
    await page.locator('#deployment [data-deploy]').click()
    await expectSetup(page)
    await expect(page.locator('#news')).toContainText(de.expired)
    await page.keyboard.press('b')
    await page.locator('#briefing [data-play="restart"]').click()
    await page.locator('[data-play="reset"]').click()
    await page.locator('#deployment [data-deploy]').click()
    expect(await page.evaluate(() => localStorage.getItem('feldgrau.stalingrad.checkpoint'))).toBeNull()
  })
})
