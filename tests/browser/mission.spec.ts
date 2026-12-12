/** @file Plays the three-wave yard through victory, defeat and checkpoint recovery in Chromium. */

import { expect, test, type Page } from '@playwright/test'
import { de } from '../../src/content/de'
import { mission } from '../../src/content/mission'
import { rules } from '../../src/simulation/run'

const { budget, costs, station, waves, departureSeconds } = mission
const money = (amount: number) => amount + ' ' + de.currency
const toggle = '[data-play="toggle"]'

test.use({ reducedMotion: 'reduce' })

test.beforeEach(async ({ page }) => {
  await page.goto('./#yard')
  await expect(page.locator(toggle)).toHaveText(de.mode.ready)
})

// Step performance.now independently of WebGL. Native animation frames still render the
// yard while a slow software renderer cannot change the time available to choose orders.
async function advance(page: Page, ms: number) {
  await page.evaluate(elapsed => {
    const now = performance.now() + elapsed
    performance.now = () => now
  }, ms)
}

async function play(page: Page) {
  await advance(page, 0)
  await page.locator(toggle).click()
  // The frame that first draws this label establishes the mission clock reference.
  await expect(page.locator(toggle)).toHaveText(de.mode.playing)
}

async function defend(page: Page, id: 'workshop' | 'store') {
  await page.locator('[data-order="build"]').click()
  await page.locator(`[data-site-choice="${id}"]`).click()
  await page.locator('[data-issue="occupy"]').click()
  await page.locator('[data-order="upgrade"]').click()
  await page.locator(`[data-site-choice="${id}"]`).click()
  await page.locator('[data-issue="capacity"]').click()
  await expect(page.locator(`[data-position="${id}"]`)).toHaveAttribute('data-state', 'capacity')
}

test('a booking survives a reload before delivery and pays once through victory and retry', async ({ page }) => {
  const funds = page.locator('#money')
  const train = page.locator('.timetable')
  const booking = page.locator('[data-issue="delivery"]')
  const balance = budget.rm - 2 * (costs.occupy + costs.capacity) - costs.delivery
  await defend(page, 'workshop')
  await defend(page, 'store')
  await train.click()
  await booking.click()
  await expect(funds).toHaveText(money(balance))
  await train.click()
  await expect(booking).toBeDisabled()
  await page.locator('[data-issue="priority"]').click()
  await expect(page.locator('#points')).toHaveText((budget.commandPoints - costs.priorityPoints) + ' ' + de.pointUnit)
  await play(page)
  await advance(page, 62_000)
  await expect(funds).toHaveText(money(balance + rules.waveReward))

  // Reload the public entry point without the explicit yard shortcut.
  await page.evaluate(() => history.replaceState(null, '', './'))
  await page.reload()
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await expect(page.locator('#opening')).toBeHidden()
  await expect(page.locator('#dossier')).toBeHidden()
  await expect(train).toHaveAttribute('data-delivery', 'booked')
  await expect(funds).toHaveText(money(balance + rules.waveReward))
  await play(page)
  await advance(page, 30_000)
  await expect(train).toHaveAttribute('data-delivery', 'arrived')
  const delivered = balance + rules.deliveryReward
  await expect(funds).toHaveText(money(delivered + rules.waveReward))
  await advance(page, departureSeconds * 1000)
  const report = page.locator('#outcome[data-status="departed"]')
  await expect(report).toContainText(de.departedReason)
  await expect(funds).toHaveText(money(delivered + waves.length * rules.waveReward))
  await page.locator('#order [data-play="retry"]').click()
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await expect(funds).toHaveText(money(delivered + 2 * rules.waveReward))
  await play(page)
  await advance(page, departureSeconds * 1000)
  await expect(report).toContainText(de.departedReason)
  await expect(funds).toHaveText(money(delivered + waves.length * rules.waveReward))
})

