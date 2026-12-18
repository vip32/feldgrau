/** @file Compare suspended games, protected saves and replay choices before and after instruction. */

import { expect, test, type Page } from '@playwright/test'
import { de } from '../../src/content/de'
import { advance, prepared, restore, yardState } from './stationDriver'
import { openIndex, practice, pick } from './tutorialDriver'

test.use({ reducedMotion: 'reduce', viewport: { width: 800, height: 450 } })

async function records(page: Page) {
  return page.evaluate(() => ['checkpoint','units','research'].map(key =>
    localStorage.getItem('feldgrau.stalingrad.' + key)))
}

async function visit(page: Page) {
  const before = await records(page)
  await page.keyboard.press('8')
  await page.locator('#tutorial [data-quick]').click()
  const skip = page.locator('#tutorial [data-skip-lesson]')
  await skip.click()
  await page.locator('[data-skip-film]').click()
  await pick(page,'build','left','confirm')
  await page.locator('#tutorial [data-retry]').click()
  await pick(page,'build','right','confirm')
  await page.locator('#tutorial [data-next]').click()
  await skip.click()
  await skip.click()
  await advance(page, 180_000)
  expect(await records(page)).toEqual(before)
  await page.locator('[data-enter-mission]').click()
  await expect(page.locator('#yard')).toBeFocused()
}

test('a practice purchase never joins the real queue', async ({page}) => {
  const session = prepared(false)
  session.advance(20_000)
  await restore(page,session)
  await page.keyboard.press('l')
  await page.locator('[data-issue="delivery"]').click()
  const before = await yardState(page)
  await page.keyboard.press('Escape')
  await page.locator('#briefing [data-action="bunker"]').click()
  await page.locator('#order [data-action="confirmLeave"]').click()
  await visit(page)
  expect(await yardState(page)).toEqual(before)
  const undo = page.locator('[data-play="undo"]')
  await expect(undo).toBeVisible()
  await undo.click()
  await expect(undo).toBeHidden()
})

async function liveVisit(page: Page, withLesson: boolean) {
  await page.goto('./#yard')
  await page.locator('[data-entry="direct"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await advance(page, 0)
  await page.keyboard.press('v')
  await advance(page, 4000)
  await page.keyboard.press('2')
  const before = await yardState(page)
  await page.keyboard.press('F2')
  if (withLesson) await visit(page)
  else {
    await advance(page, 180_000)
    await page.locator('#bunker .room [data-room="yard"]').click()
  }
  expect(await yardState(page)).toEqual(before)
  await expect(page.locator('[data-play="toggle"]')).toHaveText(de.mode.playing)
  await advance(page, 2000)
  return yardState(page)
}

test('a visit with a lesson and an ordinary bunker visit return to the same live game', async ({page, browser}) => {
  const control = await browser.newPage({ reducedMotion:'reduce', viewport:{ width:800, height:450 } })
  try {
    const expected = await liveVisit(control, false)
    expect(await liveVisit(page, true)).toEqual(expected)
  } finally {
    await control.close()
  }
})

test('projector title preserves a save and only confirmed restart clears it', async ({page}) => {
  const session = prepared(false)
  session.advance(20_000)
  await restore(page, session)
  const saved = await records(page)
  await page.keyboard.press('F2')
  await page.keyboard.press('8')
  await page.locator('#tutorial [data-room="title"]').click()
  await expect(page.locator('[data-entry="continue"]')).toBeFocused()
  expect(await records(page)).toEqual(saved)
  await page.locator('[data-entry="bunker"]').click()
  await page.keyboard.press('8')
  await page.locator('#tutorial [data-room="restart"]').click()
  await expect(page.locator('#order')).toContainText(de.resetWarning)
  expect(await records(page)).toEqual(saved)
  await page.locator('#order [data-play="reset"]').click()
  await expect(page.locator('#deployment')).toBeVisible()
  expect((await records(page))[0]).toBeNull()
})

test('a pending decision protects the saved game at the projector', async ({page}) => {
  const session = prepared(false)
  session.advance(75_000)
  expect(session.run.radio).toBe('pending')
  await page.addInitScript(saved => localStorage.setItem('feldgrau.stalingrad.checkpoint', saved), session.saved!)
  await openIndex(page)
  await expect(page.locator('[data-quick]')).toBeDisabled()
  await expect(page.locator('[data-lesson]:enabled')).toHaveCount(0)
  await expect(page.locator('#tutorial [data-room="retry"]')).toBeVisible()
  expect((await records(page))[0]).toBe(session.saved)
})

test('the course works even with no storage or save slot', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get: () => { throw new DOMException('Unavailable') },
  }))
  await openIndex(page)
  await expect(page.locator('#tutorial [data-room="retry"]')).toHaveCount(0)
  await practice(page, 'objective')
  await pick(page,'objective','upper')
  await expect(page.locator('#tutorial')).toHaveAttribute('data-result','success')
})

test('a finished run returns to replay choices after lesson four', async ({page}) => {
  await page.goto('./#yard')
  await page.locator('[data-entry="direct"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await advance(page, 0)
  await page.keyboard.press('v')
  await advance(page, 150_000)
  await expect(page.locator('#outcome[data-status="stationLost"]')).toBeVisible()
  await page.locator('#order [data-action="bunker"]').click()
  await page.keyboard.press('8')
  const before = await records(page)
  await page.locator('[data-quick]').click()
  for (let i=0; i<4; i++) await page.locator('[data-skip-lesson]').click()
  await expect(page.locator('[data-enter-mission]')).toHaveCount(0)
  await page.locator('#tutorial [data-room="restart"]').click()
  await expect(page.locator('#order')).toContainText(de.resetWarning)
  await page.keyboard.press('Escape')
  expect(await records(page)).toEqual(before)
  await page.keyboard.press('8')
  await page.locator('#tutorial [data-room="retry"]').click()
  await expect(page.locator('[data-play="toggle"]')).toHaveText(de.mode.paused)
})
