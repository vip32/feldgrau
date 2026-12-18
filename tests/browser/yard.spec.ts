/** @file Exercises the yard, mission briefing, camera, weather, selection and startup errors in Chromium. */

import { expect, test, type Page } from '@playwright/test'
import { deployFresh } from './stationDriver'
import { de } from '../../src/content/de'
import { preview } from '../../src/content/escalation'
import { mission } from '../../src/content/mission'

test.use({ reducedMotion: 'reduce' })

async function openYard(page: Page) {
  await page.goto('./#yard')
  await deployFresh(page)
  await expect(page.locator('#status')).toBeHidden()
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
  await expect(page.locator('#selected')).toBeInViewport({ ratio: 1 })
}

function bearing(page: Page) {
  return page.locator('#needle').evaluate(node => (node as SVGGElement).transform.baseVal.getItem(0).angle)
}

function clockTime(seconds: number) {
  return [Math.floor(seconds / 60), seconds % 60].map(value => String(value).padStart(2, '0')).join(':')
}

// Decode in Chromium so the checks measure visible colours, independent of PNG encoding.
function pixels(page: Page, capture: Buffer) {
  return page.evaluate(async src => {
    const image = new Image()
    image.src = src
    await image.decode()
    const { width, height } = image
    const context = new OffscreenCanvas(width, height).getContext('2d')!
    context.drawImage(image, 0, 0)
    return Array.from(context.getImageData(0, 0, width, height).data)
  }, 'data:image/png;base64,' + capture.toString('base64'))
}

function measureLight(data: number[]) {
  let luma = 0, amber = 0
  for (let i = 0; i < data.length; i += 4) {
    const red = data[i], green = data[i + 1], blue = data[i + 2]
    luma += .2126 * red + .7152 * green + .0722 * blue
    if (red > 175 && red - blue > 82) amber++
  }
  const count = data.length / 4
  return { meanLuma: luma / count, amberFraction: amber / count }
}

// Software compositing can round a paused channel by one level out of 255.
// Count pixels with a visible change, and require movement across the sample.
function changedFraction(before: number[], after: number[]) {
  expect(after.length).toBe(before.length)
  let changed = 0
  for (let i = 0; i < before.length; i += 4) {
    if (Math.abs(after[i] - before[i]) > 4 || Math.abs(after[i + 1] - before[i + 1]) > 4
      || Math.abs(after[i + 2] - before[i + 2]) > 4) changed++
  }
  return changed / (before.length / 4)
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
    await page.keyboard.press('0')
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
  await expect(freeze).toHaveAttribute('aria-label', de.resume + ' (F)')

  await page.keyboard.press(',')
  await page.getByText(de.settingsGroups.weather, { exact: true }).click()
  await time.click()
  await expect(time).toHaveAttribute('aria-pressed', 'false')
  await expect(time).toHaveAttribute('aria-busy', 'false')
  await expect(time).toContainText(de.afternoon)
  await expect(freeze).toHaveAttribute('aria-label', de.resume + ' (F)')
  await freeze.click()
  await page.keyboard.press('Escape')
  await expect(freeze).toHaveAttribute('aria-label', de.freeze + ' (F)')
  await page.keyboard.press('f')
  await expect(freeze).toHaveAttribute('aria-label', de.resume + ' (F)')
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
    await expect(freeze).toHaveAttribute('aria-label', de.freeze + ' (F)')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await expect(time).toHaveAttribute('aria-busy', 'false')
    await expect(freeze).toHaveAttribute('aria-label', de.resume + ' (F)')
    // Use photo mode so that the gate and approach arrows cannot mask changes
    // in the stack, platform lighting or snow. The weather controls stay active.
    await page.keyboard.press('p')
    await expect(page.locator('#overlay')).toBeHidden()
    const stack = async () => pixels(page, await page.screenshot({ clip: { x: 208, y: 115, width: 130, height: 118 } }))
    // Sample the ruins upwind, where steam cannot mask a stalled snow effect.
    const snow = async () => pixels(page, await page.screenshot({ clip: { x: 140, y: 65, width: 86, height: 76 } }))
    const dusk = measureLight(await stack())
    await page.keyboard.press('t')
    await expect(time).toHaveAttribute('aria-busy', 'false')
    await expect(time).toContainText(de.afternoon)
    const still = await stack()
    const frozenSnow = await snow()
    const afternoon = measureLight(still)
    expect(afternoon.meanLuma - dusk.meanLuma).toBeGreaterThan(45)
    expect(dusk.amberFraction - afternoon.amberFraction).toBeGreaterThan(.02)
    expect(changedFraction(still, await stack())).toBe(0)
    expect(changedFraction(frozenSnow, await snow())).toBe(0)
    // Let several weather updates reach the canvas, then freeze again before
    // capture. A continuously redrawn canvas can starve screenshots on CI.
    await page.keyboard.press('f')
    await expect(freeze).toHaveAttribute('aria-label', de.freeze + ' (F)')
    await page.evaluate(async () => {
      const frame = () => new Promise<number>(resolve => requestAnimationFrame(resolve))
      const start = await frame()
      let now = await frame()
      while (now - start < 120) now = await frame()
    })
    await page.keyboard.press('f')
    await expect(freeze).toHaveAttribute('aria-label', de.resume + ' (F)')
    expect(changedFraction(still, await stack())).toBeGreaterThan(.01)
    expect(changedFraction(frozenSnow, await snow())).toBeGreaterThan(.01)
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
  await expect(page.locator('[data-action="freeze"]')).toHaveAttribute('aria-label', de.resume + ' (F)')
  await page.keyboard.press(',')
  await page.getByText(de.settingsGroups.camera, {exact:true}).click()
  await page.getByRole('button', { name: de.photo }).click()
  await expect(page.locator('#overlay')).toBeHidden()
  await expect(page.locator('#yard')).toBeVisible()
  await page.keyboard.press('q')
  await page.keyboard.press('Escape')
  await expect(page.locator('#overlay')).toBeVisible()
  await expect.poll(() => bearing(page)).toBeCloseTo(start + 90)
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
})

