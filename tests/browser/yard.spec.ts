/** @file Exercises the built yard in Chromium, including camera, weather, selection and startup errors. */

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

// Decode the captured pixels in Chromium. A changed image alone could just
// mean one flake moved. Check both the daylight and the warm platform lights.
function measureLight(page: Page, capture: Buffer) {
  return page.evaluate(async src => {
    const image = new Image()
    image.src = src
    await image.decode()
    const { width, height } = image
    const context = new OffscreenCanvas(width, height).getContext('2d')!
    context.drawImage(image, 0, 0)
    const { data } = context.getImageData(0, 0, width, height)
    let luma = 0, amber = 0
    for (let i = 0; i < data.length; i += 4) {
      const red = data[i], green = data[i + 1], blue = data[i + 2]
      luma += .2126 * red + .7152 * green + .0722 * blue
      if (red > 175 && red - blue > 82) amber++
    }
    return { meanLuma: luma / (width * height), amberFraction: amber / (width * height) }
  }, 'data:image/png;base64,' + capture.toString('base64'))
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

test('reduced motion starts at dusk and lets players resume snow and steam', async ({ page }) => {
  await openYard(page)
  const time = page.locator('[data-action="time"]')
  const freeze = page.locator('[data-action="freeze"]')
  await expect(time).toHaveAttribute('aria-pressed', 'true')
  await expect(time).toContainText(de.dusk)
  await expect(freeze).toHaveAccessibleName(de.resume + ' (F)')

  await time.click()
  await expect(time).toHaveAttribute('aria-pressed', 'false')
  await expect(time).toHaveAttribute('aria-busy', 'false')
  await expect(time).toContainText(de.afternoon)
  await expect(freeze).toHaveAccessibleName(de.resume + ' (F)')
  await freeze.click()
  await expect(freeze).toHaveAccessibleName(de.freeze + ' (F)')
  await page.keyboard.press('f')
  await expect(freeze).toHaveAccessibleName(de.resume + ' (F)')
  await page.keyboard.press('t')
  await expect(time).toHaveAttribute('aria-pressed', 'true')
  await expect(time).toContainText(de.dusk)
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
  await expect(page.locator('#selected')).toBeInViewport({ ratio: 1 })
})

test.describe('animated yard', () => {
  // Keep the full composition but limit the work per frame on software WebGL.
  test.use({ reducedMotion: 'no-preference', viewport: { width: 640, height: 360 } })

  test('a live motion change settles the light and stops snow and steam until resumed', async ({ page }) => {
    await openYard(page)
    const time = page.locator('[data-action="time"]')
    const freeze = page.locator('[data-action="freeze"]')
    await expect(freeze).toHaveAccessibleName(de.freeze + ' (F)')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(time).toHaveAttribute('aria-busy', 'false')
    await expect(freeze).toHaveAccessibleName(de.resume + ' (F)')
    // Sample the stack and platform away from the controls. Compare within
    // this run so differences in graphics drivers do not require new fixtures.
    const stack = () => page.screenshot({ clip: { x: 208, y: 115, width: 130, height: 118 } })
    // Sample the ruins upwind, where steam cannot mask a stalled snow effect.
    const snow = () => page.screenshot({ clip: { x: 140, y: 65, width: 86, height: 76 } })
    const dusk = await measureLight(page, await stack())
    await page.keyboard.press('t')
    await expect(time).toHaveAttribute('aria-busy', 'false')
    await expect(time).toContainText(de.afternoon)
    const still = await stack()
    const frozenSnow = await snow()
    const afternoon = await measureLight(page, still)
    expect(afternoon.meanLuma - dusk.meanLuma).toBeGreaterThan(45)
    expect(dusk.amberFraction - afternoon.amberFraction).toBeGreaterThan(.02)
    expect((await stack()).equals(still)).toBe(true)
    expect((await snow()).equals(frozenSnow)).toBe(true)
    // Let several weather updates reach the canvas, then freeze again before
    // capture. A continuously redrawn canvas can starve screenshots on CI.
    await page.keyboard.press('f')
    await expect(freeze).toHaveAccessibleName(de.freeze + ' (F)')
    await page.evaluate(async () => {
      const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve))
      const start = await frame()
      let now = await frame()
      while (now - start < 120) now = await frame()
    })
    await page.keyboard.press('f')
    await expect(freeze).toHaveAccessibleName(de.resume + ' (F)')
    expect((await stack()).equals(still)).toBe(false)
    expect((await snow()).equals(frozenSnow)).toBe(false)
  })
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
  await page.keyboard.press('t')
  await page.keyboard.press('f')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.locator('[data-action="time"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-action="freeze"]')).toHaveAccessibleName(de.resume + ' (F)')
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
