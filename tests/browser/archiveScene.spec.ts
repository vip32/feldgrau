/** @file Exercise the lazy turntable on the production WebGL canvas and both return paths. */

import { expect, test, type Page } from '@playwright/test'
import { fileFor, archiveIds, archiveNotes, archiveRoles, type ArchiveId } from '../../src/content/archive'
import { de } from '../../src/content/de'
import { deployFresh } from './stationDriver'

const stage = '#archive .stage'
const chunk = /\/archiveScene-[\w-]+\.js/
test.use({ reducedMotion: 'reduce' })

async function visit(page: Page, destination: 'bunker' | 'yard' = 'bunker') {
  await page.addInitScript(discovered => {
    localStorage.setItem('feldgrau.stalingrad.units', JSON.stringify({ version: 1, discovered, read: [], viewed: [] }))
    const contexts = new Set<WebGLRenderingContext | WebGL2RenderingContext>()
    Reflect.set(window, 'contexts', contexts)
    const proto = HTMLCanvasElement.prototype
    proto.getContext = new Proxy(proto.getContext, {
      apply(target, canvas, args) {
        const context = Reflect.apply(target, canvas, args)
        if (context instanceof WebGLRenderingContext || context instanceof WebGL2RenderingContext) contexts.add(context)
        return context
      },
    })
  }, archiveIds)
  await page.goto('./#yard')
  if (destination === 'yard') return deployFresh(page)
  await page.locator('[data-entry="bunker"]').click()
  await expect(page.locator('#bunker .room')).toBeVisible()
}

async function inspect(page: Page, id: ArchiveId) {
  const file = fileFor(id)
  await page.locator('#archive [data-file="' + file + '"]').click()
  if (file === 'crew') await page.locator('#archive [data-example]').selectOption(id)
  const model = page.locator(stage)
  await expect(model).toHaveAttribute('data-subject', id)
  await expect(model).toHaveAttribute('data-state', 'ready')
  await expect(model.locator('#yard[inert]')).toBeVisible()
  await expect(page.locator('#archive .sheet')).toContainText(archiveRoles[fileFor(id)].name)
  for (const note of archiveNotes[id]) await expect(page.locator('#archive .sheet')).toContainText(note)
}

// Compare the centre of the model, away from the paper, plinth rim and focus outline.
async function image(page: Page) {
  const box = (await page.locator('#yard').boundingBox())!
  const clip = { x: box.x + box.width * .3, y: box.y + box.height * .25, width: box.width * .4, height: box.height * .3 }
  const capture = await page.screenshot({ clip })
  return page.evaluate(async src => {
    const photo = new Image()
    photo.src = src
    await photo.decode()
    const ctx = new OffscreenCanvas(100, 50).getContext('2d')!
    ctx.drawImage(photo, 0, 0, 100, 50)
    return Array.from(ctx.getImageData(0, 0, 100, 50).data)
  }, 'data:image/png;base64,' + capture.toString('base64'))
}

function difference(before: number[], after: number[]) {
  return before.filter((value, i) => Math.abs(value - after[i]) > 8).length / before.length
}

test('the stand borrows one WebGL context only after opening a file and turns each miniature', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => { if (chunk.test(request.url())) requests.push(request.url()) })
  await visit(page)
  await page.keyboard.press('9')
  await expect(page.locator('#archive')).toBeVisible()
  await expect(page.locator('#viewer > #yard')).toHaveCount(1)
  expect(requests).toHaveLength(0)
  const model = page.locator(stage)
  for (const id of ['reserve', 'truck', 'car', 'tank', 'flight', 'stuka'] as const) {
    await inspect(page, id)
    await expect(model).toHaveAttribute('data-elevation', '30')
    await expect(model).toHaveAttribute('data-zoom', '1')
    const before = await image(page)
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowRight')
    await expect(model).not.toHaveAttribute('data-elevation', '30')
    expect(difference(before, await image(page)), id).toBeGreaterThan(.03)
    await page.keyboard.press('+')
    await expect(model).not.toHaveAttribute('data-zoom', '1')
  }
  expect(requests.length).toBeGreaterThan(0)
  expect(await page.evaluate(() => Reflect.get(window, 'contexts').size)).toBe(1)
  await page.locator('#archive [data-index]').click()
  await expect(page.locator('#viewer > #yard[inert] + #overlay')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-object="archive"]')).toBeFocused()
})