test('help groups shortcuts one topic at a time and keeps the last topic in view on a short screen', async ({ page }) => {
  await openYard(page)
  await page.setViewportSize({ width: 640, height: 360 })
  await page.keyboard.press('h')
  const dialog = page.getByRole('dialog', { name: de.help })
  const topics = dialog.locator('details')
  const headings = dialog.locator('summary')
  const expanded = dialog.locator('details[open]')
  await expect(headings).toHaveText(de.directions.map(section => section.title))
  await expect(expanded).toHaveCount(0)
  await expect(headings.last()).toBeInViewport({ ratio: 1 })

  await page.keyboard.press('Tab')
  await expect(headings.first()).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(topics.first().locator('dl')).toBeVisible()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  await expect(expanded).toHaveCount(1)
  await expect(topics.nth(1).locator('dl')).toBeVisible()
  await page.keyboard.press('Space')
  await expect(expanded).toHaveCount(0)

  await headings.last().click()
  await expect(topics.last().locator('dd').last()).toBeInViewport({ ratio: 1 })
  await expect(dialog.locator('header')).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await page.keyboard.press('h')
  await expect(headings.first()).toBeVisible()
  await expect(expanded).toHaveCount(0)
  await expect(headings.first()).toBeInViewport({ ratio: 1 })
})

test('settings opens one group at a time and keeps yard actions accessible on a short screen', async ({ page }) => {
  await openYard(page)
  await page.setViewportSize({ width: 640, height: 360 })
  const menu = page.getByRole('dialog', { name: de.settings })
  const headings = menu.locator('summary')
  const expanded = menu.locator('details[open]')
  await page.keyboard.press(',')
  await expect(headings).toHaveText(Object.values(de.settingsGroups))
  await expect(expanded).toHaveCount(0)
  await expect(headings.first()).toBeFocused()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Tab')
  await expect(menu.locator('[data-action="audio"]')).toBeFocused()
  await expect(menu.locator('[data-action="captions"]')).toBeInViewport({ ratio: 1 })
  await expect(headings.last()).toBeInViewport({ ratio: 1 })
  await headings.last().click()
  await expect(expanded).toHaveCount(1)
  await expect(menu.locator('[data-action="audio"]')).toBeHidden()
  await expect(menu.getByText(de.motionOff)).toBeInViewport({ ratio: 1 })
  await expect(menu.locator('header')).toBeInViewport({ ratio: 1 })
  await expect(menu.locator('footer')).toHaveCount(0)
  await expect(menu.locator('[data-action="photo"]')).toBeInViewport({ ratio:1 })
  await page.keyboard.press('Space')
  await expect(expanded).toHaveCount(0)
  await page.keyboard.press('Space')
  await expect(expanded).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await page.keyboard.press(',')
  await expect(headings.first()).toBeFocused()
  await expect(expanded).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('#pause [data-pause="controls"]').click()
  await expect(menu).toBeHidden()
  await expect(page.getByRole('dialog', { name: de.help })).toBeVisible()
})

