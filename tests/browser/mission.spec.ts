/** @file Plays the yard, four story branches, passenger default and checkpoint recovery in Chromium. */

import { expect, test, type Page } from '@playwright/test'
import { de } from '../../src/content/de'
import { mission } from '../../src/content/mission'
import { lines } from '../../src/content/voice'
import { story as text } from '../../src/content/story'
import { rules, ticksPerSecond } from '../../src/simulation/run'
import { Session } from '../../src/simulation/session'
import { clock, money, points } from '../../src/ui/mission'

const { budget, costs, station, waves, departureSeconds, delivery, story } = mission
const toggle = '[data-play="toggle"]'
const slot = 'feldgrau.stalingrad.checkpoint'

test.use({ reducedMotion: 'reduce' })

async function resume(page: Page) {
  await page.reload()
  const button = page.locator('#opening [data-entry="continue"]')
  await expect(button).toBeFocused()
  await button.click()
}

async function fresh(page: Page) {
  await page.goto('./#yard')
  await page.locator('[data-entry="direct"]').click()
  await expect(page.locator(toggle)).toHaveText(de.mode.ready)
}

// Make real checkpoints with the same public commands as the player. The browser
// validates and replays them at the normal entry point, including on later reloads.
function prepared(book = true) {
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

async function restore(page: Page, session: Session) {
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

// Step wall time independently of WebGL. Let modal close listeners and the first
// resumed frame set a fresh reference before advancing. Browser draws remain real.
async function advance(page: Page, ms: number) {
  await page.evaluate(async elapsed => {
    if (elapsed) {
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    }
    const now = performance.now() + elapsed
    performance.now = () => now
  }, ms)
}

async function play(page: Page) {
  await advance(page, 0)
  await page.keyboard.press('v')
  await expect(page.locator(toggle)).toHaveText(de.mode.playing)
}

// Traverse the real focus order, including disabled controls, without calling focus().
async function enterByTab(page: Page, selector: string) {
  const button = page.locator(selector)
  await expect(button).toBeEnabled()
  for (let tab = 0; tab < 16; tab++) {
    if (await button.evaluate(element => element === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(button).toBeFocused()
  await page.keyboard.press('Enter')
}

// All story runs use 3×. Reissue only the orders after the restored checkpoint.
async function finishAtTripleSpeed(page: Page, from: number) {
  for (const second of [528, 595, 609]) {
    if (second < from) continue
    await advance(page, (second - from) * 1000 / 3)
    await expect(page.locator('#elapsed')).toHaveText(clock(second))
    await page.keyboard.press('l')
    await enterByTab(page, '[data-issue="priority"]')
    from = second
  }
  await advance(page, (departureSeconds - from + 1) * 1000 / 3)
}

function protectNinthWave(session: Session) {
  session.advance((528 - session.run.tick / ticksPerSecond) * 1000 / session.speed)
  expect(session.order({ kind: 'priority' })).toBe(true)
}

async function keyboardSetup(page: Page) {
  await fresh(page)
  for (const id of ['store', 'depot']) {
    await page.keyboard.press('z')
    await enterByTab(page, '[data-site-choice="' + id + '"]')
    await enterByTab(page, '[data-issue="occupy"]')
    await page.keyboard.press('x')
    await enterByTab(page, '[data-issue="capacity"]')
  }
  await page.keyboard.press('l')
  await enterByTab(page, '[data-issue="delivery"]')
  await expect(page.locator('#money')).toHaveText(money(0))
  await page.keyboard.press('j')
  await page.keyboard.press('j')
}

test('the three guide steps prepare an original site, specialization and a single booking', async ({ page }) => {
  await fresh(page)
  const starts = page.locator('#flags [data-state="available"]')
  await expect(starts).toHaveCount(3)
  for (const button of await starts.all()) await button.click({ trial: true })
  await expect(page.locator('.wave')).toContainText(de.objective)
  await expect(page.locator('.booking')).toContainText(de.bookingCountdown)
  await expect(page.locator('.timetable strong')).toHaveText(clock(delivery.arrivalSeconds))
  await expect(page.locator('#departure')).toHaveText(clock(departureSeconds))
  await page.locator('.orders [data-order="build"]').click()
  await page.locator('[data-site-choice="workshop"]').click()
  await expect(page.locator('[data-issue="occupy"]')).toBeDisabled()
  await page.keyboard.press('Escape')

  const guide = page.locator('#guide button')
  for (const [label, order] of [[text.build, 'occupy'], [text.upgrade, 'capacity'], [text.book, 'delivery']]) {
    await expect(guide).toContainText(label)
    await guide.click()
    await page.locator('[data-issue="' + order + '"]').click()
  }
  await expect(page.locator('#flags [data-position="store"]')).toHaveAttribute('data-state', 'capacity')
  await expect(page.locator('#money')).toHaveText(money(budget.rm - costs.occupy - costs.capacity - costs.delivery))
  await page.locator('.timetable').click()
  await expect(page.locator('[data-issue="delivery"]')).toBeDisabled()
  await page.locator('[data-issue="priority"]').click()
  await expect(page.locator('#points')).toHaveText(points(budget.commandPoints - costs.priorityPoints))
  await play(page)
  await advance(page, 62_000)
  await expect(page.locator('#overlay')).toHaveAttribute('data-cleared', '1')
  await page.evaluate(() => history.replaceState(null, '', './'))
  await resume(page)
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await expect(page.locator('#opening')).toBeHidden()
  await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'booked')
  await expect(page.locator('#flags [data-position="store"]')).toHaveAttribute('data-state', 'capacity')
})

test('speed changes respect fractional steps and the briefing suspends the clock', async ({ page }) => {
  await fresh(page)
  const speed = page.locator('[data-play="speed"]')
  await play(page)
  let seconds = 0
  for (const factor of [2, 3, 0.5, 1]) {
    await speed.click()
    await expect(speed).toHaveText(String(factor).replace('.', ',') + '×')
    await advance(page, 2000)
    seconds += 2 * factor
    await expect(page.locator('#elapsed')).toHaveText(clock(seconds))
  }
  await page.keyboard.press('b')
  await expect(page.locator('#briefing')).toBeVisible()
  await advance(page, 70000)
  await page.keyboard.press('Escape')
  await expect(page.locator('#briefing')).toBeHidden()
  await expect(page.locator('#elapsed')).toHaveText(clock(seconds))
  await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'open')
})

test('the six marked approaches lead to a gate that records live breaches even in the compact view', async ({ page }) => {
  await fresh(page)
  const gate = page.locator('#gate')
  await expect(gate).toContainText(de.gate)
  await expect(gate.locator('small')).toContainText('−' + station.lossPerBreach)
  await expect(page.locator('#approaches polyline')).toHaveCount(6)
  await expect(page.locator('#approaches path')).toHaveCount(18)
  await play(page)
  await advance(page, 29_950)
  await expect(page.locator('#elapsed')).toHaveText(clock(29))
  await expect(page.locator('#groups i')).toHaveCount(0)
  await advance(page, 50)
  await expect(page.locator('#groups i')).toHaveCount(waves[0].pack)
  await advance(page, 14_000)
  await expect(page.locator('#groups i')).toHaveCount(waves[0].count)
  await expect(gate.locator('small')).toBeHidden()
  await page.keyboard.press('Tab')
  await advance(page, 1_000)
  const loss = station.lossPerBreach * waves[0].pack
  await expect(gate.locator('span')).toHaveText(de.breach + ' −' + loss)
  await expect(gate.locator('b')).toHaveText(String(station.initial - loss))
  await expect(page.locator('#groups i')).toHaveCount(waves[0].count - waves[0].pack)
  await page.keyboard.press('Escape')
  await expect(page.locator('#health')).toHaveText(String(station.initial - loss))
  await advance(page, 6_000)
  await expect(gate.locator('span')).toBeHidden()
  await advance(page, 3000)
  await expect(gate.locator('b')).toHaveText(String(station.initial - loss * 2))
  await expect(page.locator('#news')).toContainText(de.breach)
  await expect(page.locator('#overlay')).not.toHaveAttribute('data-finale', '')
})

test('the bunker and title hold a live clock without spending menu time on return', async ({ page }) => {
  await fresh(page)
  await play(page)
  await advance(page, 4000)
  await expect(page.locator('#elapsed')).toHaveText(clock(4))
  await page.keyboard.press(',')
  await page.locator('#settings [data-action="bunker"]').click()
  await expect(page.locator('#bunker')).toBeVisible()
  await advance(page, 100_000)
  await page.keyboard.press('v')
  await page.locator('[data-room="title"]').click()
  await expect(page.locator('[data-entry="continue"] time')).toHaveText(clock(4))
  await advance(page, 100_000)
  await page.keyboard.press('Enter')
  await expect(page.locator('#bunker')).toBeHidden()
  await expect(page.locator(toggle)).toHaveText(de.mode.playing)
  await advance(page, 2000)
  await expect(page.locator('#elapsed')).toHaveText(clock(6))
})

test('M toggles the map, compass and camera independently in full and compact play', async ({ page }) => {
  await fresh(page)
  const sound = page.locator('[data-action="audio"]')
  const navigation = async (shown: boolean) => {
    for (const selector of ['.overview', '.compass', '.camera']) {
      await expect(page.locator(selector)).toBeVisible({ visible: shown })
    }
  }
  await navigation(true)
  await page.keyboard.down('m')
  await page.keyboard.down('m')
  await page.keyboard.up('m')
  await navigation(false)
  await expect(page.locator('.selection')).toBeVisible()
  await expect(sound).toHaveAttribute('aria-pressed', 'false')
  await page.keyboard.press('Shift+m')
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
  await navigation(false)
  await play(page)
  await page.keyboard.press('Tab')
  await navigation(false)
  await page.keyboard.press('m')
  await navigation(true)
  await expect(page.locator('.console')).toBeHidden()
  await expect(page.locator('#volley')).toBeVisible()
  await page.keyboard.press('Tab')
  await navigation(false)
  await expect(page.locator('.console')).toBeVisible()
  await advance(page, 2000)
  await expect(page.locator('#elapsed')).toHaveText(clock(2))
  await page.keyboard.press('Tab')
  await navigation(true)
  await page.keyboard.press('v')
  await navigation(false)
  await page.keyboard.press('m')
  await navigation(true)
  await expect(sound).toHaveAttribute('aria-pressed', 'true')
})

test('yard dialogs keep the station audible while the mission clock and weather are stopped', async ({ page }) => {
  // Sample the real stereo output after its gain control. Motion is reduced and music is off.
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createStereoPanner
    let meter: AnalyserNode | undefined
    AudioContext.prototype.createStereoPanner = function () {
      const pan = create.call(this)
      meter ??= this.createAnalyser()
      pan.connect(meter)
      return pan
    }
    Object.defineProperty(window, 'stationAudible', { get() {
      if (!meter) return false
      const samples = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(samples)
      return samples.some(value => Math.abs(value) > .001)
    } })
  })
  const audible = () => page.evaluate(() => Reflect.get(window, 'stationAudible'))
  await fresh(page)
  await page.keyboard.press(',')
  await page.getByText(de.settingsGroups.sound, { exact: true }).click()
  await page.locator('[data-action="music"]').click()
  await page.locator('[data-action="audio"]').click()
  await expect.poll(audible).toBe(true)
  await page.keyboard.press('Escape')
  await play(page)
  await advance(page, 4000)
  await expect(page.locator('#elapsed')).toHaveText(clock(4))
  await page.keyboard.press('z')
  await expect(page.locator('#order')).toBeVisible()
  await advance(page, 8000)
  await page.keyboard.press('Shift+m')
  await expect.poll(audible).toBe(false)
  await page.keyboard.press('Shift+m')
  await expect.poll(audible).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.locator('#elapsed')).toHaveText(clock(4))
  await page.keyboard.press('v')
  await expect.poll(audible).toBe(false)
  await page.keyboard.press('b')
  await expect.poll(audible).toBe(true)
  await page.keyboard.press('Escape')
  await expect.poll(audible).toBe(false)
})

