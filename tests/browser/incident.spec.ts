/** @file Checks the compact station report across a wave checkpoint and the final defeat. */

import { expect, test } from '@playwright/test'
import { de } from '../../src/content/de'
import { refinement } from '../../src/content/refinement'
import { Session } from '../../src/simulation/session'

test.use({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })

test('each breach identifies the wave and approach, including losses replayed from the last checkpoint', async ({ page }) => {
  const session = new Session()
  session.toggle()
  session.advance(140000)
  const losses = session.run.moments.filter(m => 'lane' in m)
  expect(new Set(losses.map(loss => loss.wave))).toEqual(new Set([1, 2]))
  await page.addInitScript(saved => localStorage.setItem('feldgrau.stalingrad.checkpoint', saved), session.saved!)
  await page.goto('./#yard')
  await page.locator('[data-entry="continue"]').click()
  await page.keyboard.press('v')
  await page.evaluate(async () => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const now = performance.now() + 140000
    performance.now = () => now
  })
  const report = page.locator('.service-record')
  await report.locator('summary').click()
  const rows = report.locator('li')
  await expect(rows).toHaveCount(losses.length)
  await expect(rows.locator('b')).toHaveText(losses.map(m => `${de.wave} ${m.wave} · ${refinement.approaches[m.lane]}`))
  await expect(rows.locator('span')).toHaveText(losses.map(m => '−' + m.amount))
  await expect(rows.first().locator('svg')).toBeVisible()
  expect(await report.locator('ol').evaluate(list => list.scrollWidth <= list.clientWidth)).toBe(true)
})