test('drag, scroll, buttons and Home work above the stand across size changes', async ({ page }) => {
  await visit(page)
  const link = page.locator('[data-object="archive"]')
  await link.click()
  await inspect(page, 'stuka')
  const model = page.locator(stage)
  const surface = model.locator('[data-surface]')
  const initial = await model.getAttribute('data-yaw')
  await surface.hover()
  await page.mouse.down()
  await page.mouse.move(100, 500)
  await page.mouse.up()
  await expect(model).not.toHaveAttribute('data-yaw', initial!)
  await surface.hover()
  await page.mouse.wheel(0, -180)
  await expect(model).not.toHaveAttribute('data-zoom', '1')
  await page.keyboard.press('Home')
  await expect(model).toHaveAttribute('data-yaw', initial!)
  await expect(model).toHaveAttribute('data-zoom', '1')
  for (const viewport of [{ width: 390, height: 844 }, { width: 640, height: 360 }]) {
    await page.setViewportSize(viewport)
    await expect(surface).toBeInViewport({ ratio: .99 })
    for (const key of ['left', 'right', 'up', 'down', 'in', 'out', 'home']) {
      const button = model.locator('[data-orbit="' + key + '"]')
      await expect(button).toHaveAccessibleName(/.+/)
      await expect(button).toBeInViewport({ ratio: .99 })
      await button.click()
    }
    await expect(model).toHaveAttribute('data-yaw', initial!)
    await expect(model).toHaveAttribute('data-elevation', '30')
    await expect(model).toHaveAttribute('data-zoom', '1')
    await expect.poll(() => page.locator('#yard').evaluate(canvas =>
      Math.abs((canvas as HTMLCanvasElement).width - canvas.clientWidth))).toBeLessThan(2)
  }
  await page.keyboard.press('Escape')
  await expect(link).toBeFocused()
  await expect(page.locator('#viewer > #yard[inert]')).toHaveAttribute('width', '640')
})

test('the briefing returns a paused yard with identical framing and canvas attributes', async ({ page }) => {
  await visit(page, 'yard')
  await page.keyboard.press('v')
  await page.keyboard.press('v')
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'paused')
  await page.keyboard.press('e')
  await page.keyboard.press('+')
  await expect(page.locator('#selected')).toBeInViewport()
  const canvas = page.locator('#yard')
  const original = await canvas.evaluate(node => node.outerHTML)
  const before = await image(page)
  await page.keyboard.press('b')
  await page.locator('#briefing [data-section="threats"] summary').click()
  const link = page.locator('#briefing [data-archive="truck"]')
  await link.click()
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'ready')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('+')
  await page.keyboard.press('Escape')
  await expect(link).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.locator('#overlay')).toHaveAttribute('data-mode', 'paused')
  await expect(page.locator('#viewer > #yard + #overlay')).toHaveCount(1)
  expect(await canvas.evaluate(node => node.outerHTML)).toBe(original)
  await expect.poll(async () => difference(before, await image(page))).toBeLessThan(.01)
})

for (const exit of ['Escape', 'pagehide']) {
  test('late imports cannot steal the canvas after switching files and ' + exit, async ({ page }) => {
    let resume!: () => void
    const pause = new Promise<void>(resolve => { resume = resolve })
    await page.route(chunk, async route => { await pause; await route.continue() })
    await visit(page)
    await page.keyboard.press('9')
    const requested = page.waitForRequest(chunk)
    await page.locator('#archive [data-file="truck"]').click()
    await requested
    await page.locator('#archive [data-file="flight"]').click()
    if (exit === 'Escape') await page.keyboard.press('Escape')
    else await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })))
    const loaded = page.waitForResponse(chunk)
    resume()
    await (await loaded).finished()
    await expect(page.locator('#archive')).toBeHidden()
    await page.keyboard.press('9')
    await expect(page.locator('#archive[data-view="index"]')).toBeVisible()
    await expect(page.locator('#viewer > #yard + #overlay')).toHaveCount(1)
    await inspect(page, 'reserve')
  })
}

