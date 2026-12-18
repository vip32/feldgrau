/** @file Exercises the station's scenario controls, replayed crew condition, repair orders and film preferences. */

import { expect, test, type Page } from '@playwright/test'
import { mission } from '../../src/content/mission'
import { deployFresh } from './stationDriver'
import { de } from '../../src/content/de'
import { navigation } from '../../src/content/navigation'
import { refinement } from '../../src/content/refinement'
import { stationVersion } from '../../src/simulation/rules'
import { rules, startingFunds } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { money } from '../../src/ui/mission'

test.use({ reducedMotion: 'reduce' })

test('briefing applies an exact scenario before the first purchase and preserves it on a confirmed restart', async ({ page }) => {
  await page.goto('./#yard')
  await deployFresh(page)
  const hud = page.locator('#overlay')
  await page.keyboard.press('b')
  await expect(page.locator('.mission-options')).toContainText(refinement.reinforced)
  await page.locator('#difficulty').selectOption('recruit')
  await expect(page.locator('.mission-options')).not.toContainText(refinement.reinforced)
  await page.locator('#shuffle').click()
  await expect(page.locator('#seed')).not.toHaveValue('1942')
  await page.locator('#seed').fill('1975')
  await page.locator('#apply-setup').click()
  await expect(hud).toHaveAttribute('data-seed', '1975')
  await expect(hud).toHaveAttribute('data-difficulty', 'recruit')
  await expect(page.locator('#money')).toHaveText(money(startingFunds.recruit))
  await page.keyboard.press('Escape')
  await page.locator('[data-position="store"]').click()
  await page.locator('[data-issue="occupy"]').click()
  await page.keyboard.press('b')
  await expect(page.locator('#difficulty')).toBeDisabled()
  await expect(page.locator('#seed')).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  await page.locator('#pause [data-pause="restart"]').click()
  await page.locator('#deployment [data-deploy]').click()
  await page.locator('#confirmation [data-accept]').click()
  await page.keyboard.press('b')
  await expect(page.locator('#difficulty')).toBeEnabled()
  await expect(page.locator('#difficulty')).toHaveValue('recruit')
  await expect(page.locator('#seed')).toHaveValue('1975')
  await page.keyboard.press('Escape')
  await page.keyboard.press('n')
  await expect(page.locator('#order h3')).toContainText(money(50))
})

for (const difficulty of ['soldier', 'veteran'] as const) {
  test(difficulty + ' restores a damaged position and previews the right remedy before committing', async ({ page }) => {
    const session = new Session(null, difficulty)
    for (const id of ['store', 'depot']) {
      session.order({ kind: 'occupy', id })
      session.order({ kind: 'capacity', id })
    }
    if (difficulty === 'soldier') session.order({ kind: 'delivery' })
    session.toggle()
    session.advance(215000)
    session.reply('schedule')
    session.advance(115000)
    if (difficulty === 'veteran') {
      session.order({ kind: 'build', id: 'grid3' })
      session.order({ kind: 'range', id: 'grid3' })
      session.advance(58000)
    }
    const restored = new Session(session.saved)
    const lost = difficulty === 'veteran'
    const state = lost ? 'lost' : 'damaged'
    const order = lost ? 'replace' : 'repair'
    expect(restored.run.posts[0][state]).toBe(true)
    await page.addInitScript(saved => localStorage.setItem('feldgrau.stalingrad.checkpoint', saved), session.saved!)
    await page.goto('./#yard')
    await page.locator('[data-entry="continue"]').click()
    await expect(page.locator('#overlay')).toHaveAttribute('data-difficulty', difficulty)
    const flag = page.locator('[data-position="store"]')
    await expect(flag).toHaveAttribute('data-damage', state)
    await flag.click()
    const remedy = page.locator('[data-issue="' + order + '"]')
    await expect(remedy).toContainText(money(mission.costs[order]))
    await expect(page.locator('.experience')).toContainText(refinement[state])
    await remedy.click()
    await expect(flag).toHaveAttribute('data-damage', '')
    await expect(page.locator('#money')).toHaveText(money(restored.run.rm - mission.costs[order]))
    await page.locator('[data-play="undo"]').click()
    await expect(flag).toHaveAttribute('data-damage', state)
    await flag.click()
    await remedy.click()
    await page.keyboard.press('v')
    await expect(page.locator('[data-play="toggle"]')).toHaveText(de.mode.playing)
    await expect(flag).toHaveAttribute('data-damage', '')
  })
}

