/** @file Checks the Stalingrad command room, title checkpoint choices and route ink in Chromium. */

import { expect, test, type Page } from '@playwright/test'
import { bunkerText } from '../../src/content/bunker'
import { de } from '../../src/content/de'
import { mission } from '../../src/content/mission'
import { openingText } from '../../src/content/opening'
import { story } from '../../src/content/story'
import { Session } from '../../src/simulation/session'
import { ticksPerSecond } from '../../src/simulation/run'
import { clock, money } from '../../src/ui/mission'
import { deployFresh } from './stationDriver'

const slot = 'feldgrau.stalingrad.checkpoint'
const routes = '[data-action="routes"]'
const room = '#bunker .room'
const table = '[data-object="table"]'
const menu = '[data-entry="bunker"]'
const resume = '[data-entry="continue"]'

test.use({ reducedMotion: 'reduce' })

async function openRoom(page: Page) {
  await page.goto('./#yard')
  await expect(page.locator('#opening')).toBeVisible()
  await page.locator(menu).click()
  await expect(page.locator(room)).toBeVisible()
  await expect(page.locator(table)).toBeFocused()
}

for (const [width, height] of [[640, 360], [1280, 720], [3840, 2160]]) {
  test(`four objects work without hover at ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await openRoom(page)
    const objects = page.locator('#bunker .room [data-object]')
    expect(await objects.evaluateAll(nodes => nodes.map(n => [n.getAttribute('data-object'), n.getAttribute('aria-keyshortcuts')]).sort()))
      .toEqual([['archive', '9'], ['cabinet', '4'], ['projector', '8'], ['table', '1']])
    await expect(page.locator('#bunker [data-room="yard"], #bunker .pin')).toHaveCount(0)
    await expect(page.locator(table)).toContainText(bunkerText.start)
    for (const button of await objects.all()) {
      const label = button.locator('strong')
      await expect(label).toHaveCSS('opacity', '1')
      await expect(label).toBeInViewport({ ratio: 1 })
      await expect(label).toHaveText(/.+/)
      await expect(button.locator('kbd')).toBeInViewport({ ratio: 1 })
    }
    for (const key of ['2', '3', '5', '7', 'F2']) {
      await page.keyboard.press(key)
      await expect(page.locator(table)).toBeFocused()
    }
    for (const [key, selector] of [['1', '#deployment'], ['8', '#tutorial'], ['9', '#archive'], ['4', '#dossier'], ['6', '#settings']]) {
      const caller = page.locator(`#bunker .room [aria-keyshortcuts="${key}"]`)
      for (const byKey of [true, false]) {
        if (byKey) await page.keyboard.press(key)
        else await caller.click()
        await expect(page.locator(selector)).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(caller).toBeFocused()
      }
    }
    await page.keyboard.press('Escape')
    await expect(page.locator(menu)).toBeFocused()
  })
}

test('the three field file tabs work by keyboard and cannot issue orders', async ({ page }) => {
  await openRoom(page)
  await page.keyboard.press('4')
  const files = page.locator('#dossier')
  await expect(files.locator('[data-tab="chapter"]')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(files.locator('[data-tab="situation"]')).toBeFocused()
  await expect(files.getByRole('tabpanel')).toContainText(money(mission.budget.rm))
  await page.keyboard.press('End')
  await expect(files.locator('[data-tab="mail"]')).toBeFocused()
  await expect(files.getByRole('tabpanel')).toContainText(bunkerText.dispatch)
  await expect(files.getByRole('tabpanel')).not.toContainText(story.lostLetter)
  await page.keyboard.press('Home')
  await expect(files.locator('[data-tab="chapter"]')).toBeFocused()
  await expect(files.locator('[data-entry], [data-archive], [data-room], [data-play]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-object="cabinet"]')).toBeFocused()
})

test('the situation shows live bookings and Continue returns to the same setup', async ({ page }) => {
  await page.goto('./')
  await deployFresh(page)
  await page.keyboard.press('l')
  await page.locator('[data-issue="delivery"]').click()
  await page.keyboard.press('F2')
  await expect(page.locator(table)).toContainText(openingText.continue)
  await page.keyboard.press('4')
  await page.locator('#dossier [data-tab="situation"]').click()
  const balance = money(mission.budget.rm - mission.costs.delivery)
  await expect(page.locator('#dossier dl')).toContainText(de.deliveryState.booked)
  await expect(page.locator('#dossier dl')).toContainText(balance)
  await page.locator('#dossier form button').click()
  await page.locator(table).click()
  await expect(page.locator('#yard')).toBeFocused()
  await expect(page.locator('#elapsed')).toHaveText(clock(0))
  await expect(page.locator('#money')).toHaveText(balance)
  await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'booked')
})

test('the title and table continue a checkpoint and only confirmed restart in Pause clears it', async ({ page }) => {
  const session = new Session()
  session.toggle()
  session.advance(60_000)
  const saved = session.saved!
  expect(saved).toBeTruthy()
  await page.addInitScript(({ slot, saved }) => localStorage.setItem(slot, saved), { slot, saved })
  await openRoom(page)
  await expect(page.locator(table)).toContainText(openingText.continue)
  await page.locator('[data-room="title"]').click()
  await expect(page.locator(resume)).toBeFocused()
  await expect(page.locator(resume)).toContainText(openingText.continue)
  await page.locator(resume).click()
  await expect(page.locator('[data-play="toggle"]')).toHaveText(de.mode.paused)
  await expect(page.locator('#elapsed')).toHaveText(clock(Math.floor(JSON.parse(saved).tick / ticksPerSecond)))
  await page.keyboard.press('F2')
  await page.keyboard.press('1')
  await expect(page.locator('#yard')).toBeFocused()
  await page.keyboard.press('Escape')
  await page.locator('#pause [data-pause="restart"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await expect(page.locator('#confirmation')).toContainText(de.resetWarning)
  expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBe(saved)
  await page.locator('#confirmation [data-accept]').click()
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
  expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBeNull()
})

test('route ink is optional across the title, maps, full HUD, compact view and reload', async ({ page }) => {
  await page.goto('./')
  await page.locator('[data-entry="settings"]').click()
  const toggle = page.locator(routes)
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await toggle.click()
  await page.keyboard.press('Escape')
  await page.reload()
  await deployFresh(page)
  await expect(page.locator('#gate')).toBeVisible()
  await expect(page.locator('#approaches')).toBeHidden()
  await expect(page.locator('.overview polyline').first()).toBeHidden()
  await page.keyboard.press('z')
  await expect(page.locator('#order .plan polyline').first()).toBeHidden()
  await page.keyboard.press('Escape')
  await page.keyboard.press('v')
  await page.keyboard.press(',')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await toggle.click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#approaches')).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(page.locator('#approaches')).toBeHidden()
  await page.keyboard.press('Tab')
  await expect(page.locator('#approaches')).toBeVisible()
  expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBeNull()
})

test('unavailable storage leaves route controls and fresh entry usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('Unavailable') } })
  })
  await page.goto('./')
  await expect(page.locator(resume)).toHaveCount(0)
  await deployFresh(page)
  await page.keyboard.press(',')
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await page.locator(routes).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#approaches')).toBeHidden()
  await expect(page.locator('#gate')).toBeVisible()
})
