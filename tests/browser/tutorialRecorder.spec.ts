/** @file Compare real development recording events around a projector visit without writing player files. */

import { test, expect } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { practice, pick } from './tutorialDriver'
import { navigation } from '../../src/content/navigation'
import { advance, deployFresh, yardState } from './stationDriver'

test.use({ reducedMotion: 'reduce' })

test('only active confirmed recovery ends a recording, navigation and failed loads are silent', async ({page}) => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'feldgrau-test-'))
  // Omit the file writer even if the HMR protocol ever changes. The browser still runs the real development entry.
  const server = await createServer({
    configFile: false, cacheDir, server: { host: '127.0.0.1', port: 0, watch: null },
  })
  try {
    await server.listen()
    await page.addInitScript(() => {
      const send = WebSocket.prototype.send
      WebSocket.prototype.send = function (data) {
        if (typeof data === 'string' && data.includes('feldgrau:playtest')) {
          const message = JSON.parse(data)
          if (message.event === 'feldgrau:playtest') {
            const samples = JSON.parse(sessionStorage.getItem('samples') ?? '[]')
            samples.push([message.data.id, message.data.state.tick, message.data.commands.length, message.data.outcome])
            sessionStorage.setItem('samples', JSON.stringify(samples))
            return
          }
        }
        send.call(this, data)
      }
    })
    const samples = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('samples') ?? '[]') as [string,number,number,string][])
    await page.goto(server.resolvedUrls!.local[0] + '#yard')
    await deployFresh(page)
    await advance(page, 0)
    const key = (name:string) => page.keyboard.press(name)
    const click = (selector:string) => page.locator(selector).click()
    const accept = '#confirmation [data-accept]'
    const restart = async () => {
      await key('Escape')
      await click('#pause [data-pause="restart"]')
      await click('#deployment [data-deploy]')
      await click(accept)
      await expect(page.locator('#yard')).toBeFocused()
    }
    await restart()
    expect(await samples()).toEqual([])
    await page.keyboard.press('v')
    await page.keyboard.press('l')
    await page.locator('[data-issue="delivery"]').click()
    await expect.poll(async () => (await samples()).at(-1)?.[2]).toBe(1)
    await page.keyboard.press('v')
    await page.keyboard.press('F2')
    const before = await samples()
    await page.keyboard.press('8')
    await practice(page, 'placement')
    await pick(page, 'build','right','confirm')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')
    await page.locator('[data-object="table"]').click()
    expect(await samples()).toEqual(before)

    await key('v')
    await advance(page, 61_000)
    await expect(page.locator('#overlay')).toHaveAttribute('data-cleared','1')
    await key('v')
    const queued = await yardState(page)
    const active = await samples()
    await key('Escape')
    const load = '#pause [data-pause="load"]'
    await click(load)
    await key('Escape')
    await expect(page.locator(load)).toBeFocused()
    expect(await samples()).toEqual(active)
    // Reject exactly one in-memory restore after startup. Replacing localStorage would not exercise this branch.
    await page.evaluate(async path => {
      const {Session} = await import(path)
      const retry = Session.prototype.retry
      Session.prototype.retry = function () {
        Session.prototype.retry = retry
        return false
      }
    }, '/src/simulation/session.ts')
    await click(load)
    await click(accept)
    await expect(page.locator('#pause [role="alert"]')).toHaveText(navigation.failed)
    expect(await yardState(page)).toEqual(queued)
    expect(await samples()).toEqual(active)
    await click(load)
    await click(accept)
    await expect.poll(async () => (await samples()).slice(active.length).map(row => row[3])).toEqual(['retried'])
    await key('v')
    await key('v')
    const resumed = await samples()
    await restart()
    await expect.poll(async () => (await samples()).slice(resumed.length).map(row => row[3])).toEqual(['restarted'])
    await key('v')
    await advance(page, 150_000)
    await expect(page.locator('#outcome')).toHaveAttribute('data-status', 'stationLost')
    const finished = await samples()
    await click('#order [data-action="menu"]')
    await click('#pause [data-pause="restart"]')
    await click('#deployment [data-deploy]')
    await click(accept)
    await expect(page.locator('#yard')).toBeFocused()
    expect(await samples()).toEqual(finished)
  } finally {
    await server.close()
    await rm(cacheDir, { recursive:true, force:true })
  }
})
