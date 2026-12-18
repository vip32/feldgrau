/** @file Practise delayed supply, identifying capture and repairing the affected post from the index. */

import { expect, test, type Page } from '@playwright/test'
import { openIndex, pick, practice } from './tutorialDriver'

test.use({ viewport: { width: 640, height: 360 }, reducedMotion: 'reduce' })

async function finish(page: Page, id: 'supply' | 'threats' | 'repair') {
  const host = page.locator('#tutorial')
  await expect(host).toHaveAttribute('data-result', 'success')
  await host.locator('[data-next]').click()
  await expect(host.locator(`[data-lesson="${id}"]`)).toBeFocused()
}

test('a request reserves cash but leaves the command point free through arrival', async ({ page }) => {
  await openIndex(page)
  await practice(page, 'supply')
  const host = page.locator('#tutorial')
  await pick(page, 'request', 'priority')
  await expect(host).toHaveAttribute('data-result', 'retry')
  await expect(host).toHaveAttribute('data-points', '0')
  await host.locator('[data-retry]').click()
  await page.keyboard.press('l')
  await pick(page, 'delivery')
  await expect(host).toHaveAttribute('data-rm', '0')
  await expect(host).toHaveAttribute('data-points', '1')
  await pick(page, 'arrival')
  await expect(host).toHaveAttribute('data-rm', '350')
  await expect(host).toHaveAttribute('data-points', '1')
  await finish(page, 'supply')
})

test('the tank is the only correct answer among four distinct threats', async ({ page }) => {
  await openIndex(page)
  await practice(page, 'threats')
  const host = page.locator('#tutorial')
  for (const action of ['infantry', 'truck', 'car']) {
    await pick(page, action)
    await expect(host).toHaveAttribute('data-result', 'retry')
    await host.locator('[data-retry]').click()
  }
  await pick(page, 'tank')
  await finish(page, 'threats')
})

test('inspect both crews and spend only on lasting damage', async ({ page }) => {
  await openIndex(page)
  await practice(page, 'repair')
  const host = page.locator('#tutorial')
  await page.keyboard.press('x')
  await pick(page, 'recovering')
  await expect(host).toHaveAttribute('data-result', 'retry')
  await expect(host).toHaveAttribute('data-rm', '50')
  await host.locator('[data-retry]').click()
  await pick(page, 'upgrade', 'damaged')
  await expect(host).toHaveAttribute('data-rm', '50')
  await pick(page, 'repair')
  await expect(host).toHaveAttribute('data-rm', '0')
  await finish(page, 'repair')
})
