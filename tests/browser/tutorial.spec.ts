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
  await host.locator('[data-film-replay]').click()
  await host.locator('[data-film-replay]').click()
  await host.locator('[data-skip-film]').click()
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

test('Escape restores the index across repeated visits to different lessons', async ({page}) => {
  await openIndex(page)
  for (const id of ['placement','objective','upgrades','wave'] as const) {
    await practice(page,id)
    await page.keyboard.press('Escape')
    await expect(page.locator(`[data-lesson="${id}"]`)).toBeFocused({timeout:2000})
  }
})

test('the flag and the illustrated scout respond directly and the status region survives', async ({page}) => {
  await openIndex(page)
  const host = page.locator('#tutorial')
  const map = host.locator('.tutorial-map')
  async function point(x: number, y: number) {
    const rect = (await map.boundingBox())!
    await page.mouse.click(rect.x + x * rect.width / 900, rect.y + y * rect.height / 410)
  }
  await practice(page,'objective')
  await host.locator('[role=status]').evaluate(region => region.setAttribute('data-initial','yes'))
  await point(785,205)
  await expect(host).toHaveAttribute('data-step','approaches',{timeout:1500})
  await expect(host.locator('[role=status]')).toHaveAttribute('data-initial','yes')
  await page.keyboard.press('Escape')
  await practice(page,'wave')
  await pick(page,'start','pause','resume')
  await point(666,157)
  await expect(host).toHaveAttribute('data-result','success')
})