test('Tab keeps the yard live while photo mode and settings suspend the mission', async ({ page }) => {
  await fresh(page)
  const overlay = page.locator('#overlay')
  const time = page.locator('#elapsed')
  await play(page)
  await page.keyboard.down('Tab')
  await page.keyboard.down('Tab')
  await page.keyboard.up('Tab')
  await expect(overlay).toHaveAttribute('data-minimal', '')
  for (const selector of ['.location', '.tools', '.map-area', '.camera', '.console', '.selection',
    '.funds', '.wave', '.timetable', '#guide', '#forecast', '.orders [data-order]', '#approaches']) {
    await expect(page.locator(selector).first()).toBeHidden()
  }
  for (const selector of ['#gate', '#flags [data-position="grid2"]', '#volley', '#support']) {
    await expect(page.locator(selector)).toBeInViewport({ ratio: 1 })
  }
  await advance(page, 4000)
  await expect(time).toHaveText(clock(4))
  await page.keyboard.press('Tab')
  await expect(page.locator('.map-area')).toBeVisible()
  await page.keyboard.press('p')
  await expect(overlay).toBeHidden()
  await advance(page, 5000)
  await page.keyboard.press('Escape')
  await expect(overlay).toBeVisible()
  await expect(time).toHaveText(clock(4))
  await page.keyboard.press(',')
  const menu = page.locator('#settings')
  await expect(menu).toBeInViewport({ ratio: 1 })
  await expect(menu.locator('[data-action="focusWave"]')).toBeDisabled()
  await page.keyboard.press('t')
  await expect(menu.locator('[data-action="time"]')).toContainText(de.dusk)
  await page.keyboard.press('Tab')
  await expect(menu).toBeVisible()
  await page.getByText(de.settingsGroups.sound, { exact: true }).click()
  for (const action of ['reactions', 'captions']) {
    const button = menu.locator('[data-action="' + action + '"]')
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'false')
  }
  await advance(page, 8000)
  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(time).toHaveText(clock(4))
  await page.keyboard.press('Tab')
  await page.keyboard.press('v')
  await expect(overlay).not.toHaveAttribute('data-minimal', '')
  await expect(page.locator(toggle)).toBeVisible()
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
})

