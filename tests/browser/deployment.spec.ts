/** @file Checks new station deployments, confirmed preferences and suspended sessions. */

import { expect, test, type Page } from '@playwright/test'
import { dossierText } from '../../src/content/dossier'
import { mission } from '../../src/content/mission'
import { refinement } from '../../src/content/refinement'
import { Session } from '../../src/simulation/session'
import { clock, money } from '../../src/ui/mission'

const preference = 'feldgrau.stalingrad.difficulty'
const checkpoint = 'feldgrau.stalingrad.checkpoint'
const table = '#bunker [data-object="table"]'
const confirm = '#deployment [data-deploy]'

test.use({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })

async function openSheet(page: Page) {
  await page.locator('#opening [data-entry="bunker"]').click()
  await page.locator(table).click()
  await expect(page.locator('#deployment')).toBeVisible()
}

async function ready(page: Page, difficulty: string, funds: number) {
  await expect(page.locator('#yard')).toBeFocused()
  await expect(page.locator('#deployment, #opening')).toHaveCount(0)
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
  await expect(page.locator('#overlay')).toHaveAttribute('data-difficulty', difficulty)
  await expect(page.locator('#money')).toHaveText(money(funds))
  await expect(page.locator('#elapsed')).toHaveText('00:00')
}

test('map deployment shows the objective and remembers only confirmed difficulty changes', async ({ page }) => {
  await page.goto('./#yard')
  await openSheet(page)
  const sheet = page.getByRole('dialog', { name: refinement.difficulty })
  await expect(sheet).toHaveAccessibleDescription(new RegExp(dossierText.goal))
  await expect(sheet.locator('time')).toHaveText(clock(mission.departureSeconds))
  await expect(sheet.getByRole('radio')).toHaveCount(3)
  await expect(sheet.locator('input[value="soldier"]')).toBeFocused()
  for (const [level, budget] of [['recruit', 1000], ['soldier', 850], ['veteran', 750]] as const) {
    const option = sheet.getByRole('radio', { name: refinement[level] })
    await expect(option).toBeVisible()
    await expect(option).toHaveAccessibleDescription(new RegExp(money(budget)))
  }
  for (const [width, height] of [[375, 667], [1280, 720], [3840, 2160], [640, 360]]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator(confirm)).toBeInViewport({ ratio: 1 })
    await expect(sheet.locator('kbd')).toBeInViewport({ ratio: 1 })
    expect(await sheet.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true)
  }
  await page.keyboard.press('v')
  await page.keyboard.press('ArrowRight')
  await expect(sheet.locator('input[value="veteran"]')).toBeChecked()
  await page.keyboard.press('Enter')
  await ready(page, 'veteran', 750)
  await page.keyboard.press('F2')
  await page.locator(table).click()
  await ready(page, 'veteran', 750)

  await page.reload()
  await openSheet(page)
  await expect(sheet.locator('input[value="veteran"]')).toBeChecked()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Escape')
  await expect(page.locator(table)).toBeFocused()
  expect(await page.evaluate(key => localStorage.getItem(key), preference)).toBe('veteran')
  await page.keyboard.press('1')
  await expect(sheet.locator('input[value="veteran"]')).toBeChecked()
  await page.locator(confirm).click()
  await page.keyboard.press('b')
  await page.locator('#difficulty').selectOption('recruit')
  await page.locator('#apply-setup').click()
  await page.reload()
  await openSheet(page)
  await expect(sheet.locator('input[value="recruit"]')).toBeChecked()
})

test('the Veteran briefing and crew panel explain the lower threshold from wave six', async ({ page }) => {
  await page.goto('./#yard')
  await openSheet(page)
  await page.locator('#deployment input[value="veteran"]').check()
  await page.locator(confirm).click()
  await page.keyboard.press('b')
  await expect(page.locator('.mission-options p')).toContainText(/\b5\b.+\b6\b.+\b4\b/)
  await page.keyboard.press('Escape')
  await page.keyboard.press('z')
  await page.locator('[data-site-choice="store"]').click()
  await page.locator('[data-issue="occupy"]').click()
  await page.keyboard.press('x')
  await expect(page.locator('#order .experience')).toContainText(/\b5\b.+\b6\b.+\b4\b/)
})

test('map deployment accepts a new level after a corrupt preference and a denied write', async ({ page }) => {
  await page.addInitScript(key => {
    localStorage.setItem(key, 'constructor')
    const write = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Unavailable')
      write.call(this, name, value)
    }
  }, preference)
  await page.goto('./#yard')
  await openSheet(page)
  await expect(page.locator('#deployment input[value="soldier"]')).toBeChecked()
  await page.locator('#deployment input[value="recruit"]').check()
  await page.locator(confirm).click()
  await ready(page, 'recruit', 1000)
  await page.keyboard.press('Escape')
  await page.locator('#pause [data-pause="restart"]').click()
  await expect(page.locator('#deployment input[value="recruit"]')).toBeChecked()
  await page.locator(confirm).click()
  await expect(page.locator('#confirmation [data-cancel]')).toBeFocused()
  await page.locator('#confirmation [data-accept]').click()
  await ready(page, 'recruit', 1000)
})

test('Continue keeps the checkpoint difficulty independent of fresh preferences', async ({ page }) => {
  const session = new Session(null, 'veteran')
  session.run.ruleVersion = 9
  session.order({ kind: 'occupy', id: 'store' })
  session.toggle()
  session.advance(60_000)
  expect(session.saved).toBeTruthy()
  await page.addInitScript(({ preference, checkpoint, saved }) => {
    localStorage.setItem(preference, 'recruit')
    localStorage.setItem(checkpoint, saved)
  }, { preference, checkpoint, saved: session.saved! })
  await page.goto('./#yard')
  await expect(page.locator('#opening [data-entry="continue"]')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#yard')).toBeFocused()
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'paused')
  await expect(page.locator('#overlay')).toHaveAttribute('data-difficulty', 'veteran')
  expect(await page.evaluate(key => localStorage.getItem(key), preference)).toBe('recruit')
  await page.keyboard.press('b')
  await expect(page.locator('.mission-options p')).toContainText(refinement.level.veteran)
  await page.keyboard.press('Escape')
  await page.keyboard.press('x')
  await expect(page.locator('#order .experience')).toContainText(refinement.level.veteran)
})
