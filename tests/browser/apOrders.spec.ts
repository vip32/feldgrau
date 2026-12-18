/** @file Exercise the armor reminder and one paused AP purchase using the laptop order sheet. */

import { expect, test } from '@playwright/test'
import { de } from '../../src/content/de'
import { mission } from '../../src/content/mission'
import { Session } from '../../src/simulation/session'
import { money } from '../../src/ui/mission'
import { prepared, restore } from './stationDriver'

test.use({ reducedMotion: 'reduce', viewport: { width: 1280, height: 720 } })

test('a confirmed restart updates closed costs and enables AP on current rules', async ({ page }) => {
  const game = new Session()
  game.run.ruleVersion = 9
  game.order({ kind: 'occupy', id: 'store' })
  game.toggle()
  game.advance(65_000)
  await restore(page, game)
  const section = page.locator('#briefing details[data-section="costs"]')
  const rapid = section.locator('[data-rapid-price]')
  const ap = section.locator('.costs [data-ap]')
  await page.keyboard.press('b')
  await expect(rapid).toHaveText(money(200))
  await section.locator('summary').click()
  await expect(ap).toBeHidden()
  await section.locator('summary').click()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('#pause [data-pause="restart"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await page.locator('#confirmation [data-accept]').click()
  await expect(page.locator('#yard')).toBeFocused()
  await page.keyboard.press('b')
  await expect(section).toHaveJSProperty('open', false)
  await expect(rapid).toHaveText(money(mission.costs.capacity))
  await section.locator('summary').click()
  await expect(ap).toBeVisible()
  await expect(ap.locator('dd')).toHaveText(money(mission.costs.ap))
})

test('continuing a version 10 attempt quotes and reserves the original rapid-fire price', async ({ page }) => {
  const game = new Session()
  game.run.ruleVersion = 10
  game.order({ kind: 'occupy', id: 'store' })
  game.toggle()
  game.advance(65_000)
  await restore(page, game)
  await page.keyboard.press('b')
  const costs = page.locator('#briefing details[data-section="costs"]')
  await expect(costs).toHaveCount(1)
  await expect(costs).toHaveJSProperty('open', false)
  await expect(page.locator('#briefing [data-rapid-price]')).toHaveText(money(200))
  await costs.locator('summary').click()
  await expect(costs.locator('[data-rapid-price]')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#flags [data-position="store"]').click()
  const rapid = page.locator('[data-issue="capacity"]')
  await expect(rapid.locator('b')).toHaveText(money(200))
  await rapid.click()
  const saved = new Session(game.saved)
  await expect(page.locator('#money')).toHaveText(money(saved.run.rm - 200))
})

test('the wave five guide opens AP for a roof, reserving its price until play resumes', async ({ page }) => {
  const session = prepared()
  session.advance(215000 / session.speed)
  expect(session.reply('schedule')).toBe(true)
  session.advance(54000 / session.speed)
  expect(session.run.cleared).toBe(4)
  await restore(page, session)

  await page.keyboard.press('b')
  await expect(page.locator('#briefing [data-rapid-price]')).toHaveText(money(100))
  await page.locator('#briefing [data-section="costs"] summary').click()
  await expect(page.locator('#briefing .costs').getByText(de.ap, { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')

  const reminder = page.locator('#guide [data-instruct="ap"]')
  const button = page.locator('#order [data-issue="ap"]')
  const funds = page.locator('#money')
  await expect(reminder).toContainText(de.apHint)
  await reminder.press('Enter')
  await expect(button).toContainText(money(mission.costs.ap))
  await expect(button).toContainText(de.apEffect)
  await expect(button).toBeInViewport({ ratio: 1 })
  for (let tab = 0; tab < 16 && !await button.evaluate(b => b === document.activeElement); tab++) {
    await page.keyboard.press('Tab')
  }
  await expect(button).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(reminder).toBeHidden()
  await expect(funds).toHaveText(money(session.run.rm - mission.costs.ap))

  await page.keyboard.press('x')
  await page.locator('[data-site-choice="store"]').click()
  await expect(button).toBeDisabled()
  await expect(button).toContainText(de.pending)
  await page.keyboard.press('Escape')
  await page.locator('[data-play="undo"]').click()
  await expect(funds).toHaveText(money(session.run.rm))
  // At short laptop heights the map can push AP below the fold.
  await page.setViewportSize({ width: 640, height: 360 })
  await reminder.click()
  await expect(button).toBeInViewport({ ratio: 1, timeout: 2000 })
  await button.click()
  await page.keyboard.press('v')
  await expect(page.locator('[data-play="toggle"]')).toHaveText(de.mode.playing)
  await page.keyboard.press('x')
  await page.locator('[data-site-choice="store"]').click()
  await expect(button).toBeDisabled()
  await expect(button).toContainText(de.apEquipped)
  await expect(funds).toHaveText(money(session.run.rm - mission.costs.ap))
})