test('the first live clear returns to the chosen lens and speed and a reload never replays it', async ({ page }) => {
  await keyboardSetup(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await play(page)
  const overlay = page.locator('#overlay')
  const zoom = page.locator('[data-action="zoomReset"]')
  const base = await zoom.textContent()
  // Follow the deterministic first clear even if scenery changes the last arrival.
  const reference = prepared()
  reference.advance(20_000)
  const clearTick = new Session(reference.saved).run.tick
  await advance(page, clearTick * 1000 / ticksPerSecond / reference.speed)
  await expect(overlay).toHaveAttribute('data-finale', '')
  await expect(zoom).not.toHaveText(base!)
  await expect(page.locator('#objective-layer')).toBeHidden()
  await expect(overlay).not.toHaveAttribute('data-finale', '')
  await expect(zoom).toHaveText(base!)
  await expect(page.locator('#gate')).toBeVisible()
  await expect(page.locator('.speed')).toHaveText('3×')
  await expect(overlay).toHaveAttribute('data-cleared', '1')
  await resume(page)
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await play(page)
  await expect(overlay).not.toHaveAttribute('data-finale', '')
})

test('a queued grid post can specialize in range and cannot buy a second upgrade', async ({ page }) => {
  await fresh(page)
  const funds = page.locator('#money')
  const grid = page.locator('#flags [data-position="grid2"]')
  await play(page)
  await page.keyboard.press('v')
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await page.locator('.orders [data-order="build"]').click()
  await page.locator('[data-site-choice="grid2"]').click()
  await expect(page.locator('[data-issue="build"]')).toContainText(money(costs.build))
  await page.locator('[data-issue="build"]').click()
  await expect(grid).toHaveAttribute('data-state', 'occupied')
  await grid.click()
  await page.locator('[data-issue="range"]').click()
  await expect(grid).toHaveAttribute('data-state', 'range')
  await expect(page.locator('[data-play="undo"]')).toContainText(de.pending + ' · 2')
  await play(page)
  await expect(page.locator('[data-play="undo"]')).toBeHidden()
  await grid.click()
  await expect(page.locator('[data-issue="capacity"]')).toBeDisabled()
  await expect(page.locator('[data-issue="range"]')).toBeDisabled()
  await page.locator('[data-play="cancel"]').click()
  await expect(funds).toHaveText(money(budget.rm - costs.build - costs.range))
})

test('a ground crew takes direct orders and a confirmed support pass spends one point', async ({ page }) => {
  await fresh(page)
  await advance(page, 0)
  const crew = page.locator('#flags [data-position="grid2"]')
  await crew.click()
  await page.locator('[data-issue="build"]').click()
  await expect(crew).toHaveAttribute('data-state', 'occupied')
  await expect(page.locator('#support')).toBeDisabled()
  await page.keyboard.press('n')
  await page.locator('[data-play="jump"]').click()
  await expect(page.locator('#groups i')).toHaveCount(waves[0].pack)
  await expect(page.locator('#volley')).toBeDisabled()
  const hidden = (await page.locator('#groups i').first().boundingBox())!
  await page.mouse.click(hidden.x + hidden.width / 2, hidden.y + hidden.height)
  await expect(page.locator('#news')).toContainText(de.blockedView)
  await page.keyboard.press('z')
  await page.locator('[data-site-choice="grid3"]').click()
  await expect(page.locator('.plan .reach')).toHaveAttribute('mask', 'url(#ground-view)')
  await expect(page.locator('#order .coverage')).toHaveText(de.coverage)
  // C's view of the road is blocked beyond the workshop and open near the gate.
  const behindCover = await page.locator('#ground-view polygon').evaluateAll(polygons =>
    [8, 0].map(x => polygons.some(p => (p as SVGPolygonElement).isPointInFill(new DOMPoint(x, 9)))))
  expect(behindCover).toEqual([true, false])
  await page.locator('[data-issue="build"]').click()
  await expect(page.locator('#volley')).toBeEnabled()
  await page.keyboard.press('Tab')
  await expect(page.locator('.map-area')).toBeHidden()
  await crew.click()
  await expect(page.locator('#order')).toHaveAttribute('data-sheet', 'upgrade')
  await page.keyboard.press('Escape')
  const marker = await page.locator('#groups i').first().boundingBox()
  expect(marker).toBeTruthy()
  await page.mouse.click(marker!.x + marker!.width / 2, marker!.y + marker!.height)
  await expect(page.locator('#volley')).toBeDisabled()
  await advance(page, 50)
  await expect(page.locator('#groups i')).toHaveCount(waves[0].pack - 1)
  await page.keyboard.press('k')
  const aim = page.locator('#air-order')
  await expect(aim).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(aim.locator('output')).toContainText('2/3')
  await advance(page, 9000)
  await expect(page.locator('#elapsed')).toHaveText(clock(waves[0].startSeconds))
  await page.keyboard.press('Escape')
  await expect(page.locator('#points')).toHaveText(points(budget.commandPoints))
  await page.locator('#support').click()
  await aim.locator('[data-launch]').click()
  await expect(page.locator('#support')).toBeDisabled()
  await expect(page.locator('#support small')).toHaveText(de.incoming)
  await expect(page.locator('#points')).toHaveText(points(budget.commandPoints - rules.raidPoints))
  await advance(page, rules.raidDelay * 1000)
  await expect(page.locator('#support small')).toHaveText(clock(rules.raidCooldown - rules.raidDelay))
})

test.describe('decision and recovery paths', () => {
  test.use({ viewport: { width: 640, height: 360 } })

  test('M can reveal navigation between the guide and selection on a short screen', async ({ page }) => {
    await fresh(page)
    const map = page.locator('.overview')
    await expect(map).toBeHidden()
    await page.keyboard.press('m')
    for (const selector of ['.overview', '.compass', '.camera']) {
      await expect(page.locator(selector)).toBeInViewport({ ratio: 1 })
    }
    const guide = (await page.locator('#guide button').boundingBox())!
    const bounds = (await map.boundingBox())!
    expect(guide.y + guide.height).toBeLessThan(bounds.y)
    expect(bounds.y + bounds.height).toBeLessThan((await page.locator('.selection').boundingBox())!.y)
    await page.keyboard.press('m')
    await expect(map).toBeHidden()
    await expect(page.locator('.camera')).toBeHidden()
  })

  test('the capture sign leaves room for the tank and shows the cost before the gate falls', async ({ page }) => {
    const session = prepared()
    session.advance(100_000)
    session.reply('hold')
    session.advance((294 - story.radioSeconds) * 1000 / session.speed)
    expect(session.order({ kind: 'priority' })).toBe(true)
    session.advance((story.duskSeconds - 294) * 1000 / session.speed)
    session.order({ kind: 'build', id: 'grid3' })
    session.order({ kind: 'range', id: 'grid3' })
    session.order({ kind: 'occupy', id: 'tower' })
    session.order({ kind: 'aa', id: 'tower' })
    session.advance(120_000 / session.speed)
    expect(session.order({ kind: 'master', id: 'tower' })).toBe(true)
    protectNinthWave(session)
    session.advance(40_000 / session.speed)
    expect(session.order({ kind: 'reserve', id: 'grid3' })).toBe(true)
    session.advance(2000 / session.speed)
    await restore(page, session)
    await play(page)
    const savedSeconds = new Session(session.saved).run.tick / ticksPerSecond
    await advance(page, (607 - savedSeconds) * 1000 / session.speed)
    const marker = page.locator('#gate')
    const timer = marker.locator('span')
    await expect(timer).toContainText(de.capture)
    await expect(timer).toContainText('−' + station.lossPerBreach * 2)
    const condition = Number(await marker.locator('b').textContent())
    await page.keyboard.press('Tab')
    await expect(page.locator('#capture')).toBeHidden()
    const badge = page.locator('#groups [data-vehicle="tank"] b')
    await expect(badge).toHaveText(String(rules.captureSeconds))
    await expect(timer).toBeInViewport({ ratio: 1 })
    const bounds = (await marker.boundingBox())!
    expect(bounds.y + bounds.height).toBeLessThan((await badge.boundingBox())!.y)
    await advance(page, rules.captureSeconds * 1000 / session.speed)
    await expect(timer).toContainText(de.breach)
    await expect(badge).toHaveCount(0)
    expect(Number(await marker.locator('b').textContent())).toBeLessThanOrEqual(condition - station.lossPerBreach * 2)
  })

  test('an unprotected station can retry after defeat and restart with an empty slot', async ({ page }) => {
    await fresh(page)
    await play(page)
    await page.keyboard.press('Tab')
    await expect(page.locator('#overlay')).toHaveAttribute('data-minimal', '')
    await advance(page, 150_000)
    await expect(page.locator('#overlay')).not.toHaveAttribute('data-minimal', '')
    await expect(page.locator('#outcome[data-status="stationLost"]')).toContainText(de.stationLostReason)
    await expect(page.locator('#letter')).toContainText(text.lostLetter)
    await page.locator('#order [data-action="bunker"]').click()
    await page.keyboard.press('7')
    await expect(page.locator('#bunker .field-post')).toContainText(text.lostLetter)
    await page.locator('[data-room="report"]').click()
    await expect(page.locator('#order')).toBeVisible()
    await page.locator('#order [data-play="retry"]').press('Enter')
    await expect(page.locator(toggle)).toHaveText(de.mode.paused)
    await expect(page.locator('#health')).toHaveText(String(station.initial - station.lossPerBreach * waves[0].count))
    await page.keyboard.press('b')
    await page.locator('#briefing [data-play="restart"]').press('Enter')
    await expect(page.locator('#order')).toContainText(de.resetWarning)
    await page.locator('[data-play="reset"]').press('Enter')
    await expect(page.locator(toggle)).toHaveText(de.mode.ready)
    await expect(page.locator('#money')).toHaveText(money(budget.rm))
    await expect(page.locator('#health')).toHaveText(String(station.initial))
    await page.keyboard.press('b')
    await expect(page.locator('#briefing [data-play="retry"]')).toBeDisabled()
    expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBeNull()
  })

  test('an early jump to wave four warns of losing an unbooked space and respects queued orders', async ({ page }) => {
    const session = prepared(false)
    session.advance((delivery.bookingClosesSeconds - 1) * 1000 / session.speed)
    await restore(page, session)
    const undo = page.locator('[data-play="undo"]')
    const available = session.run.rm
    await page.locator('.timetable').press('Enter')
    await page.locator('[data-issue="delivery"]').press('Enter')
    await expect(undo).toContainText(de.pending)
    await expect(page.locator('#money')).toHaveText(money(available - costs.delivery))
    await page.keyboard.press('n')
    await expect(page.locator('#order')).not.toContainText(de.earlyRisk)
    await page.keyboard.press('Escape')
    await undo.press('Enter')
    await expect(page.locator('#money')).toHaveText(money(available))
    await page.keyboard.press('n')
    await expect(page.locator('#order')).toContainText(de.earlyRisk)
    await page.locator('[data-play="jump"]').press('Enter')
    await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'missed')
    await expect(page.locator('#groups i')).toHaveCount(waves[3].pack)
    await expect(page.locator('#units circle')).toHaveCount(waves[3].pack)
    await expect(page.locator('#money')).toHaveText(money(available + 20))
  })

  test('zero points keep the free reply accessible on a restored pending call', async ({ page }) => {
    const session = prepared()
    for (const second of [180, 193, 206]) {
      session.advance((second - session.run.tick / ticksPerSecond) * 1000 / session.speed)
      expect(session.order({ kind: 'priority' })).toBe(true)
    }
    session.advance(60_000)
    await restore(page, session)
    await expect(page.locator('#transmission')).toContainText(text.noPoint)
    await expect(page.locator('[data-reply="hold"]')).toBeDisabled()
    await expect(page.locator('[data-reply="schedule"]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#overlay')).toHaveAttribute('data-radio', 'schedule')
    await expect(page.locator('#points')).toHaveText(points(0))
    await expect(page.locator(toggle)).toHaveText(de.mode.playing)
  })

  test('a failed decision write is visible and the next checkpoint recovers', async ({ page }) => {
    const session = prepared()
    session.advance(100_000)
    await restore(page, session)
    await page.evaluate(() => {
      const set = Storage.prototype.setItem
      Storage.prototype.setItem = function () {
        Storage.prototype.setItem = set
        throw new DOMException('Storage full', 'QuotaExceededError')
      }
    })
    await page.keyboard.press('Enter')
    await expect(page.locator('#news')).toContainText(de.unsaved)
    expect(await page.evaluate(key => localStorage.getItem(key), slot)).toBe(session.saved)
    await advance(page, 18_000)
    await expect(page.locator('#overlay')).toHaveAttribute('data-cleared', '4')
    await expect(page.locator('#news')).not.toContainText(de.unsaved)
    await resume(page)
    await expect(page.locator('#overlay')).toHaveAttribute('data-radio', 'schedule')
    await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  })

  for (const reply of ['schedule', 'hold'] as const) {
    for (const cargo of ['passengers', 'archive'] as const) {
      const fullRun = reply === 'schedule' && cargo === 'passengers'
      const start = fullRun ? 'keyboard only from setup' : 'checkpoint before wave four'
      test(start + ' at 3× through the letter with ' + reply + ' and ' + cargo, async ({ page }) => {
        const session = prepared()
        if (fullRun) await keyboardSetup(page)
        else {
          session.advance((story.radioSeconds - 1) * 1000 / session.speed)
          await restore(page, session)
        }
        const arrival = delivery.arrivalSeconds + (reply === 'hold' ? story.delaySeconds : 0)
        const balance = reply === 'hold' ? budget.commandPoints - rules.holdPoints : budget.commandPoints
        const overlay = page.locator('#overlay')
        const delay = page.locator('.timetable strong')
        const radio = page.locator('#transmission')
        const exerciseReload = reply === 'hold' && cargo === 'archive'
        await expect(page.locator('.speed')).toHaveText('3×')
        await expect(page.locator('[data-action="audio"]')).toHaveAttribute('aria-pressed', 'false')
        await play(page)
        if (fullRun) await page.keyboard.press('Tab')
        await advance(page, 90_000)
        await expect(radio).toBeVisible()
        await expect(overlay).not.toHaveAttribute('data-minimal', '')
        await expect(overlay).toHaveAttribute('data-radio', 'pending')
        await expect(page.locator('#elapsed')).toHaveText(clock(story.radioSeconds))
        await expect(delay).toHaveText('01:20')
        await expect(page.locator('#points')).toHaveText(points(budget.commandPoints))
        if (exerciseReload) {
          await resume(page)
          await expect(radio).toBeVisible()
          await advance(page, 0)
          await page.keyboard.press('g')
          await expect(radio.locator('[data-play="skip"]')).toBeHidden()
          await page.keyboard.press('Escape')
          await advance(page, 25_000)
          await expect(radio).toBeVisible()
          await expect(delay).toHaveText('01:20')
        }
        await enterByTab(page, '[data-reply="' + reply + '"]')
        await expect(overlay).toHaveAttribute('data-radio', reply)
        await expect(page.locator(toggle)).toHaveText(de.mode.playing)
        await expect(delay).toHaveText(clock(arrival - story.radioSeconds))
        await expect(page.locator('#points')).toHaveText(points(balance))
        if (exerciseReload) {
          await resume(page)
          await expect(radio).toBeHidden()
          await expect(page.locator(toggle)).toHaveText(de.mode.paused)
          await expect(page.locator('#points')).toHaveText(points(balance))
          await expect(delay).toHaveText(clock(arrival - story.radioSeconds))
          await play(page)
        }

        await advance(page, (arrival - story.radioSeconds) * 1000 / session.speed)
        await expect(page.locator('.timetable')).toHaveAttribute('data-delivery', 'arrived')
        await expect(page.locator('#elapsed')).toHaveText(clock(arrival))
        await expect(delay).toHaveText(clock(departureSeconds - arrival))
        await advance(page, (story.duskSeconds - arrival) * 1000 / session.speed)
        await expect(page.locator('#elapsed')).toHaveText(clock(story.duskSeconds))
        await expect(page.locator('#guide')).toContainText(reply === 'hold' ? text.opened : text.closed)
        await page.keyboard.press('z')
        await enterByTab(page, '[data-site-choice="grid3"]')
        await enterByTab(page, '[data-issue="build"]')
        await page.keyboard.press('x')
        await enterByTab(page, '[data-issue="range"]')
        const useWorkshop = reply === 'hold' && cargo === 'passengers'
        if (useWorkshop) {
          await page.locator('#guide [data-instruct="workshop"]').press('Enter')
          await page.locator('[data-issue="occupy"]').press('Enter')
          await expect(page.locator('#flags [data-position="workshop"]')).toHaveAttribute('data-state', 'occupied')
        } else if (fullRun) {
          await page.keyboard.press('z')
          await enterByTab(page, '[data-site-choice="workshop"]')
          await expect(page.locator('[data-issue="occupy"]')).toBeDisabled()
          await page.keyboard.press('Escape')
          await expect(page.locator('#order')).toBeHidden()
        }
        // The workshop screens C, so include the mobile reserve on the other approach.
        await page.keyboard.press('l')
        await enterByTab(page, '[data-reserve-site="grid2"]')
        await enterByTab(page, '[data-issue="reserve"]')
        await advance(page, (story.archiveSeconds - story.duskSeconds) * 1000 / session.speed)
        await expect(page.locator('#guide')).toContainText(text.archiveRequest)
        await advance(page, (story.choiceSeconds - story.archiveSeconds) * 1000 / session.speed)
        await expect(page.locator('#guide')).toContainText(text.due)
        await page.keyboard.press('c')
        await expect(page.locator('[data-confirm]')).toBeDisabled()
        await expect(page.locator('[data-cargo="archive"]')).toContainText(text.filesResult)
        await expect(page.locator('[data-cargo="passengers"]')).toContainText(text.peopleResult)
        await enterByTab(page, '[data-cargo="' + cargo + '"]')
        if (fullRun) {
          // An auto-repeating key from the selection must not confirm the next button.
          expect(await page.locator('[data-confirm]').evaluate(button =>
            button.dispatchEvent(new KeyboardEvent('keydown', {
              key: 'Enter', repeat: true, cancelable: true, bubbles: true,
            })))).toBe(false)
        }
        await expect(overlay).toHaveAttribute('data-carriage', 'open')
        await enterByTab(page, '[data-confirm="' + cargo + '"]')
        await expect(overlay).toHaveAttribute('data-carriage', cargo)
        await expect(page.locator('#journal')).toContainText(text[cargo])
        await expect(page.locator('#journal')).toContainText(text[reply])
        if (reply === 'schedule' && cargo === 'archive') {
          await resume(page)
          await expect(page.locator(toggle)).toHaveText(de.mode.paused)
          await expect(overlay).toHaveAttribute('data-carriage', cargo)
          await page.keyboard.press('c')
          await expect(page.locator('#order')).toBeHidden()
          await play(page)
        }
        await finishAtTripleSpeed(page, story.choiceSeconds)
        const report = page.locator('#outcome[data-status="departed"]')
        const funds = money(rules.deliveryReward + rules.bonusReward + waves.length * rules.waveReward - costs.build - costs.range - costs.reserve - (useWorkshop ? costs.occupy : 0))
        await expect(report).toContainText(de.departedReason)
        await expect(page.locator('#money')).toHaveText(funds)
        await expect(page.locator('#letter')).toContainText(reply === 'hold' ? text.fromCrew : text.withoutCrew)
        await expect(page.locator('#letter')).toContainText(cargo === 'archive' ? text.filesLetter : text.peopleLetter)
        await expect(page.locator('.historical')).toContainText(text.context)
        if (fullRun) {
          await page.keyboard.press('u')
          await expect(report.locator('.transcript')).toBeHidden()
          await page.keyboard.press('Escape')
          await expect(page.locator('#finish')).toBeVisible()
          await page.locator('#finish').press('Enter')
          await expect(report).toBeVisible()
          await expect(report.locator('.transcript')).toBeHidden()
        }
        if (exerciseReload) {
          await page.locator('#order [data-play="retry"]').press('Enter')
          await expect(page.locator(toggle)).toHaveText(de.mode.paused)
          await expect(overlay).toHaveAttribute('data-carriage', cargo)
          await play(page)
          const checkpoint = await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), slot)
          await finishAtTripleSpeed(page, checkpoint.tick / ticksPerSecond)
          await expect(report).toBeVisible()
          await expect(page.locator('#letter')).toHaveCount(1)
          await expect(page.locator('#money')).toHaveText(funds)
        }
      })
    }
  }

  test('an unclaimed carriage defaults to passengers at the announced deadline', async ({ page }) => {
    const session = prepared()
    session.advance(100_000)
    expect(session.reply('schedule')).toBe(true)
    session.advance((story.duskSeconds - story.radioSeconds) * 1000 / session.speed)
    expect(session.order({ kind: 'build', id: 'grid3' })).toBe(true)
    expect(session.order({ kind: 'range', id: 'grid3' })).toBe(true)
    expect(session.order({ kind: 'reserve', id: 'grid2' })).toBe(true)
    protectNinthWave(session)
    session.advance((story.defaultSeconds - 1 - session.run.tick / ticksPerSecond) * 1000 / session.speed)
    await restore(page, session)
    await expect(page.locator('#guide')).toContainText(text.due)
    await page.keyboard.press('n')
    await expect(page.locator('#order')).toContainText(text.warning)
    await page.locator('[data-play="jump"]').press('Enter')
    await expect(page.locator('#elapsed')).toHaveText(clock(story.defaultSeconds))
    await expect(page.locator('#guide')).toContainText(text.default)
    await expect(page.locator('#spoken')).toContainText(lines.boarding.text)
    await resume(page)
    await expect(page.locator('#overlay')).toHaveAttribute('data-carriage', 'passengers')
    await play(page)
    await finishAtTripleSpeed(page, story.defaultSeconds)
    await expect(page.locator('#letter')).toContainText(text.defaultLetter)
    await expect(page.locator('.manifest')).toContainText(text.automatic)
  })
})

