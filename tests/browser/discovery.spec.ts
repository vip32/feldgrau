/** @file Checks station discoveries, quiet checkpoint recovery and first-sighting notices in Chromium. */

import { expect, test, type Page } from '@playwright/test'
import { archiveRoles } from '../../src/content/archive'
import { ticksPerSecond } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'

const slot = 'feldgrau.stalingrad.checkpoint'
const collection = 'feldgrau.stalingrad.units'
const notice = '[data-discovery]'
const direct = '[data-entry="direct"]'
const room = '[data-entry="bunker"]'
const enter = '#bunker .room [data-room="yard"]'

test.use({ reducedMotion: 'reduce', viewport: { width: 640, height: 360 } })

function ids(page: Page) {
  return page.evaluate(key => JSON.parse(localStorage.getItem(key) ?? '{}').discovered ?? [], collection)
}

async function start(page: Page) {
  await page.goto('./#yard')
  await page.locator(direct).click()
  await page.locator('#deployment [data-deploy]').click()
  await expect(page.locator('#yard')).toBeFocused()
}

// Use a real checkpoint from the end of wave three. Do not fast-forward the browser into the radio choice.
async function checkpoint(page: Page, corrupt = false) {
  const session = new Session()
  for (const id of ['store', 'depot']) {
    session.order({ kind: 'occupy', id })
    session.order({ kind: 'capacity', id })
  }
  session.toggle()
  session.advance(209_000)
  const data = JSON.parse(session.saved!)
  expect(data.wave).toBe(3)
  if (corrupt) data.wave = 4
  const saved = JSON.stringify(data)
  await page.addInitScript(({ slot, saved }) => localStorage.setItem(slot, saved), { slot, saved })
  await page.goto('./#yard')
  await expect(page.locator('#opening')).toBeVisible()
  return saved
}

// Step only the mission clock. Let the first resumed frame establish its time reference.
async function advance(page: Page, ms: number) {
  await page.evaluate(async elapsed => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const now = performance.now() + elapsed
    performance.now = () => now
  }, ms)
}

test('direct entry awards the pair once and leaves the yard and subtitles usable', async ({ page }) => {
  await start(page)
  expect(await ids(page)).toEqual(['stuka'])
  const card = page.locator(notice)
  await expect(card).toContainText(archiveRoles.stuka.name)
  await expect(card.locator('svg')).toBeVisible()
  await expect(page.locator('#subtitle')).toBeVisible()
  const caption = (await page.locator('#subtitle').boundingBox())!
  const box = (await card.boundingBox())!
  expect(box.y + box.height).toBeLessThan(caption.y)
  await page.keyboard.press('F2')
  await expect(card).toHaveCount(0)
  await page.locator(enter).click()
  await expect(page.locator('#yard')).toBeFocused()
  await expect(card).toHaveCount(0)
  await page.keyboard.press('z')
  await page.locator('[data-site-choice="store"]').click()
  await page.locator('[data-issue="occupy"]').click()
  await expect(card).toContainText(archiveRoles.crew.name)
  expect(await ids(page)).toEqual(['stuka', 'roof'])
  await page.keyboard.press('p')
  await expect(card).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(card).toHaveCount(0)
})

test('bunker visits and a replayed title film cannot award the pair', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#yard')
  await page.locator(room).click()
  expect(await ids(page)).toEqual([])
  await page.locator('[data-room="title"]').click()
  await page.locator('[data-entry="watch"]').click()
  await expect(page.locator('#opening')).toHaveAttribute('data-stage', 'film')
  await page.keyboard.press('Escape')
  await expect(page.locator('#dossier')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator(room).click()
  expect(await ids(page)).toEqual([])
  await page.locator(enter).click()
  await page.locator('#deployment [data-deploy]').click()
  await expect.poll(() => ids(page)).toEqual(['stuka'])
})

test('only applied reservations count and simultaneous crew deployments produce one notice', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await start(page)
  await page.keyboard.press('v')
  await page.keyboard.press('v')
  for (const id of ['store', 'tower', 'grid2']) {
    await page.keyboard.press('z')
    await page.locator('[data-site-choice="' + id + '"]').click()
    await page.locator(id === 'grid2' ? '[data-issue="build"]' : '[data-issue="occupy"]').click()
  }
  await page.locator('[data-play="undo"]').click()
  expect(await ids(page)).toEqual(['stuka'])
  await page.keyboard.press('Escape')
  await expect(page.locator('#yard')).toBeFocused()
  await page.keyboard.press('v')
  await expect(page.locator(notice)).toContainText(archiveRoles.crew.name)
  expect(await page.locator(notice).count()).toBe(1)
  await expect(page.locator('#yard')).toBeFocused()
  expect(await ids(page)).toEqual(['stuka', 'roof', 'tower'])
  await expect(page.locator(notice)).toHaveCount(0)
})