test('a missing graphics context presents a localized error and retry button', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await page.goto('./#yard')
  await expect(page.locator('#status')).toContainText(de.error)
  await expect(page.getByRole('button', { name: de.retry })).toBeVisible()
})

test('the briefing and order plans show the live station, schedule and prices without spending', async ({ page }) => {
  await openYard(page)
  const { station, waves, budget, costs, delivery, departureSeconds } = mission
  const funds = page.locator('.funds')
  const outline = page.locator('#selected')
  const position = await outline.getAttribute('points')
  await expect(funds).toContainText(String(budget.rm))
  await expect(funds).toContainText(String(budget.commandPoints))
  const balances = await funds.textContent()
  await expect(page.locator('#forecast [data-threat="infantry"] svg')).toBeVisible()

  await page.keyboard.press('b')
  const briefing = page.locator('#briefing')
  await expect(briefing).toBeVisible()
  await expect(briefing).toContainText(clockTime(departureSeconds))
  await expect(briefing).toContainText(clockTime(delivery.arrivalSeconds))
  await expect(briefing).toContainText(clockTime(delivery.bookingClosesSeconds))
  const rows = briefing.locator('.wave-list li')
  await expect(rows).toHaveCount(waves.length)
  for (const [index, wave] of waves.entries()) {
    await expect(rows.nth(index).locator('time')).toHaveText(clockTime(wave.startSeconds))
    await expect(rows.nth(index).locator('span')).toHaveText(wave.count + ' ' + de.groups)
    const infantry = rows.nth(index).locator('.composition > :first-child')
    const count = preview(index + 1).infantry
    await expect(infantry).toHaveText(String(count))
    await expect(infantry.locator('svg')).toBeVisible()
    await expect(infantry).toHaveAccessibleName(new RegExp('^' + count + ' × ' + de.line))
  }
  await expect(rows.last().locator('[data-threat="infantry"]')).toHaveAttribute('title', [de.line, de.runner, de.guard].join(' · '))
  // The final wave includes every silhouette. Its total should still fit beside the count.
  const last = rows.last()
  expect(await last.evaluate(row => row.querySelector('span')!.offsetTop === row.querySelector('time')!.offsetTop)).toBe(true)
  await expect(briefing.locator('#remaining')).toHaveText(station.initial + ' / ' + station.initial)
  await expect(briefing.locator('[data-play="retry"]')).toHaveCount(0)
  await page.keyboard.press('2')
  await page.keyboard.press('Escape')
  await expect(briefing).toBeHidden()
  await page.locator('.wave').click()
  await expect(briefing).toBeVisible()
  await briefing.getByRole('button', { name: de.close }).click()
  await expect(briefing).toBeHidden()

  const order = page.locator('#order')
  for (const [key, values] of [
    ['build', [costs.occupy, costs.build]],
    ['upgrade', [costs.capacity, costs.range]],
    ['request', [costs.delivery, costs.priorityPoints + ' ' + de.pointUnit, clockTime(delivery.bookingClosesSeconds)]],
  ] as const) {
    await page.locator('.orders [data-order=' + key + ']').click()
    await expect(order).toBeVisible()
    for (const value of values) await expect(order).toContainText(String(value))
    await page.keyboard.press('Escape')
    await expect(order).toBeHidden()
  }
  await expect(funds).toHaveText(balances!)
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
  await expect(outline).toHaveAttribute('points', position!)
})

