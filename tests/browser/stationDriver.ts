/** @file Drive repeatable station runs through Chromium's mission, archive and save controls. */

import { expect, type Browser, type Page } from '@playwright/test'
import { de } from '../../src/content/de'
import type { Order } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { clock } from '../../src/ui/mission'

const toggle = '[data-play="toggle"]'
const slot = 'feldgrau.stalingrad.checkpoint'

/** From a loaded fresh title, accept the map's selected difficulty and skip the arrival if it plays. */
export async function deployFresh(page: Page): Promise<void> {
  await page.locator('[data-entry="bunker"]').click()
  await page.locator('[data-object="table"]').click()
  await page.locator('#deployment [data-deploy]').click()
  const skip = page.locator('#opening[data-stage="film"] [data-entry="skip"]')
  await skip.or(page.locator('#yard:focus')).waitFor()
  if (await skip.isVisible()) await skip.click()
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'ready')
  await expect(page.locator('#yard')).toBeFocused()
}

/** Start a 3× session with two upgraded posts and, by default, a booked delivery. */
export function prepared(book = true): Session {
  const session = new Session()
  for (const id of ['store', 'depot']) {
    expect(session.order({ kind: 'occupy', id })).toBe(true)
    expect(session.order({ kind: 'capacity', id })).toBe(true)
  }
  if (book) expect(session.order({ kind: 'delivery' })).toBe(true)
  session.speed = 3
  session.toggle()
  return session
}

/** Seed the empty slot with a real checkpoint and continue into tactical pause with the clock frozen. */
export async function restore(page: Page, session: Session): Promise<void> {
  expect(session.saved).toBeTruthy()
  await page.addInitScript(({ key, saved }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, saved)
  }, { key: slot, saved: session.saved! })
  await page.goto('./')
  await page.locator('[data-entry="continue"]').click()
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await expect(page.locator('#opening')).toBeHidden()
  await expect(page.locator('#dossier')).toBeHidden()
  await advance(page, 0)
}

/** Freeze the page clock or step it by wall milliseconds after the first resumed frame. WebGL draws remain real. */
export async function advance(page: Page, ms: number): Promise<void> {
  await page.evaluate(async elapsed => {
    if (elapsed) {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }
    const now = performance.now() + elapsed
    performance.now = () => now
  }, ms)
}

/** Snapshot the checkpoint, HUD, selected outline, camera and order indicators around a visit. */
export async function yardState(page: Page) {
  // Let a queued purchase and a changed selection reach the HUD before sampling.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  return page.evaluate(key => ({
    checkpoint: localStorage.getItem(key),
    mode: document.querySelector<HTMLElement>('#overlay')!.dataset.mode,
    compact: document.querySelector('#overlay')!.hasAttribute('data-minimal'),
    map: document.querySelector<HTMLElement>('#overlay')!.dataset.navigation,
    compass: document.querySelector('#needle')!.getAttribute('transform'),
    outline: [...document.querySelector<SVGPolygonElement>('#selected')!.points].map(({ x, y }) => [x, y]),
    fields: ['#elapsed', '.speed', '#object', '#money', '[data-play="undo"]', '[data-action="zoomReset"]']
      .map(selector => document.querySelector(selector)!.textContent),
  }), slot)
}

async function visit(page: Page) {
  const key = (name: string) => page.keyboard.press(name)
  const click = (selector: string) => page.locator(selector).click()
  await key('2')
  await expect(page.locator('#object')).toHaveText(de.buildings.store)
  const before = await yardState(page)
  await key('Escape')
  const plan = page.locator('#pause [data-pause="plan"]')
  await plan.click()
  const threats = page.locator('#briefing [data-section="threats"] summary')
  await threats.click()
  const truck = page.locator('#briefing [data-archive="truck"]')
  await truck.click()
  if (before.mode === 'ready') await expect(page.locator('#archive [data-file="truck"][data-locked]')).toBeFocused()
  else await expect(page.locator('#archive .stage[data-subject="truck"][data-state="ready"]')).toBeVisible()
  await key('Escape')
  await expect(truck).toBeFocused()
  await threats.click()
  await key('Escape')
  await expect(plan).toBeFocused()
  await key('Escape')
  await expect(page.locator('#yard')).toBeFocused()
  expect(await yardState(page)).toEqual(before)

  await key('F2')
  await expect(page.locator('#bunker .room')).toBeVisible()
  await key('9')
  await click('#archive [data-file="stuka"]')
  await expect(page.locator('#archive .stage[data-subject="stuka"][data-state="ready"]')).toBeVisible()
  await key('Escape')
  await expect(page.locator('[data-object="archive"]')).toBeFocused()
  await key('4')
  await click('#dossier [data-tab="situation"]')
  await click('#dossier [data-tab="mail"]')
  await key('Escape')
  await expect(page.locator('[data-object="cabinet"]')).toBeFocused()
  await key('8')
  await expect(page.locator('#tutorial [data-quick]')).toBeFocused()
  await key('Escape')
  await expect(page.locator('[data-object="projector"]')).toBeFocused()
  await key('F2')
  await expect(page.locator('#yard')).toBeFocused()
  expect(await yardState(page)).toEqual(before)
}