test('small displays keep the setup slip readable, scale only the controls and honour reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 640, height: 360 })
  await page.goto('./#yard')
  await page.locator('[data-entry="settings"]').click()
  await expect(page.locator('#settings footer')).toBeHidden()
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await page.locator('#hud-scale').selectOption('80')
  await page.getByText(de.settingsGroups.camera, { exact: true }).click()
  await expect(page.locator('[data-action="cinema"]')).toBeDisabled()
  await page.getByText(de.settingsGroups.sound, { exact: true }).click()
  await page.locator('[data-action="music"]').click()
  await expect(page.locator('[data-action="music"]')).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Escape')
  await deployFresh(page)
  await expect(page.locator('.funds')).toHaveCSS('zoom', '0.8')
  await expect(page.locator('#flags')).toHaveCSS('zoom', '1')
  await page.keyboard.press('b')
  const header = (await page.locator('#briefing header').boundingBox())!
  const form = (await page.locator('#briefing .mission-options form').boundingBox())!
  expect(form.y).toBeGreaterThanOrEqual(header.y + header.height)
  await page.reload()
  await page.locator('[data-entry="settings"]').click()
  await expect(page.locator('#hud-scale')).toHaveValue('80')
})

async function advance(page: Page, ms: number) {
  await page.evaluate(async jump => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const now = performance.now() + jump
    performance.now = () => now
  }, ms)
}

test('the approaching pack warning respects the route switch and a stranded train has a skippable ending', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#yard')
  await deployFresh(page)
  // Keep the previous rules' best score intact and out of the new comparison.
  await page.evaluate(() => {
    localStorage.setItem('feldgrau.stalingrad.record.soldier', JSON.stringify({ last: 90, best: 100 }))
    localStorage.setItem('feldgrau.stalingrad.record.v10.soldier', JSON.stringify({ last: 60, best: 80 }))
  })
  await page.keyboard.press('v')
  await advance(page, 24500)
  const incoming = page.locator('#approaches [data-incoming]').first()
  await expect(incoming).toBeVisible()
  await page.keyboard.press(',')
  await page.getByText(de.settingsGroups.display, { exact: true }).click()
  await page.locator('[data-action="routes"]').click()
  await page.keyboard.press('Escape')
  await expect(incoming).toBeHidden()
  await advance(page, 140000)
  const hud = page.locator('#overlay')
  await expect(hud).toHaveAttribute('data-stranded', '')
  await expect(page.locator('#finish')).toBeVisible()
  await expect(page.locator('#order')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('#order')).toBeVisible()
  await page.locator('.service-record summary').click()
  await expect(page.locator('.service-record li').first()).toContainText(refinement.moments.breach)
  await expect(page.locator('.service-record')).toContainText(refinement.best + ' 0')
  const records = await page.evaluate(version => ['soldier', 'v10.soldier', 'v' + version + '.soldier'].map(key =>
    JSON.parse(localStorage.getItem('feldgrau.stalingrad.record.' + key)!)), stationVersion)
  expect(records).toEqual([{ last: 90, best: 100 }, { last: 60, best: 80 }, { last: 0, best: 0 }])
  await page.keyboard.press('Escape')
  await page.keyboard.press('Escape')
  const resume = page.locator('#pause [data-pause="resume"]')
  await expect(resume).toHaveText(navigation.report + 'Esc')
  await resume.click()
  await expect(page.locator('#order')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.locator('#finish').click()
  await expect(page.locator('.service-record')).toContainText(refinement.previous + ' —')
})

test('the site plan explains D and the water tower before a purchase', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('./#yard')
  await deployFresh(page)
  await page.keyboard.press('z')
  const note = page.locator('#order .site-benefit')
  await page.locator('[data-site-choice="grid4"]').click()
  await expect(note).toContainText(de.eastPost)
  await expect(note).toContainText(rules.eastEndurance + ' ' + de.pressurePoints)
  await expect(note).toContainText(refinement.approaches[3])
  await page.locator('[data-site-choice="grid2"]').click()
  await expect(note).toHaveCount(0)
  await page.locator('[data-site-choice="tower"]').click()
  await expect(note).toContainText(de.towerBenefit)
  await expect(note).toContainText(rules.towerReliefSeconds + ' ' + de.seconds)
  await page.keyboard.press('Escape')
  await expect(page.locator('#money')).toHaveText(money(startingFunds.soldier))
})