test('a failed import leaves the file readable and the desk can retry without reloading the mission', async ({ page }) => {
  await page.route(chunk, route => route.abort(), { times: 1 })
  await visit(page)
  await page.keyboard.press('9')
  await page.locator('#archive [data-file="tank"]').click()
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'error')
  await expect(page.locator('#viewer > #yard')).toHaveCount(1)
  await expect(page.locator('#archive .sheet')).toContainText(archiveNotes.tank[2])
  await page.getByRole('button', { name: de.retry }).click()
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'ready')
  await expect(page.locator(stage + ' #yard')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-object="archive"]')).toBeFocused()
})

test('context restoration repaints a still model without losing its pose', async ({ page }) => {
  await visit(page)
  await page.keyboard.press('9')
  await inspect(page, 'car')
  await page.keyboard.press('ArrowUp')
  const model = page.locator(stage)
  await expect(model).not.toHaveAttribute('data-elevation', '30')
  const pose = await model.getAttribute('data-elevation')
  const before = await image(page)
  await page.locator('#yard').evaluate(async node => {
    const canvas = node as HTMLCanvasElement
    const lose = canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!
    await new Promise<void>(resolve => {
      canvas.addEventListener('webglcontextrestored', () => resolve(), { once: true })
      canvas.addEventListener('webglcontextlost', () => setTimeout(() => lose.restoreContext(), 100), { once: true })
      lose.loseContext()
    })
  })
  await expect.poll(async () => difference(before, await image(page))).toBeLessThan(.01)
  await expect(model).toHaveAttribute('data-elevation', pose!)
  await page.keyboard.press('Escape')
  await expect(page.locator('#viewer > #yard + #overlay')).toHaveCount(1)
})

test('a failed archive shader can be compiled again without losing the yard', async ({ page }) => {
  await visit(page, 'yard')
  await expect(page.locator('#selected')).toBeInViewport()
  const yard = await image(page)
  await page.keyboard.press('b')
  await page.locator('#briefing [data-section="threats"] summary').click()
  await page.locator('#yard').evaluate(node => {
    // Let the browser compile one invalid fragment, keeping the real Babylon cache and error path.
    const gl = (node as HTMLCanvasElement).getContext('webgl2')!
    const submit = gl.shaderSource
    gl.shaderSource = (shader, source) => {
      if (node.closest('#archive') && gl.getShaderParameter(shader, gl.SHADER_TYPE) === gl.FRAGMENT_SHADER) {
        gl.shaderSource = submit
        source += '\n#error Simulated archive compilation failure\n'
      }
      submit.call(gl, shader, source)
    }
  })
  const link = page.locator('#briefing [data-archive="truck"]')
  await link.click()
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'error')
  await expect(page.locator('#viewer > #yard + #overlay')).toHaveCount(1)
  await expect(page.locator('#archive .sheet')).toContainText(archiveNotes.truck[2])
  await page.getByRole('button', { name: de.retry }).click()
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'ready')
  await expect(page.locator('#archive [data-index]')).toBeFocused()
  const before = await image(page)
  await page.keyboard.press('ArrowRight')
  await expect.poll(async () => difference(before, await image(page))).toBeGreaterThan(.03)
  await page.keyboard.press('Escape')
  await expect(link).toBeFocused()
  await page.keyboard.press('Escape')
  await expect.poll(async () => difference(yard, await image(page))).toBeLessThan(.01)
  expect(await page.evaluate(() => Reflect.get(window, 'contexts').size)).toBe(1)
})