test('bunker retry restores the pair first, then only validated encounters, silently', async ({ page }) => {
  const saved = await checkpoint(page)
  await page.locator(room).click()
  await page.keyboard.press('5')
  await page.locator('[data-issue="reserve"]').click()
  expect(await ids(page)).toEqual([])
  await page.keyboard.press('8')
  await page.locator('[data-room="retry"]').click()
  await expect(page.locator('#yard')).toBeFocused()
  expect(await ids(page)).toEqual(['stuka', 'roof', 'line', 'runner', 'truck'])
  await expect(page.locator(notice)).toHaveCount(0)
  expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBe(saved)
})

test('continue recovers silently and a live dispatch in the bunker stays quiet', async ({ page }) => {
  await checkpoint(page)
  await page.locator('[data-entry="continue"]').click()
  await expect(page.locator('#yard')).toBeFocused()
  expect(await ids(page)).toEqual(['stuka', 'roof', 'line', 'runner', 'truck'])
  await expect(page.locator(notice)).toHaveCount(0)
  await page.keyboard.press('v')
  await page.keyboard.press('F2')
  await page.keyboard.press('5')
  await page.locator('[data-issue="reserve"]').click()
  expect(await ids(page)).toEqual(['stuka', 'roof', 'line', 'runner', 'truck', 'reserve'])
  await page.locator(enter).click()
  await expect(page.locator('#yard')).toBeFocused()
  await expect(page.locator(notice)).toHaveCount(0)
})

for (const corrupt of [true, false]) {
  test((corrupt ? 'rejected' : 'discarded') + ' history never awards files on fresh entry', async ({ page }) => {
    await checkpoint(page, corrupt)
    await page.locator(direct).click()
    if (!corrupt) await page.locator('[data-play="reset"]').click()
    await page.locator('#deployment [data-deploy]').click()
    await expect(page.locator('#yard')).toBeFocused()
    expect(await ids(page)).toEqual(['stuka'])
  })
}

test('a wave finale clears notices but keeps the discovery made on its first frame', async ({ page }) => {
  const reference = new Session()
  reference.order({ kind: 'occupy', id: 'store' })
  reference.toggle()
  reference.advance(65_000)
  const clearTick = new Session(reference.saved).run.tick

  await start(page)
  await page.keyboard.press('z')
  await page.locator('[data-site-choice="store"]').click()
  await page.locator('[data-issue="occupy"]').click()
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await advance(page, 0)
  await page.keyboard.press('v')
  await advance(page, clearTick * 1000 / ticksPerSecond)
  await expect(page.locator('#overlay')).toHaveAttribute('data-finale', '')
  // Sample immediately. Waiting for the notice to time out would hide the regression.
  expect(await page.locator(notice).count()).toBe(0)
  expect(await ids(page)).toEqual(['stuka', 'roof', 'line'])
})

test('triple-speed discoveries survive compact play, defeat, yard retry, restart and reload', async ({ page }) => {
  await start(page)
  await page.keyboard.press('j')
  await page.keyboard.press('j')
  await page.keyboard.press('v')
  await page.keyboard.press('Tab')
  await expect(page.locator('#overlay')).toHaveAttribute('data-minimal', '')
  await advance(page, 11_000)
  await expect.poll(() => ids(page)).toEqual(['stuka', 'line'])
  await expect(page.locator(notice)).toHaveCount(0)
  await page.keyboard.press('Tab')
  await advance(page, 40_000)
  await expect(page.locator('#outcome[data-status="stationLost"]')).toBeVisible()
  const found = ['stuka', 'line', 'runner']
  expect(await ids(page)).toEqual(found)
  await expect(page.locator(notice)).toHaveCount(0)
  await page.locator('#order [data-play="retry"]').click()
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'paused')
  expect(await ids(page)).toEqual(found)
  await expect(page.locator(notice)).toHaveCount(0)
  await page.keyboard.press('b')
  await page.locator('#briefing [data-play="restart"]').click()
  await page.locator('[data-play="reset"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
  expect(await ids(page)).toEqual(found)
  await page.reload()
  await page.locator(direct).click()
  await page.locator('#deployment [data-deploy]').click()
  await expect(page.locator('#yard')).toBeFocused()
  expect(await ids(page)).toEqual(found)
  await expect(page.locator(notice)).toHaveCount(0)
})

test('blocked storage keeps discoveries in memory across title replay', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('Unavailable') } })
  })
  await start(page)
  await expect(page.locator(notice)).toContainText(archiveRoles.stuka.name)
  await page.keyboard.press('F2')
  await page.locator('[data-room="title"]').click()
  await page.locator(direct).click()
  await expect(page.locator('#yard')).toBeFocused()
  await expect(page.locator(notice)).toHaveCount(0)
})
