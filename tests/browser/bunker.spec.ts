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

const slot = 'feldgrau.stalingrad.checkpoint'
const routes = '[data-action="routes"]'
const room = '#bunker .room'
const enter = room + ' [data-room="yard"]'
const menu = '[data-entry="bunker"]'
const resume = '[data-entry="continue"]'

test.use({ reducedMotion: 'reduce' })

async function openRoom(page: Page) {
  await page.goto('./#yard')
  await expect(page.locator('#opening')).toBeVisible()
  await page.locator(menu).click()
  await expect(page.locator(room)).toBeVisible()
  await expect(page.locator('#bunker .chart')).toBeHidden()
}

test('the nine room objects share the briefing, field post, settings and live booking', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 })
  await openRoom(page)
  const buttons = page.locator('[data-object]')
  await expect(buttons).toHaveCount(9)
  for (const button of await buttons.all()) {
    await expect(button).toBeInViewport({ ratio: 1 })
    await button.click({ trial: true })
  }
  const key = (name: string) => page.keyboard.press(name)
  const close = async () => {
    await key('Escape')
    await expect(page.locator('dialog[open], :popover-open')).toHaveCount(0)
  }
  await key('1')
  await expect(page.locator('#bunker .pin')).toBeFocused()
  await expect(page.locator(room)).toBeHidden()
  await page.locator('.ticket').click()
  await expect(page.locator('#briefing')).toBeVisible()
  await close()
  await expect(page.locator('.ticket')).toBeFocused()
  await key('Escape')
  await expect(buttons.first()).toBeFocused()
  await key('2')
  await expect(page.locator('#bunker dialog')).toContainText(money(mission.budget.rm))
  await close()
  await key('3')
  await expect(page.locator('#briefing')).toContainText(de.wavePlan)
  await close()
  await key('4')
  await expect(page.locator('#dossier')).toBeVisible()
  await close()
  await key('5')
  await page.locator('#deployment [data-deploy]').click()
  await page.locator('[data-issue="delivery"]').click()
  await expect(page.locator('#order')).toBeHidden()
  await key('6')
  await expect(page.locator('#settings')).toBeVisible()
  await expect(page.locator('#settings footer')).toBeHidden()
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await expect(page.locator('#quality')).toBeVisible()
  await close()
  await key('7')
  await expect(page.locator('#bunker dialog')).toContainText(bunkerText.dispatch)
  await expect(page.locator('#bunker dialog')).not.toContainText(story.lostLetter)
  await close()
  await key('9')
  await expect(page.locator('#archive')).toBeVisible()
  await close()
  await expect(page.locator('[data-object="archive"]')).toBeFocused()
  await key('8')
  await page.locator('[data-room="restart"]').click()
  await expect(page.locator('#order')).toContainText(de.resetWarning)
  await close()
  await key('2')
  await expect(page.locator('#bunker dialog')).toContainText(de.deliveryState.booked)
  await close()
  await page.locator(enter).click()
  await expect(page.locator('#elapsed')).toHaveText(clock(0))
  await expect(page.locator('#money')).toHaveText(money(mission.budget.rm - mission.costs.delivery))
  await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'booked')
})

test('the title protects a checkpoint through the bunker, title replay and an explicit restart', async ({ page }) => {
  const session = new Session()
  session.toggle()
  session.advance(60_000)
  const saved = session.saved!
  expect(saved).toBeTruthy()
  await page.addInitScript(({ slot, saved }) => localStorage.setItem(slot, saved), { slot, saved })
  await openRoom(page)
  await page.locator('[data-room="title"]').click()
  await expect(page.locator(resume)).toBeFocused()
  await expect(page.locator(resume)).toContainText(openingText.continue)
  await page.locator('[data-entry="watch"]').click()
  await page.keyboard.press('Escape')
  await page.locator('[data-entry="direct"]').click()
  await expect(page.locator('#order')).toContainText(de.resetWarning)
  await page.keyboard.press('Escape')
  expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBe(saved)
  await page.locator(resume).click()
  await expect(page.locator('[data-play="toggle"]')).toHaveText(de.mode.paused)
  await expect(page.locator('#elapsed')).toHaveText(clock(Math.floor(JSON.parse(saved).tick / ticksPerSecond)))
  await page.keyboard.press('F2')
  await page.locator('[data-room="title"]').click()
  await page.locator('[data-entry="direct"]').click()
  await page.locator('[data-play="reset"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await expect(page.locator('#opening')).toBeHidden()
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
  await page.locator('[data-entry="direct"]').click()
  await page.locator('#deployment [data-deploy]').click()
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
  await page.locator('[data-entry="direct"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await page.keyboard.press(',')
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await page.locator(routes).click()
  await page.keyboard.press('Escape')
  await expect(page.locator('#approaches')).toBeHidden()
  await expect(page.locator('#gate')).toBeVisible()
})
