/** @file Observe the production Babylon registry and browser resources from Chromium tests. */

import type { Page } from '@playwright/test'
import type { Engine } from '@babylonjs/core/Engines/engine'
import type { Scene } from '@babylonjs/core/scene'

/** Install before navigation. Record distinct WebGL contexts, including offscreen and detached canvases. */
export async function countContexts(page: Page) {
  await page.addInitScript(() => {
    const seen = new WeakSet()
    let count = 0
    for (const prototype of [HTMLCanvasElement.prototype, OffscreenCanvas.prototype]) {
      prototype.getContext = new Proxy(prototype.getContext, {
        apply(target, receiver, args) {
          const context = Reflect.apply(target, receiver, args)
          if ((context instanceof WebGLRenderingContext || context instanceof WebGL2RenderingContext) && !seen.has(context)) {
            seen.add(context)
            count++
          }
          return context
        },
      })
    }
    Object.defineProperty(window, 'webglContexts', { get: () => count })
  })
}

/** Call when the yard is ready. Observe scenes through the already loaded engine module, independent of minified export names. */
export async function watchResources(page: Page) {
  const snapshot = await page.evaluateHandle(async () => {
    const url = document.querySelector<HTMLLinkElement>('link[rel="modulepreload"][href*="/engine-"]')!.href
    const EngineClass = Object.values(await import(url)).find((candidate): candidate is typeof Engine =>
      typeof candidate === 'function' && 'Instances' in candidate && 'LastCreatedScene' in candidate)
    if (!EngineClass) throw new Error('Production engine registry missing')
    const [engine] = EngineClass.Instances
    const [yard] = engine.scenes
    const created: WeakRef<Scene>[] = []
    let disposed = 0
    const added = engine.onNewSceneAddedObservable.add(scene => {
      created.push(new WeakRef(scene))
      scene.onDisposeObservable.addOnce(() => { disposed++ })
    })
    // Start observing only after leaving the yard. Each archive visit owns its own room sound.
    const Audio = window.AudioContext
    const rooms: WeakRef<AudioContext>[] = []
    window.AudioContext = new Proxy(Audio, {
      construct(target, args) {
        const context = Reflect.construct(target, args)
        rooms.push(new WeakRef(context))
        return context
      },
    })
    const read = () => ({
      audio: rooms.filter(ref => (ref.deref()?.state ?? 'closed') !== 'closed').length,
      engines: EngineClass.Instances.length,
      contexts: Reflect.get(window, 'webglContexts') as number,
      scenes: engine.scenes.length,
      yard: engine.scenes[0] === yard && !yard.isDisposed && engine.getRenderingCanvas() === document.querySelector('#yard'),
      created: created.length,
      disposed,
      retained: created.filter(ref => ref.deref()).length,
    })
    const stop = () => {
      window.AudioContext = Audio
      engine.onNewSceneAddedObservable.remove(added)
    }
    return { read, stop }
  })
  const cdp = await page.context().newCDPSession(page)
  const read = () => snapshot.evaluate(sample => sample.read())
  const afterClose = async () => {
    // Let queued disposal work and browser handle releases finish before checking reachability.
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => resolve())))
    await cdp.send('HeapProfiler.collectGarbage')
    const { jsEventListeners: listeners } = await cdp.send('Memory.getDOMCounters')
    return { ...await read(), listeners }
  }
  const stop = async () => {
    await snapshot.evaluate(sample => sample.stop())
    await snapshot.dispose()
    await cdp.detach()
  }
  return { read, afterClose, stop }
}
