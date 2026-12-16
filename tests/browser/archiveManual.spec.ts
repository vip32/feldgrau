/** @file Exercise the illustrated station files and paper examples on the borrowed production canvas. */

import { expect, test, type Page } from '@playwright/test'
import { fileFor, archiveIds, archiveValues, examples, type ArchiveId } from '../../src/content/archive'
import { refinement } from '../../src/content/refinement'
import { Session } from '../../src/simulation/session'

const saveKey = 'feldgrau.stalingrad.checkpoint'
const stage = '#archive .stage'
const prints = '#archive canvas[data-plate]'
test.use({ reducedMotion: 'reduce' })

async function visit(page: Page, saved: string | null = null) {
  await page.addInitScript(({ ids, saved, saveKey }) => {
    localStorage.setItem('feldgrau.stalingrad.units', JSON.stringify({ version: 1, discovered: ids, read: ids, viewed: ids }))
    if (saved) localStorage.setItem(saveKey, saved)
  }, { ids: archiveIds, saved, saveKey })
  await page.goto('./#yard')
  await page.locator(saved ? '[data-entry="continue"]' : '[data-entry="direct"]').click()
  if (!saved) await page.locator('#deployment [data-deploy]').click()
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', saved ? 'paused' : 'ready')
  await page.keyboard.press('F2')
  await expect(page.locator('#bunker .room')).toBeVisible()
  await page.keyboard.press('9')
}

async function inspect(page: Page, id: ArchiveId) {
  const file = fileFor(id)
  await page.locator('#archive [data-file="' + file + '"]').click()
  if (file === 'crew') await page.locator('#archive [data-example]').selectOption(id)
  await expect(page.locator(stage)).toHaveAttribute('data-subject', id)
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'ready')
}

async function hashes(page: Page) {
  await expect(page.locator(prints)).toHaveCount(3)
  return page.locator(prints).evaluateAll(nodes => Promise.all(nodes.map(async node => {
    const canvas = node as HTMLCanvasElement
    const pixels = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height)
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', pixels.data))).join(',')
  })))
}

async function orbit(page: Page) {
  return page.locator(stage).evaluate(node => {
    const { yaw, elevation, zoom, variant, portrait } = (node as HTMLElement).dataset
    return { yaw, elevation, zoom, variant, portrait }
  })
}

test('changing a mastered crew redraws all three plates and Escape restores a single portrait', async ({ page }) => {
  await visit(page)
  await inspect(page, 'tower')
  await page.locator('[data-configuration]').selectOption('capacity-mastered')
  await expect(page.locator(stage)).toHaveAttribute('data-variant', 'capacity-mastered')
  await expect(page.locator('[data-facts] dd').last()).toBeInViewport({ ratio: .99, timeout: 1_000 })
  await expect(page.locator('[data-manual]')).toBeVisible()
  await page.locator('[data-manual]').click()
  const beforeHashes = await hashes(page)
  await page.locator('[data-member="2"]').click()
  await expect(page.locator(stage)).toHaveAttribute('data-portrait', '2')
  const afterHashes = await hashes(page)
  expect(afterHashes.map((hash, i) => hash !== beforeHashes[i])).toEqual([true, true, true])
  await page.locator('[data-desk]').click()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('+')
  await expect(page.locator(stage)).toHaveAttribute('data-zoom', '1.25')
  const beforeOrbit = await orbit(page)
  await page.locator('[data-manual]').click()
  expect(await hashes(page)).toEqual(afterHashes)
  await page.locator('[data-demo]').click()
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-demo]')).toBeFocused()
  await page.locator('[data-desk]').click()
  await expect(page.locator('[data-manual]')).toBeFocused()
  const afterOrbit = await orbit(page)
  expect(afterOrbit).toEqual(beforeOrbit)
  await page.keyboard.press('Escape')
  await expect(page.locator('#archive')).toBeHidden()
})

