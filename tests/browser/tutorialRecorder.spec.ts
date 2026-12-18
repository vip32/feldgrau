/** @file Compare real development recording events around a projector visit without writing player files. */

import { test, expect } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'
import { practice, pick } from './tutorialDriver'
import { advance } from './stationDriver'

test('the development recorder receives game orders only', async ({page}) => {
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
            samples.push([message.data.id, message.data.state.tick, message.data.commands.length])
            sessionStorage.setItem('samples', JSON.stringify(samples))
            return
          }
        }
        send.call(this, data)
      }
    })
    const samples = () => page.evaluate(() => JSON.parse(sessionStorage.getItem('samples') ?? '[]') as [string,number,number][])
    await page.goto(server.resolvedUrls!.local[0] + '#yard')
    await page.locator('[data-entry="direct"]').click()
    await page.locator('#deployment [data-deploy]').click()
    await advance(page, 0)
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
    await page.locator('#bunker .room [data-room="yard"]').click()
    expect(await samples()).toEqual(before)
  } finally {
    await server.close()
    await rm(cacheDir, { recursive:true, force:true })
  }
})
