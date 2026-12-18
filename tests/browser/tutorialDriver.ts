/** @file Exercise the projector from a new title, or drive an already open lesson index. */

import { expect, type Page } from '@playwright/test'
import type { LessonId } from '../../src/content/tutorialFilms'

/** Start a fresh visit through the bunker and open the projector using its numeric shortcut. */
export async function openIndex(page: Page) {
  await page.goto('./#yard')
  await page.locator('[data-entry="bunker"]').click()
  await page.keyboard.press('8')
  await expect(page.locator('#tutorial')).toHaveAttribute('data-view', 'index')
}

/** Select one lesson from the open index and go straight to its first practice decision. */
export async function practice(page: Page, id: LessonId) {
  await page.locator(`[data-lesson="${id}"]`).click()
  await page.locator('[data-skip-film]').click()
}

/** Use the current exercise buttons in order. Missing or disabled choices fail the test. */
export async function pick(page: Page, ...actions: string[]) {
  for (const id of actions) await page.locator(`#tutorial [data-practice="${id}"]`).click()
}

/** Activate a visible projector control using only native tab order and Enter. */
export async function activate(page: Page, selector: string) {
  const target = page.locator('#tutorial ' + selector)
  for (let count = 0; count < 20 && !await target.evaluate(el => el.matches(':focus')); count++) {
    await page.keyboard.press('Tab')
  }
  await expect(target).toBeFocused()
  await expect(target).toHaveCSS('outline-style','solid')
  await page.keyboard.press('Enter')
}
