/** @file Check station continuity, resource release and archive access on the production build. */

import { expect, test } from '@playwright/test'
import { archiveIds, archiveRoles, archiveText as text } from '../../src/content/archive'
import { films } from '../../src/content/archiveFilms'
import { de } from '../../src/content/de'
import { countContexts, watchResources } from './archiveResources'
import { journey, prepared, restore, yardState } from './stationDriver'

test('repeated inspections preserve the complete station run', async ({ browser }) => {
  test.setTimeout(240_000)
  const ordinary = await journey(browser, false)
  const visited = await journey(browser, true)
  // Nine wave clears, the radio call and its reply, then the passenger default.
  expect(new Set(ordinary.saves).size).toBe(12)
  expect(JSON.parse(ordinary.saves[0])).toMatchObject({ difficulty: 'soldier', seed: 1942, training: false })
  expect(visited).toEqual(ordinary)
  expect(visited.discovery).toHaveLength(12)
  expect(new Set(visited.discovery)).toEqual(new Set(archiveIds))
})

test('twenty archive visits release the scene, audio and listeners while preserving the paused yard', async ({ page }) => {
  test.setTimeout(180_000)
  await page.setViewportSize({ width: 640, height: 360 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await countContexts(page)

  // Restore through the title so the yard, its discoveries and its save are all real.
  const session = prepared()
  session.advance(209_000 / session.speed)
  await restore(page, session)
  await page.keyboard.press('Shift+m')
  await expect(page.locator('[data-action="audio"]')).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('l')
  await page.locator('#order [data-issue="priority"]').click()
  await expect(page.locator('[data-play="undo"]')).toContainText(de.pending + ' · 1')
  const heading = await page.locator('#needle').getAttribute('transform')
  await page.keyboard.press('e')
  await page.keyboard.press('2')
  await expect(page.locator('#object')).toHaveText(de.buildings.store)
  await expect(page.locator('#needle')).not.toHaveAttribute('transform', heading!)
  await expect(page.locator('#selected')).toHaveAttribute('points', /.+/)
  await expect(page.locator('.speed')).toHaveText('3×')
  const before = await yardState(page)
  await page.keyboard.press('F2')
  const stand = page.locator('[data-object="archive"]')
  await expect(stand).toBeVisible()

  async function inspect(id: 'truck' | 'line') {
    await page.locator(`#archive [data-file="${id}"]`).click()
    await expect(page.locator(`#archive .stage[data-subject="${id}"][data-state="ready"]`)).toBeVisible()
  }
  async function close() {
    await page.keyboard.press('Escape')
    await expect(page.locator('#archive')).toBeHidden()
    await expect(stand).toBeFocused()
  }

  // Load both lazy modules and initialize sound before measuring the stable listener count.
  await page.keyboard.press('9')
  await inspect('truck')
  await inspect('line')
  await close()
  const observer = await watchResources(page)
  try {
    const baseline = await observer.afterClose()
    expect(baseline).toEqual({
      engines: 1, contexts: 1, scenes: 1, yard: true, audio: 0,
      created: 0, disposed: 0, retained: 0, listeners: expect.any(Number),
    })
    for (let visit = 1; visit <= 20; visit++) {
      await page.keyboard.press('9')
      for (const id of ['truck', 'line'] as const) {
        await inspect(id)
        expect(await observer.read()).toEqual({
          engines: 1, contexts: 1, scenes: 2, yard: true, audio: 1,
          created: visit, disposed: visit - 1, retained: 1,
        })
      }
      await close()
      await expect.poll(observer.afterClose, { timeout: 5000 }).toEqual({ ...baseline, created: visit, disposed: visit })
    }
  } finally {
    await observer.stop()
  }

  await page.locator('#bunker .room [data-room="yard"]').click()
  await expect(page.locator('#yard')).toBeFocused()
  expect(await yardState(page)).toEqual(before)
})

test.describe('archive layout', () => {
  test.use({ hasTouch: true, reducedMotion: 'reduce' })

  for (const [width, height] of [[375, 667], [640, 360], [1280, 720], [1920, 1080]]) {
    test(`labels and focus stay inside the archive at ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height })
      await page.addInitScript(() => {
        const ids = ['outpost']
        localStorage.setItem('feldgrau.stalingrad.units', JSON.stringify({ version: 1, discovered: ids, read: ids, viewed: ids }))
      })
      await page.goto('./#yard')
      await page.locator('[data-entry="bunker"]').click()
      await expect(page.locator('#bunker .room')).toBeVisible()
      await page.keyboard.press('9')
      const dialog = page.getByRole('dialog', { name: text.title })
      const last = dialog.locator('[data-file="flight"]')
      const outpost = dialog.locator('[data-file="outpost"]')
      await expect(outpost).toBeFocused()
      for (const [i, id] of archiveIds.entries()) {
        if (id === 'outpost') continue
        const { side, category } = archiveRoles[id]
        const number = String(i + 1).padStart(2, '0')
        const label = [text.sides[side], text.categories[category], text.file + ' ' + number].join(' · ')
        await expect(dialog.locator(`[data-file="${id}"][data-locked]`)).toHaveAccessibleName(label)
      }

      async function wrapFocus(first: string) {
        await expect(last).toBeFocused()
        await expect(last).toBeInViewport({ ratio: .99 })
        await page.keyboard.press('Tab')
        await expect(dialog.locator(first)).toBeFocused()
        await page.keyboard.press('Shift+Tab')
        await expect(last).toBeFocused()
      }

      await page.keyboard.press('ArrowLeft')
      await page.keyboard.press('ArrowLeft')
      await wrapFocus('[data-close]')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('ArrowRight')
      await expect(outpost).toBeInViewport({ ratio: .99 })
      await outpost.tap()
      await expect(dialog.locator('.stage')).toHaveAttribute('data-state', 'ready')
      await expect(dialog.locator('[data-index]')).toBeFocused()
      await page.keyboard.press('Shift+Tab')
      await wrapFocus('[data-index]')
      await expect(dialog.locator('.sheet h2')).toHaveText(archiveRoles.outpost.name)
      await page.evaluate(() => document.fonts.ready)
      await expect(dialog.locator('.sheet h2')).toBeInViewport({ ratio: .99 })
      expect(await dialog.locator('header, .sheet, h2, button:visible').evaluateAll(nodes =>
        nodes.filter(el => el.scrollWidth > el.clientWidth + 1 ||
          (el.matches('button') && el.scrollHeight > el.clientHeight + 1)).map(el => el.outerHTML.slice(0, 100))
      )).toEqual([])

      await dialog.locator('[data-film]').click()
      await expect(dialog).toHaveAttribute('data-view', 'film')
      const caption = dialog.locator('.legend p')
      const skip = dialog.locator('[data-skip]')
      for (const [i, beat] of films.outpost.beats.entries()) {
        if (i) await dialog.locator('[data-next]').tap()
        await expect(caption).toHaveText(beat)
        await page.evaluate(() => document.fonts.ready)
        await expect(caption).toBeInViewport({ ratio: .99 })
        await expect(skip).toBeInViewport({ ratio: .99 })
        expect(await caption.evaluate(line => {
          const box = line.getBoundingClientRect()
          const others = line.closest('dialog')!.querySelectorAll('header, .stage, .roster, [data-next], [data-skip]')
          return line.scrollWidth <= line.clientWidth && line.scrollHeight <= line.clientHeight &&
            [...others].every(other => [...other.getClientRects()].every(r =>
              box.right <= r.left || r.right <= box.left || box.bottom <= r.top || r.bottom <= box.top))
        }), `caption ${i + 1} fits and clears the model and controls`).toBe(true)
      }
      await skip.tap()
      await expect(dialog).toHaveAttribute('data-view', 'desk')
      await dialog.locator('[data-index]').click()
      await expect(outpost).toBeFocused()
      await dialog.locator('[data-close]').tap()
      await expect(page.locator('[data-object="archive"]')).toBeFocused()
    })
  }
})