test('mixed waves stay legible while muted at 3× and a victory unlocks optional training after restart', async ({ page }) => {
  const session = prepared()
  session.advance(140000 / session.speed)
  await restore(page, session)
  const jump = async (seconds: number) => {
    await advance(page, seconds * 1000 / session.speed)
  }
  const choose = async (kind: string) => page.locator('[data-issue="' + kind + '"]').click()
  const build = async (site: string, role: string) => {
    await page.keyboard.press('z')
    await page.locator('[data-site-choice="' + site + '"]').click()
    await choose(site === 'tower' ? 'occupy' : 'build')
    await page.keyboard.press('x')
    await choose(role)
  }

  await expect(page.locator('#forecast [data-threat="truck"]')).toBeVisible()
  await play(page)
  await jump(162 - new Session(session.saved).run.tick / ticksPerSecond)
  await expect(page.locator('#groups [data-vehicle="truck"]')).toBeVisible()
  await jump(60)
  await page.locator('[data-reply="hold"]').click()
  await jump(61)
  await expect(page.locator('#groups [data-vehicle="car"]')).toBeVisible()
  await expect(page.locator('#escorts line')).toHaveCount(1)
  await jump(54)
  await expect(page.locator('#elapsed')).toHaveText(clock(330))
  await build('grid3', 'range')
  await build('tower', 'aa')
  await jump(4)
  const warning = page.locator('#air-warning')
  await expect(warning.locator('[data-coverage="covered"]')).toHaveCount(1)
  await expect(warning.locator('button')).toBeHidden()
  await jump(16)
  await expect(warning.locator('[data-site="store"]')).toContainText(de.pressurePause)
  await jump(rules.towerReliefSeconds)
  await expect(warning).toBeHidden()
  await jump(60 - rules.towerReliefSeconds)
  await expect(page.locator('#groups [data-vehicle="tank"]')).toBeVisible()
  await jump(115)
  await expect(warning.locator('[data-coverage="covered"]')).toHaveCount(1)
  await expect(warning.locator('[data-coverage="exposed"]')).toHaveCount(1)
  await page.keyboard.press('v')
  await page.keyboard.press('o')
  await expect(page.locator('#points')).toHaveText(points(2))
  await expect(warning.locator('button')).toBeDisabled()
  await page.locator('[data-play="undo"]').click()
  await expect(page.locator('#points')).toHaveText(points(3))
  await warning.locator('button').click()
  await page.keyboard.press('l')
  await choose('priority')
  await play(page)
  await jump(10)
  const crew = page.locator('#flags [data-position="depot"]')
  await expect(crew).toHaveText('2s')
  await expect(crew).toHaveAccessibleName(new RegExp(de.recovery))
  await crew.click()
  await expect(page.locator('.experience')).toContainText(de.safety)
  await expect(page.locator('.condition')).toHaveAttribute('data-recovering', '')
  await page.keyboard.press('Escape')
  await jump(2)
  await expect(crew).toHaveAttribute('data-alarm', '')
  await expect(page.locator('[data-position="tower"]')).toHaveAttribute('data-veteran', '')
  await jump(36)
  await expect(page.locator('#overlay')).toHaveAttribute('data-carriage', 'passengers')
  await page.keyboard.press('x')
  await page.locator('[data-site-choice="tower"]').click()
  await choose('master')
  await expect(warning.locator('[data-coverage="covered"]')).toHaveCount(2)
  await page.keyboard.press('l')
  await page.locator('[data-reserve-site="grid2"]').click()
  await choose('reserve')
  await expect(page.locator('#reserve-flag')).toHaveAttribute('data-site', 'grid2')
  await jump(23)
  await expect(page.locator('#groups [data-vehicle="tank"]')).toHaveCount(1)
  await expect(page.locator('#groups [data-vehicle="truck"]')).toHaveCount(1)
  await page.keyboard.press('l')
  await choose('priority')
  await jump(34)
  await expect(page.locator('#outcome')).toHaveAttribute('data-status', 'departed')
  await expect(page.locator('#order .training')).toBeVisible()
  await resume(page)
  await expect(page.locator(toggle)).toHaveText(de.mode.paused)
  await page.keyboard.press('b')
  await page.locator('#briefing [data-play="restart"]').click()
  await page.locator('[data-play="reset"]').click()
  await page.keyboard.press('b')
  await expect(page.locator('[data-training]')).not.toBeChecked()
  await page.locator('[data-training]').check()
  await page.keyboard.press('Escape')
  await page.keyboard.press('z')
  await page.locator('[data-site-choice="store"]').click()
  await choose('occupy')
  await page.keyboard.press('z')
  await page.locator('[data-site-choice="depot"]').click()
  await choose('occupy')
  await expect(page.locator('#flags [data-veteran]')).toHaveCount(1)
})

