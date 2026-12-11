/** @file Exercises the built yard in Chromium, including camera controls, selection and startup errors. */

import { expect, test, type Page } from '@playwright/test'
import { de } from '../../src/content/de'

test.use({ reducedMotion: 'reduce' })

async function openYard(page: Page) {
  await page.goto('./')
  await expect(page.getByRole('status')).toBeHidden()
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
  await expect(page.locator('#selected')).toBeInViewport({ ratio: 1 })
}

function bearing(page: Page) {
  return page.locator('#needle').evaluate(node => (node as SVGGElement).transform.baseVal.getItem(0).angle)
}

test('the workshop can be picked on the canvas from all four sides', async ({ page }) => {
  await openYard(page)
  const start = await bearing(page)
  const outline = page.locator('#selected')
  for (let turn = 1; turn <= 4; turn++) {
    await page.keyboard.press('e')
    await expect.poll(() => bearing(page)).toBeCloseTo(start - turn * 90)
    await expect(outline).toBeInViewport({ ratio: 1 })
    const box = (await outline.boundingBox())!
    await page.keyboard.press('Escape')
    await expect(page.locator('#object')).toHaveText(de.empty)
    await expect(outline).toBeHidden()
    // Click through the cleared outline so a stale selection cannot pass the test.
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    await page.mouse.click(x, y)
    await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
    await expect(outline).toBeVisible()
  }
})

test('drag, keyboard pan, wheel zoom, and reset change the view while retaining selection', async ({ page }) => {
  await openYard(page)
  const outline = page.locator('#selected')
  const initial = await outline.getAttribute('points')
  const zoom = page.getByRole('button', { name: de.zoomReset })
  await page.mouse.move(640, 360)
  await page.mouse.down()
  await page.mouse.move(560, 360)
  await page.mouse.up()
  await expect(outline).not.toHaveAttribute('points', initial!)
  const dragged = await outline.getAttribute('points')
  await page.keyboard.press('ArrowUp')
  await expect(outline).not.toHaveAttribute('points', dragged!)
  await page.mouse.wheel(0, -180)
  await expect(zoom).not.toHaveText('100%')
  for (let i = 0; i < 6; i++) await page.keyboard.press('=')
  await expect(zoom).toHaveText('185%')
  await expect(outline).toBeInViewport({ ratio: 1 })
  for (let i = 0; i < 8; i++) await page.keyboard.press('-')
  await expect(zoom).toHaveText('80%')
  await page.getByRole('button', { name: de.reset }).click()
  await expect(zoom).toHaveText('100%')
  await expect(outline).toHaveAttribute('points', initial!)
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
})

test.describe('scaled laptop display', () => {
  test.use({ viewport: { width: 1024, height: 640 }, deviceScaleFactor: 1.25 })

  test('building shortcuts, selection buttons and centering work', async ({ page }) => {
    await openYard(page)
    const name = page.locator('#object')
    await page.keyboard.press('2')
    await expect(name).toHaveText(de.buildings.store)
    await page.getByRole('button', { name: de.next }).click()
    await expect(name).toHaveText(de.buildings.depot)
    await page.keyboard.press('4')
    await expect(name).toHaveText(de.buildings.tower)
    await page.keyboard.press('Space')
    await expect.poll(async () => {
      const box = (await page.locator('#selected').boundingBox())!
      return box.x + box.width / 2
    }).toBeCloseTo(512)
    await page.mouse.click(512, 320)
    await expect(name).toHaveText(de.buildings.tower)
  })
})

test('help captures shortcuts and photo mode hides the interface while keeping camera controls', async ({ page }) => {
  await openYard(page)
  const start = await bearing(page)
  await page.keyboard.press('h')
  const dialog = page.getByRole('dialog', { name: de.help })
  await expect(dialog).toBeVisible()
  await page.keyboard.press('q')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page.getByRole('button', { name: de.photo }).click()
  await expect(page.locator('#overlay')).toBeHidden()
  await expect(page.locator('#yard')).toBeVisible()
  await page.keyboard.press('q')
  await page.keyboard.press('Escape')
  await expect(page.locator('#overlay')).toBeVisible()
  await expect.poll(() => bearing(page)).toBeCloseTo(start + 90)
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
})

test('a missing graphics context presents a localized error and retry button', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('./')
  await expect(page.getByRole('status')).toContainText(de.error)
  await expect(page.getByRole('button', { name: de.retry })).toBeVisible()
})