test('the muted mission HUD leaves the objective, clock and workshop clear on Low', async ({ page }) => {
  await openYard(page)
  const overlay = page.locator('#overlay')
  const radio = page.locator('#subtitle')
  const workshop = page.locator('#selected')
  const clock = page.locator('.timetable')
  const audio = page.locator('[data-action="audio"]')
  await expect(overlay).toHaveAttribute('data-flight', 'passing')
  await expect(audio).toHaveAttribute('aria-pressed', 'false')
  const points = page.locator('.funds').getByLabel(de.points, { exact: false })
  await points.focus()
  await expect(points.locator('small')).toBeVisible()
  await page.keyboard.press(',')
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await page.locator('#quality').selectOption('low')
  await expect(page.locator('#settings')).toBeHidden()
  const objective = page.locator('.wave')
  await expect(objective).toBeInViewport({ ratio: 1 })
  await expect(objective).toContainText(de.objective)
  await expect(objective).toContainText(clockTime(mission.departureSeconds))
  await expect(clock).toBeInViewport({ ratio: 1 })
  await expect(clock).toContainText(clockTime(mission.delivery.arrivalSeconds))
  await expect(page.locator('.overview')).toBeInViewport({ ratio: 1 })
  await expect(radio).toBeInViewport({ ratio: 1 })
  for (const line of de.message) await expect(radio).toContainText(line)
  expect(await radio.evaluate(node => [...node.children].every(line =>
    line.clientHeight <= Math.ceil(parseFloat(getComputedStyle(line).lineHeight)) && line.scrollWidth <= line.clientWidth
  ))).toBe(true)
  await page.keyboard.press('u')
  await expect(radio).toBeHidden()
  await expect(clock).toBeVisible()
  await page.keyboard.press('u')
  await expect(radio).toBeVisible()
  await page.keyboard.press('3')
  await expect(page.locator('#object')).toHaveText(de.buildings.depot)
  await page.keyboard.press('1')
  for (let i = 0; i < 6; i++) await page.keyboard.press('=')
  await expect(page.locator('[data-action="zoomReset"]')).toHaveText('185%')
  const box = (await workshop.boundingBox())!
  for (const panel of [radio, objective, clock, page.locator('.tools'), page.locator('.selection')]) {
    const rect = (await panel.boundingBox())!
    expect(rect.x >= box.x + box.width || rect.x + rect.width <= box.x
      || rect.y >= box.y + box.height || rect.y + rect.height <= box.y).toBe(true)
  }
  await page.keyboard.press('0')
  await expect(workshop).toBeHidden()
  await page.keyboard.press('g')
  await expect(page.locator('[data-action="freeze"]')).toHaveAttribute('aria-label', de.freeze + ' (F)')
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(page.locator('#object')).toHaveText(de.buildings.workshop)
  await expect(overlay).toHaveAttribute('data-flight', 'passing')
  await expect(audio).toHaveAttribute('aria-pressed', 'false')
  // Repeat the first turn and the cursor-centred zoom from the benchmark.
  await page.keyboard.press('f')
  await page.keyboard.press('r')
  await page.keyboard.press('-')
  await page.keyboard.press('-')
  // The zoom label can reach 80% one frame before the turn is drawn.
  // Aim the wheel at the roof in the new view.
  const start = await bearing(page)
  await page.keyboard.press('e')
  await expect.poll(() => bearing(page)).toBeCloseTo(start - 90)
  await expect(page.locator('[data-action="zoomReset"]')).toHaveText('80%')
  const wide = (await workshop.boundingBox())!
  await page.mouse.move(wide.x + wide.width / 2, wide.y + wide.height / 2)
  for (let i = 0; i < 4; i++) await page.mouse.wheel(0, -180)
  await expect(page.locator('[data-action="zoomReset"]')).toHaveText('185%')
  const funds = (await page.locator('.funds').boundingBox())!
  expect((await workshop.boundingBox())!.y).toBeGreaterThan(funds.y + funds.height)
})

test('an unavailable audio device leaves the radio text and camera usable', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, 'AudioContext', { value: undefined }) })
  await openYard(page)
  await page.keyboard.press('Shift+m')
  await expect(page.locator('#sound-error')).toHaveText(de.noAudio)
  await expect(page.locator('#sound-error')).toBeVisible()
  await expect(page.locator('[data-action="audio"]')).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('#subtitle')).toBeVisible()
  await page.keyboard.press('2')
  await expect(page.locator('#object')).toHaveText(de.buildings.store)
})
