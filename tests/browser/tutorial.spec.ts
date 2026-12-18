/** @file Check projector discovery, line of sight, keyboard ownership and return focus. */

import { expect, test } from '@playwright/test'
import { openIndex, practice, pick } from './tutorialDriver'

test.use({ viewport: {width: 640, height: 360} })

test('a blocked site stays built until retry', async ({page}) => {
  await openIndex(page)
  await practice(page, 'placement')
  await page.keyboard.press('z')
  await pick(page, 'left', 'confirm')
  const host = page.locator('#tutorial')
  await expect(host).toHaveAttribute('data-result', 'retry')
  await expect(host).toHaveAttribute('data-rm', '0')
  await host.locator('[data-retry]').click()
  await expect(host).toHaveAttribute('data-rm', '250')
  await pick(page, 'build', 'left', 'right', 'confirm')
  await expect(host).toHaveAttribute('data-result', 'success')
  for (const key of ['F2','8']) await page.keyboard.press(key)
  await expect(host).toHaveAttribute('data-result', 'success')
  await page.keyboard.down('Escape')
  await page.keyboard.down('Escape')
  await page.keyboard.up('Escape')
  await expect(host.locator('[data-lesson="placement"]')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-object="projector"]')).toBeFocused()
  await page.keyboard.press('8')
  await expect(host).toHaveAttribute('data-view','index')
})

test('the illustration stays mounted at the natural cut', async ({page}) => {
  await openIndex(page)
  await page.locator('[data-lesson="placement"]').click()
  const map = page.locator('.tutorial-map > svg')
  await map.evaluate(svg => svg.setAttribute('data-same','yes'))
  const bounds = await map.boundingBox()
  await expect(page.locator('#tutorial')).toHaveAttribute('data-view','practice')
  await expect(map).toHaveAttribute('data-same','yes')
  expect(await map.boundingBox()).toEqual(bounds)
})