/** Finish a fresh Soldier run and return the actual checkpoint strings, result, station points and discovery order. */
export async function journey(browser: Browser, visits: boolean) {
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 800, height: 450 } })
  try {
    await page.goto('./#yard')
    await deployFresh(page)
    await expect(page.locator('#overlay[data-mode="ready"][data-difficulty="soldier"][data-seed="1942"]')).toBeVisible()
    await advance(page, 0)
    const saves: string[] = []
    const key = (name: string) => page.keyboard.press(name)
    const click = (selector: string) => page.locator(selector).click()
    let last = 0

    async function checkpoint() {
      const current = await page.evaluate(key => localStorage.getItem(key), slot)
      if (current && current !== saves.at(-1)) saves.push(current)
    }
    async function at(second: number) {
      await advance(page, (second - last) * 1000)
      await expect(page.locator('#elapsed')).toHaveText(clock(second))
      await checkpoint()
      last = second
    }
    async function issue(kind: Order['kind'], site?: string) {
      const place = kind === 'occupy' || kind === 'build'
      const request = !site || kind === 'reserve'
      await key(request ? 'l' : place ? 'z' : 'x')
      if (site) await click(`#order [data-${request ? 'reserve-site' : 'site-choice'}="${site}"]`)
      await click(`#order [data-issue="${kind}"]`)
      await expect(page.locator('#order')).toBeHidden()
    }

    // Sample each wave and story checkpoint with and without plan and bunker visits.
    if (visits) await visit(page)
    for (const id of ['store', 'depot']) {
      await issue('occupy', id)
      await issue('capacity', id)
    }
    await key('v')
    await at(60)
    await issue('delivery')
    for (const second of [150, 210, 215]) await at(second)
    await click('#transmission [data-reply="schedule"]')
    await checkpoint()
    await at(270)
    await at(294)
    await issue('priority')
    await at(330)
    await key('v')
    await issue('build', 'grid3')
    await issue('range', 'grid3')
    await issue('occupy', 'tower')
    await issue('aa', 'tower')
    await expect(page.locator('[data-play="undo"]')).toContainText(de.pending + ' · 4')
    if (visits) await visit(page)
    await key('v')
    await at(390)
    await issue('ap', 'depot')
    await at(408)
    if (visits) await visit(page)
    await issue('priority')
    await at(450)
    await issue('build', 'grid4')
    await at(510)
    for (const second of [520, 534]) {
      await at(second)
      await issue('priority')
    }
    await at(569)
    await at(570)
    await expect(page.locator('#overlay')).toHaveAttribute('data-carriage', 'passengers')
    await issue('reserve', 'grid3')
    await expect(page.locator('#reserve-flag')).toHaveAttribute('data-site', 'grid3')
    for (const second of [597, 610]) {
      await at(second)
      await issue('priority')
    }
    if (visits) await visit(page)
    await at(630)
    await expect(page.locator('#outcome')).toHaveAttribute('data-status', 'departed')
    const result = (await page.locator('#outcome').getAttribute('data-status'))!
    const station = Number(await page.locator('#health').innerText())
    expect(station).toBe(100)
    const discovery: string[] = await page.evaluate(() => JSON.parse(localStorage.getItem('feldgrau.stalingrad.units')!).discovered)
    return { saves, result, station, discovery }
  } finally {
    await page.close()
  }
}
