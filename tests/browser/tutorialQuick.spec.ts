/** @file Exercise the sustained keyboard route, skip behavior and deployment boundary. */

import { expect, test } from '@playwright/test'
import { lessonIds } from '../../src/content/tutorialFilms'
import { activate, openIndex, practice, pick } from './tutorialDriver'

test('Cancelling deployment returns to the quick-start finish', async ({page}) => {
  await openIndex(page)
  const host = page.locator('#tutorial')
  await host.locator('[data-quick]').click()
  for (const id of lessonIds.slice(0,4)) {
    await expect(host).toHaveAttribute('data-current',id)
    await host.locator('[data-skip-lesson]').click()
  }
  await expect(page.locator('#deployment')).toBeHidden()
  await host.locator('[data-enter-mission]').click()
  await expect(page.locator('#deployment')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(host).toHaveAttribute('data-view', 'finish')
  await expect(host.locator('[data-enter-mission]')).toBeFocused()
  await expect(host.locator('[data-room]')).toHaveCount(0)
  await host.locator('[data-enter-mission]').click()
  await page.locator('#deployment [data-deploy]').click()
  await expect(host).toHaveCount(0)
  await expect(page.locator('#bunker dialog')).toBeHidden()
  await expect(page.locator('#opening')).toHaveAttribute('data-stage', 'film')
  await page.keyboard.press('Escape')
  await expect(page.locator('#yard')).toBeFocused()
})

test('all four lessons work using only the keyboard after entry', async ({page}) => {
  await openIndex(page)
  const host = page.locator('#tutorial')
  const press = (key: string) => page.keyboard.press(key)
  await activate(page, '[data-quick]')
  for (const commands of [['objective','upper'],['z','right','confirm'],['x','post','rapid','x','post','ap'],['v','v','v','i']]) {
    await activate(page, '[data-skip-film]')
    for (const cmd of commands) {
      if (cmd.length === 1) await press(cmd)
      else await activate(page, `[data-practice="${cmd}"]`)
    }
    await expect(host).toHaveAttribute('data-result','success')
    await activate(page, '[data-next]')
  }
  await expect(host).toHaveAttribute('data-view','finish')
  await activate(page, '[data-index]')
  await expect(host.locator('[data-quick]')).toBeFocused()
})

test('a direct wave lesson can be repeated or closed without launching a mission', async ({page}) => {
  await openIndex(page)
  await practice(page,'wave')
  await pick(page,'start','pause','resume','blocked','leader')
  await page.locator('#tutorial [data-next]').click()
  await expect(page.locator('[data-lesson="wave"]')).toBeFocused()
  await expect(page.locator('[data-enter-mission]')).toHaveCount(0)
})