test('all six groups open in context, show individual members and recover the same group', async ({ page }) => {
  await visit(page)
  await page.keyboard.press('9')
  const model = page.locator(stage)
  for (const id of ['line', 'runner', 'guard', 'roof', 'outpost', 'tower'] as const) {
    await inspect(page, id)
    const squad = archiveRoles[fileFor(id)].side === 'soviet'
    await expect(model).toHaveAttribute('data-portrait', 'group')
    await expect(page.locator('#archive [data-member]')).toHaveCount(squad ? 6 : 2)
    await expect(page.locator('#archive [data-configuration] option')).toHaveCount(squad ? 0 : id === 'roof' ? 5 : 7)
    const context = await image(page)
    expect(await page.locator('#yard').evaluate(el => (el as HTMLCanvasElement).getContext('webgl2')!.getError())).toBe(0)
    const member = squad ? '4' : '0'
    await page.locator('#archive [data-member="' + member + '"]').click()
    await expect(model).toHaveAttribute('data-portrait', member)
    await expect(model).toHaveAttribute('data-state', 'ready')
    expect(difference(context, await image(page)), id).toBeGreaterThan(.1)
    if (squad) {
      await page.locator('#archive [data-member="1"]').click()
      await expect(model).toHaveAttribute('data-portrait', '1')
    }
    await page.locator('#archive [data-member="group"]').click()
    await expect(model).toHaveAttribute('data-portrait', 'group')
    await expect(model).toHaveAttribute('data-state', 'ready')
    expect(difference(context, await image(page)), id).toBeLessThan(.01)
  }
  await inspect(page, 'car')
  await expect(page.locator('#archive [data-member], #archive [data-configuration]')).toHaveCount(0)
})

test('the tower keeps compatible members and falls back to the group when a crew shrinks', async ({ page }) => {
  await visit(page)
  await page.keyboard.press('9')
  await inspect(page, 'tower')
  const model = page.locator(stage)
  const options = page.locator('#archive [data-configuration]')
  await options.focus()
  await page.keyboard.press('ArrowDown')
  await expect(options).toHaveValue('capacity')
  await expect(model).toHaveAttribute('data-variant', 'capacity')
  await page.locator('#archive [data-member="1"]').click()
  await options.selectOption('capacity-mastered')
  await expect(model).toHaveAttribute('data-variant', 'capacity-mastered')
  await expect(model).toHaveAttribute('data-portrait', '1')
  await page.locator('#archive [data-member="2"]').click()
  await expect(model).toHaveAttribute('data-portrait', '2')
  await options.selectOption('aa')
  await expect(model).toHaveAttribute('data-portrait', 'group')
  await expect(page.locator('#archive [data-member="group"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#archive [data-member="2"]')).toHaveCount(0)
  await options.selectOption('range-mastered')
  await expect(model).toHaveAttribute('data-variant', 'range-mastered')
  await expect(page.locator('#archive [data-member]')).toHaveCount(2)
  await page.locator('#archive [data-member="0"]').click()
  await expect(model).toHaveAttribute('data-portrait', '0')
  await page.keyboard.press('+')
  await expect(model).not.toHaveAttribute('data-zoom', '1')
  await page.keyboard.press('Home')
  await expect(model).toHaveAttribute('data-zoom', '1')
  await expect(model).toHaveAttribute('data-portrait', '0')
  await page.locator('#archive [data-member="group"]').click()
  await expect(options).toHaveValue('range-mastered')
})

test('outdoor gestures resume on the borrowed canvas when reduced motion is turned off', async ({ page }) => {
  await visit(page)
  await page.keyboard.press('9')
  await inspect(page, 'runner')
  for (let step = 0; step < 8; step++) await page.keyboard.press('+')
  await expect(page.locator(stage)).toHaveAttribute('data-zoom', '3')
  const still = await image(page)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(async () => difference(still, await image(page))).toBeGreaterThan(.005)
  expect(await page.locator('#yard').evaluate(el => (el as HTMLCanvasElement).getContext('webgl2')!.getError())).toBe(0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(page.locator(stage)).toHaveAttribute('data-state', 'ready')
  await expect(page.locator(stage)).toHaveAttribute('data-zoom', '3')
  expect(await page.evaluate(() => Reflect.get(window, 'contexts').size)).toBe(1)
})