test('the last train and flyover share the exit and stop on skip', async ({ page }) => {
  const session = prepared()
  session.advance(100_000)
  session.reply('schedule')
  session.advance((story.duskSeconds - story.radioSeconds) * 1000 / session.speed)
  session.order({ kind: 'build', id: 'grid3' })
  session.order({ kind: 'range', id: 'grid3' })
  session.order({ kind: 'reserve', id: 'grid2' })
  protectNinthWave(session)
  session.advance((story.defaultSeconds - session.run.tick / ticksPerSecond) * 1000 / session.speed)
  await restore(page, session)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.keyboard.press('Shift+m')
  await expect(page.locator('[data-action="audio"]')).toHaveAttribute('aria-pressed', 'true')
  await play(page)
  await page.keyboard.press('Tab')
  await finishAtTripleSpeed(page, story.defaultSeconds)
  const overlay = page.locator('#overlay')
  await expect(overlay).toHaveAttribute('data-status', 'departed')
  await expect(overlay).toHaveAttribute('data-flight', 'passing')
  await expect(page.locator('#finish')).toBeVisible()
  await expect(page.locator('.camera')).toBeHidden()
  await page.keyboard.press('Escape')
  await expect(page.locator('#letter')).toBeVisible()
  await expect(overlay).toHaveAttribute('data-flight', 'idle')
})