test('pause allows reservations, an early start warns of a missed delivery and a lost station can restart', async ({ page }) => {
  const funds = page.locator('#money')
  const early = page.locator('[data-play="early"]')
  const undo = page.locator('[data-play="undo"]')
  const available = budget.rm + rules.waveReward
  await play(page)
  await advance(page, 62_000)
  await expect(funds).toHaveText(money(available))
  // Return to the exact first checkpoint, one second before the booking deadline.
  await page.keyboard.press('b')
  await page.locator('#briefing [data-play="retry"]').click()
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await advance(page, 30_000)
  await expect(page.locator('#health')).toHaveText(String(station.initial - station.lossPerBreach * waves[0].count))
  await page.locator('.timetable').click()
  await page.locator('[data-issue="delivery"]').click()
  await expect(undo).toContainText(de.pending)
  await expect(funds).toHaveText(money(available - costs.delivery))
  await early.click()
  await expect(page.locator('#order')).not.toContainText(de.earlyRisk)
  await page.locator('[data-play="cancel"]').click()
  await undo.click()
  await expect(funds).toHaveText(money(available))
  await early.click()
  await expect(page.locator('#order')).toContainText(de.earlyRisk)
  await page.locator('[data-play="jump"]').click()
  await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'missed')
  await expect(page.locator('#groups i')).toHaveCount(1)
  await expect(page.locator('#units circle')).toHaveCount(1)
  await expect(funds).toHaveText(money(available + rules.earlyReward))
  await advance(page, 50_000)
  await expect(page.locator('#outcome[data-status="stationLost"]')).toContainText(de.stationLostReason)
  await page.locator('#order [data-play="restart"]').click()
  await expect(page.locator('#order')).toContainText(de.resetWarning)
  await page.locator('[data-play="reset"]').click()
  await expect(page.locator(toggle)).toHaveText(de.mode.ready)
  await expect(funds).toHaveText(money(budget.rm))
  await expect(page.locator('#health')).toHaveText(String(station.initial))
  await page.keyboard.press('b')
  await expect(page.locator('#briefing [data-play="retry"]')).toBeDisabled()
  expect(await page.evaluate(() => localStorage.getItem('feldgrau.stalingrad.checkpoint'))).toBeNull()
})

test('a queued grid post can specialize in range and cannot buy a second upgrade', async ({ page }) => {
  const funds = page.locator('#money')
  const grid = page.locator('[data-position="grid2"]')
  await play(page)
  await page.keyboard.press('v')
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await page.locator('[data-order="build"]').click()
  await page.locator('[data-site-choice="grid2"]').click()
  await expect(page.locator('[data-issue="build"]')).toContainText(money(costs.build))
  await page.locator('[data-issue="build"]').click()
  await expect(grid).toHaveAttribute('data-state', 'occupied')
  await grid.click()
  await page.locator('[data-issue="range"]').click()
  await expect(grid).toHaveAttribute('data-state', 'range')
  await expect(page.locator('[data-play="undo"]')).toContainText(de.pending + ' · 2')
  await play(page)
  await expect(page.locator('[data-play="undo"]')).toBeHidden()
  await grid.click()
  await expect(page.locator('[data-issue="capacity"]')).toBeDisabled()
  await expect(page.locator('[data-issue="range"]')).toBeDisabled()
  await page.locator('[data-play="cancel"]').click()
  await expect(funds).toHaveText(money(budget.rm - costs.build - costs.range))
})

test('the setup screen exposes all four sites, both train times and the working speed control', async ({ page }) => {
  const starts = page.locator('#flags [data-state="available"]')
  await expect(starts).toHaveCount(4)
  for (const button of await starts.all()) await button.click({ trial: true })
  await expect(page.locator('.wave')).toContainText(de.objective)
  await expect(page.locator('.booking')).toContainText(de.bookingCountdown)
  await expect(page.locator('.timetable')).toContainText(de.train)
  const speed = page.locator('[data-play="speed"]')
  await play(page)
  let seconds = 0
  for (const factor of [2, 3, 0.5, 1]) {
    await speed.click()
    await expect(speed).toHaveText(String(factor).replace('.', ',') + '×')
    await advance(page, 2000)
    seconds += 2 * factor
    await expect(page.locator('#elapsed')).toHaveText('00:' + String(seconds).padStart(2, '0'))
  }
  await page.keyboard.press('b')
  await expect(page.locator('#briefing')).toBeVisible()
  await advance(page, 70000)
  await page.keyboard.press('Escape')
  await expect(page.locator('#briefing')).toBeHidden()
  await expect(page.locator('#elapsed')).toHaveText('00:13')
  await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'open')
})
