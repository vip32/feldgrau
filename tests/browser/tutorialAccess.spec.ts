/** @file Check pointer reach, readable decisions and muted keyboard use across projector sizes. */

import { expect, test } from '@playwright/test'
import { lessonIds, type LessonId } from '../../src/content/tutorialFilms'
import { mapLabels } from '../../src/content/tutorialQuick'
import { activate, openIndex, practice } from './tutorialDriver'

const paths: Record<LessonId, string[]> = {
  objective: ['objective','upper'],
  placement: ['build','left','right','confirm'],
  upgrades: ['upgrade','post','rapid','upgrade','post','ap'],
  wave: ['start','pause','resume','blocked','leader'],
  supply: ['request','delivery','arrival'],
  threats: ['tank'],
  repair: ['upgrade','damaged','repair'],
  airDefense: ['upgrade','rapid','post','aa','blackout'],
  strike: ['strike','projectedSingle','currentCluster','launch'],
  reserve: ['request','gap','move','arrive','request','priority'],
}

for (const [width,height] of [[640,360],[1280,720],[3840,2160]]) {
  test(`all practice decisions fit at ${width} × ${height}`, async ({page}) => {
    await page.setViewportSize({width,height})
    await page.emulateMedia({reducedMotion:'reduce'})
    await openIndex(page)
    const host = page.locator('#tutorial')
    const quick = host.locator('[data-quick]')
    await expect(quick).toBeFocused()
    await expect(quick).toHaveCSS('transition-duration','0s')
    await expect(host.locator('[data-lesson]')).toHaveCount(10)
    await page.keyboard.press('u')
    for (const id of lessonIds) {
      await practice(page,id)
      await expect(host.locator('.tutorial-map')).toHaveAccessibleName(/.+/)
      await expect(host.locator('.tutorial-map > svg')).toHaveCSS('transition-duration','0s')
      // Measure every control, including alternatives. A centre hit also detects a covered button.
      const issues = await host.evaluate((root, path) => {
        const failed: string[] = []
        const bounds = root.getBoundingClientRect()
        for (const action of [...path, '']) {
          const strip = root.querySelector('.lesson-strip')!.getBoundingClientRect()
          for (const el of root.querySelectorAll<HTMLElement>('[data-prompt],.practice-status,button')) {
            const rect = el.getBoundingClientRect()
            const centre = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
            if (rect.left < bounds.left - 1 || rect.top < bounds.top - 1 || rect.right > bounds.right + 1
              || rect.bottom > bounds.bottom + 1 || el.scrollWidth > el.clientWidth + 1
              || el.closest('.lesson-strip') && rect.top < strip.top - 1
              || el.tagName === 'BUTTON' && (!el.contains(centre) || !(el.ariaLabel || el.textContent?.trim()))) {
              failed.push(root.dataset.step + ' · ' + (el.ariaLabel ?? el.textContent))
            }
          }
          if (action) root.querySelector<HTMLButtonElement>(`[data-practice="${action}"]`)!.click()
        }
        return failed
      }, paths[id])
      expect.soft(issues, id).toEqual([])
      await expect(host.locator('[role=status]')).toHaveCount(1)
      await expect(host).toHaveAttribute('data-result','success')
      await host.locator('[data-next]').click()
      await expect(host.locator(`[data-lesson="${id}"]`)).toBeFocused()
    }
  })
}

test('discovery, focus and film controls work with captions off and no hover', async ({page}) => {
  await page.setViewportSize({width:640,height:360})
  await page.goto('./#yard')
  await page.locator('[data-entry="bunker"]').click()
  const projector = page.locator('[data-object="projector"]')
  const label = projector.locator('strong')
  await expect(label).toHaveCSS('opacity','1')
  await expect(label).toBeInViewport({ratio:1})
  await label.click({position:{x:12,y:10}})
  await page.keyboard.press('u')
  const host = page.locator('#tutorial')
  await page.keyboard.down('Enter')
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(host).toHaveAttribute('data-paused','false')
  await expect(host.locator('[data-film-caption]')).toBeHidden()
  await host.locator('[data-film-transcript] summary').click()
  await expect(host.locator('[data-film-transcript] p').last()).toBeInViewport({ratio:1})
  await host.locator('[data-skip-film]').click()
  await expect(host.locator('.tutorial-map svg').getByText(mapLabels.planKey,{exact:true}).filter({visible:true})).toBeInViewport({ratio:1})
  await expect(host.locator('[data-prompt]')).toBeInViewport({ratio:1})
  await page.locator('#bunker dialog[data-course] form button').click()
  await expect(projector).toBeFocused()
})

test('keyboard players can retry every failed choice and complete each independent lesson', async ({page}) => {
  const retries: Partial<Record<LessonId, string[][]>> = {
    objective: [['squad'],['objective','lower']],
    placement: [['build','left','confirm']],
    supply: [['request','priority']],
    threats: [['infantry'],['truck'],['car']],
    repair: [['upgrade','recovering']],
    airDefense: [['upgrade','post','aa','wait']],
    strike: [['strike','currentSingle','launch']],
  }
  await page.setViewportSize({width:640,height:360})
  await page.emulateMedia({reducedMotion:'reduce'})
  await openIndex(page)
  await page.keyboard.press('u')
  const host = page.locator('#tutorial')
  for (const id of lessonIds) {
    await activate(page, `[data-lesson="${id}"]`)
    await activate(page, '[data-skip-film]')
    for (const choices of [...(retries[id] ?? []), paths[id]]) {
      for (const name of choices) await activate(page, `[data-practice="${name}"]`)
      await expect(host.locator('[data-prompt]')).toBeInViewport({ratio:1})
      if (choices !== paths[id]) {
        await expect(host).toHaveAttribute('data-result','retry')
        await activate(page,'[data-retry]')
        await expect(host).toHaveAttribute('data-step','start')
      }
    }
    await expect(host).toHaveAttribute('data-result','success')
    await activate(page,'[data-next]')
  }
})

test('a late native close event cannot end the next visit', async ({page}) => {
  await openIndex(page)
  await page.locator('#tutorial [data-quick]').click()
  await page.evaluate(() => {
    document.querySelector<HTMLButtonElement>('#bunker dialog[data-course] form button')!.click()
    document.querySelector<HTMLButtonElement>('[data-object="projector"]')!.click()
  })
  const host = page.locator('#tutorial')
  await expect(host.locator('[data-quick]')).toBeFocused()
  await page.keyboard.down('Space')
  await page.keyboard.down('Space')
  await page.keyboard.up('Space')
  await expect(host).toHaveAttribute('data-paused','false')
  await expect(host.locator('[data-film-pause]')).toBeFocused()
})
