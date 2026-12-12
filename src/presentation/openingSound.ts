/** @file Synthesizes wheel joints and steam under the two engines in the train opening. */

import { engineSound } from './engineSound'
import type { engineSources } from './flight'
import { openingDuration } from './openingShot'
import { trainSound } from './trainSound'

/**
 * Create a silent, single-use opening mixer. Call enable from a gesture and
 * check its boolean result before updating with film seconds and engine poses.
 * Silence releases the voices on mute or tab hide. The next update resumes
 * at its supplied time. Dispose permanently on skip or cut to the dossier.
 */
export function openingSound() {
  let context: AudioContext | undefined
  let engines: ReturnType<typeof engineSound> | undefined
  let train: ReturnType<typeof trainSound> | undefined
  let disposed = false

  async function enable() {
    if (disposed) return false
    try {
      context ??= new AudioContext()
      engines ??= engineSound(context)
      if (!await engines.enable() || disposed) return false
      train ??= trainSound(context, 'arrival')
      return true
    } catch {
      return false
    }
  }

  function silence() {
    engines?.silence()
    train?.silence()
  }

  function update(seconds: number, sources: ReturnType<typeof engineSources>) {
    if (disposed || !train || !context || !engines) return
    if (context.state !== 'running' || seconds < 0 || seconds >= openingDuration) return silence()
    train.update(seconds)
    engines.update(sources)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    silence()
    if (context && context.state !== 'closed') void context.close().catch(() => {})
    train = undefined
    context = undefined
    engines = undefined
  }
  return { enable, update, silence, dispose }
}