test('all twelve examples advance in labelled stills without changing a continued mission', async ({ page }) => {
  const prior = new Session()
  prior.run.ruleVersion = 8
  prior.order({ kind: 'occupy', id: 'store' })
  prior.order({ kind: 'capacity', id: 'store' })
  prior.toggle()
  prior.advance(65_000)
  expect(prior.saved).toBeTruthy()
  await visit(page, prior.saved)
  const elapsed = await page.locator('#elapsed').textContent()
  const funds = await page.locator('#money').textContent()
  for (const id of archiveIds) {
    await inspect(page, id)
    if (id === 'tower') {
      await page.locator('[data-configuration]').selectOption('aa')
      await expect(page.locator(stage)).toHaveAttribute('data-variant', 'aa')
      await expect(page.locator('[data-facts]')).toContainText(archiveValues.cover)
      await expect(page.locator('[data-facts]')).not.toContainText(archiveValues.relief)
    }
    const values = page.locator('[data-facts]')
    await expect(values).toContainText(refinement.soldier)
    const desk = await values.innerText()
    const before = await orbit(page)
    await page.locator('[data-manual]').click()
    await expect(page.locator(prints)).toHaveCount(3)
    expect(await values.innerText()).toBe(desk)
    await page.locator('[data-demo]').click()
    for (const label of examples[id]) {
      await expect(page.locator('[data-demo-label]')).toContainText(label)
      await expect(page.locator('[data-sketch] > svg')).toBeVisible()
      await expect(page.locator(prints).first()).toBeHidden()
      await page.locator('[data-demo-next]').click()
    }
    await expect(page.locator('[data-demo]')).toBeFocused()
    await page.locator('[data-desk]').click()
    expect(await orbit(page)).toEqual(before)
  }
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'paused')
  await expect(page.locator('#elapsed')).toHaveText(elapsed!)
  await expect(page.locator('#money')).toHaveText(funds!)
  expect(await page.evaluate(key => localStorage.getItem(key), saveKey)).toBe(prior.saved)
})

test('animation completes on a motionless model and can be replayed and skipped on short screens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await visit(page)
  await inspect(page, 'truck')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator(stage)).not.toHaveAttribute('data-yaw', '34')
  const before = await orbit(page)
  await page.setViewportSize({ width: 640, height: 360 })
  await page.locator('[data-values]').click()
  await expect(page.locator('[data-facts] dd').last()).toBeInViewport({ ratio: .99 })
  await page.locator('[data-manual]').click()
  await page.locator('[data-demo]').click()
  await expect(page.locator('[data-demo-skip]')).toBeInViewport({ ratio: .99 })
  await expect(page.locator('[data-demo-next]')).toBeHidden()
  await expect(page.locator('[data-demo-label]')).toContainText(examples.truck[2])
  await expect(page.locator('[data-demo]')).toBeFocused()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('[data-demo]').click()
  await expect(page.locator('[data-demo-skip]')).toBeInViewport({ ratio: .99 })
  await page.locator('[data-demo-skip]').click()
  await page.locator('[data-desk]').click()
  expect(await orbit(page)).toEqual(before)
})

test('late drawings close without replacing the next member and a partial print can retry', async ({ page }) => {
  await visit(page)
  await inspect(page, 'outpost')
  await page.evaluate(() => {
    const held: ImageBitmap[] = []
    const print = window.createImageBitmap.bind(window)
    let count = 0
    const pause = new Promise<void>(resolve => { Reflect.set(window, 'release', resolve) })
    Reflect.set(window, 'held', held)
    window.createImageBitmap = new Proxy(print, {
      async apply(target, host, args) {
        if (!(args[0] instanceof ImageData)) return Reflect.apply(target, host, args)
        const index = count++
        if (index === 6) throw new Error('Simulated printing failure')
        const bitmap = await Reflect.apply(target, host, args)
        if (index < 3 || index === 7 || index === 8) held.push(bitmap)
        if (index < 3) await pause
        return bitmap
      },
    })
  })
  await page.locator('[data-manual]').click()
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'held').length)).toBe(3)
  await page.locator('[data-member="0"]').click()
  const portrait = await hashes(page)
  await page.evaluate(() => Reflect.get(window, 'release')())
  const released = () => page.evaluate(() =>
    (Reflect.get(window, 'held') as ImageBitmap[]).filter(image => !image.width).length)
  await expect.poll(released).toBe(3)
  expect(await hashes(page)).toEqual(portrait)
  await page.locator('[data-member="group"]').click()
  await expect(page.locator('[data-reprint]')).toBeVisible()
  await expect.poll(released).toBe(5)
  await page.locator('[data-reprint]').click()
  expect(await hashes(page)).not.toEqual(portrait)
})

test('a failed crew rebuild keeps the selected price on the sheet during retry', async ({ page }) => {
  await visit(page)
  await inspect(page, 'outpost')
  const rows = page.locator('#archive [data-facts] dd')
  const original = await rows.first().innerText()
  await page.evaluate(() => {
    const gl = document.querySelector<HTMLCanvasElement>('#yard')!.getContext('webgl2')!
    gl.createBuffer = () => {
      Reflect.deleteProperty(gl, 'createBuffer')
      throw new Error('Simulated allocation failure')
    }
  })
  await page.locator('#archive [data-configuration]').selectOption('capacity-mastered')
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'error')
  const price = await rows.first().innerText()
  expect(price).not.toEqual(original)
  await page.locator('#archive [data-retry]').click()
  await expect(page.locator(stage)).toHaveAttribute('data-variant', 'capacity-mastered')
  await expect(rows.first()).toHaveText(price)
})
