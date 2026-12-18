/** @file Exercise the warning, Stuka target picker and reserve on separate visits to the projector. */

import { expect, test } from '@playwright/test'
import { openIndex, pick, practice } from './tutorialDriver'

test('the warning shows what happens with and without a blackout', async ({page}) => {
  await openIndex(page)
  await practice(page, 'airDefense')
  const host = page.locator('#tutorial')
  await page.keyboard.press('x')
  await pick(page, 'rapid')
  await expect(host.locator('[data-practice="aa"]')).toHaveCount(0)
  await pick(page, 'post', 'aa')
  await expect(host).toHaveAttribute('data-rm', '0')
  await expect(host).toHaveAttribute('data-points', '1')
  await pick(page, 'wait')
  await expect(host).toHaveAttribute('data-result', 'retry')
  await expect(host).toHaveAttribute('data-points', '1')
  await host.locator('[data-retry]').click()
  await pick(page, 'upgrade', 'post', 'aa')
  await page.keyboard.press('o')
  await expect(host).toHaveAttribute('data-result', 'success')
  await expect(host).toHaveAttribute('data-points', '0')
  await host.locator('[data-next]').click()
  await expect(host.locator('[data-lesson="airDefense"]')).toBeFocused()
})

test('either mark keeps the suggested cluster and launches one timed pass', async ({page}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await openIndex(page)
  await practice(page, 'strike')
  const host = page.locator('#tutorial')
  await page.keyboard.press('k')
  for (const mark of ['currentCluster', 'projectedCluster']) {
    await pick(page, mark)
    await expect(host).toHaveAttribute('data-step', 'aimCluster')
    await expect(host).toHaveAttribute('data-points', '1')
    await expect(host.locator('[data-practice="launch"]')).toBeFocused()
  }
  await page.keyboard.press('Enter')
  await expect(host).toHaveAttribute('data-points', '0')
  await expect(host).toHaveAttribute('data-result', 'success')

  // Scrub the actual pass so slow and fast machines see the same instants.
  const [approach, impact, moving, end, later] = await host.locator('.tutorial-map > svg').evaluate(svg => {
    const animations = svg.getAnimations({ subtree: true })
    for (const motion of animations) motion.pause()
    const blast = svg.querySelector('.tm-impact .tm-blast')!.parentElement!
    const bomb = svg.querySelector('.tm-drop')!
    const survivor = svg.querySelector('.tm-survivor')!
    return [1500, 2000, 4500, 5000, 5500].map(ms => {
      for (const motion of animations) motion.currentTime = ms
      return {
        blast: getComputedStyle(blast).opacity,
        bomb: getComputedStyle(bomb).opacity,
        x: survivor.getBoundingClientRect().x,
      }
    })
  })
  expect(approach).toMatchObject({ blast: '0', bomb: '1' })
  expect(impact).toMatchObject({ blast: '1', bomb: '0' })
  expect(impact.x).toBeLessThan(moving.x)
  expect(moving.x).toBeLessThan(end.x)
  expect(later.x).toBe(end.x)
})

test('cancel is free, a miss spends the point and retry restores the cluster suggestion', async ({page}) => {
  await page.setViewportSize({ width: 640, height: 360 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openIndex(page)
  await practice(page, 'strike')
  const host = page.locator('#tutorial')
  await pick(page, 'strike', 'projectedSingle', 'cancel')
  await expect(host).toHaveAttribute('data-step', 'start')
  await expect(host).toHaveAttribute('data-points', '1')
  await page.keyboard.press('k')
  await page.keyboard.press('ArrowDown')
  await expect(host).toHaveAttribute('data-step', 'aimSingle')
  await page.keyboard.press('ArrowLeft')
  await expect(host).toHaveAttribute('data-step', 'aimCluster')
  await pick(page, 'currentSingle')
  await page.keyboard.press('Enter')
  await expect(host).toHaveAttribute('data-points', '0')
  await expect(host).toHaveAttribute('data-result', 'retry')
  await expect(host.locator('.tm-drop:visible')).toHaveCount(2)
  await expect(host.locator('.tm-impact:visible')).toHaveCSS('opacity', '1')
  expect(await host.locator('.tutorial-map > svg').evaluate(svg => svg.getAnimations({ subtree: true }).length)).toBe(0)
  await host.locator('[data-retry]').click()
  await page.keyboard.press('k')
  await expect(host).toHaveAttribute('data-step', 'aimCluster')
  await expect(host).toHaveAttribute('data-points', '1')
  await pick(page, 'launch')
  await expect(host).toHaveAttribute('data-result', 'success')
  await host.locator('[data-retry]').click()
  await page.keyboard.press('k')
  await page.keyboard.press('Escape')
  await expect(host.locator('[data-lesson="strike"]')).toBeFocused()
})

test('a free reserve transfer leaves a point for the second request', async ({page}) => {
  await openIndex(page)
  await practice(page, 'reserve')
  const host = page.locator('#tutorial')
  await page.keyboard.press('l')
  await pick(page, 'gap', 'move')
  await page.keyboard.press('l')
  await expect(host).toHaveAttribute('data-step', 'moving')
  await pick(page, 'arrive')
  await expect(host).toHaveAttribute('data-points', '1')
  await page.keyboard.press('l')
  await pick(page, 'priority')
  await expect(host).toHaveAttribute('data-points', '0')
  await expect(host).toHaveAttribute('data-result', 'success')
  await host.locator('[data-next]').click()
  await expect(host.locator('[data-lesson="reserve"]')).toBeFocused()
})
