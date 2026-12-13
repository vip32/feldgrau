/** @file A cut-paper exercise with a reusable ink layer and moving silhouettes. */

import { archiveRoles, fileFor, archiveText as text, type ArchiveId } from '../content/archive'
import { de } from '../content/de'
import { demo, type DemoFrame } from '../presentation/archiveDemo'
import { archiveStamp } from './archiveStamp'

const deck = 'M24 28h52v3H24z M27 31v10m46 0V31'
const platform = 'M24 28h52l-6 7H30z M32 28v-4h36v4'
const tracks = 'M37 9v32m2 0V9m22 0v32m2 0V9M31 19h36v15H31zM30 19l7-6h24l7 6M34 22v8h5v-8zm9 0v8h5v-8zm9 0v8h5v-8zm9 0v8h4v-8z'
const two = 'M5 18h90M5 38h90'
const contexts: Partial<Record<ArchiveId, string>> = {
  roof: deck + ' M28 31l-8 9h60l-8-9M50 32v9m-4-7h8m-8 3h8',
  tower: deck + ' M37 31l4 14m22-14-4 14M39 32l20 11m2-11L41 43M25 25v-4h50v4',
  outpost: platform + ' M26 34l-7 6h62l-8-6M43 40v-4h14v4',
  reserve: 'M6 30h68M83 29V11l12 4-12 4m-3 10h11l5 4H76z',
  stuka: tracks, flight: tracks, runner: two, tank: two,
  guard: 'M6 33h41l37-21', truck: 'M5 30h38v-4m0-14h50M51 40h42',
}

function token(id: ArchiveId) {
  if (id === 'line' || id === 'guard' || id === 'runner') {
    const gap = id === 'guard' ? 3.8 : 5
    const people = [[-1, -1], [-1, 1], [1, 0], [0, -1], [0, 1]]
    const group = people.map(([x, y]) => `<circle cx="${x * gap}" cy="${y * 4}" r="1.8"/>`).join('')
    return '<path d="M-9-9h18v1.7H-9z"/>' + group
  }
  const tilt = id === 'stuka' || id === 'flight' ? 90 : 0
  return `<g transform="rotate(${tilt})"><svg x="-10" y="-6" width="20" height="12">${archiveStamp(fileFor(id))}</svg></g>`
}

/** Build the page once. The last pose always contains the complete cast. */
export function diagram(id: ArchiveId) {
  const actors = demo(id, 6).actors.map((actor, i) => {
    const ink = actor.id !== id ? '#36372c' : '#872f23'
    const link = id === 'car' && !i ? '<path stroke="currentColor" fill="none" stroke-dasharray="1" d="M-8 4l-12 6"/>' : ''
    return `<g data-actor="" fill="currentColor" style="color:${ink}">${link}${token(actor.id)}</g>`
  })
  return `<svg viewBox="0 0 100 48" aria-hidden="true" focusable="false">
    <path d="M2 7V2h5m86 0h5v5M2 41v5h5m86 0h5v-5" fill="none" stroke="currentColor" stroke-width=".5"/>
    <path d="${contexts[id] ?? 'M5 30h90'}" fill="none" stroke="currentColor" opacity=".7" stroke-width=".65"/>
    ${actors.join('')}</svg>`
}

/** Reposition the existing tokens for one local exercise frame, leaving ink and layout intact. */
export function sketch(host: Element, frame: DemoFrame) {
  host.querySelectorAll<SVGGElement>('[data-actor]').forEach((el, i) => {
    const actor = frame.actors[i]
    el.style.display = actor ? '' : 'none'
    if (actor) {
      const [x,, z] = actor.position
      el.setAttribute('transform', `translate(${x} ${z}) rotate(${actor.yaw * 180 / Math.PI})`)
    }
  })
}

/**
 * Play one silent page example, using elapsed milliseconds from the archive scheduler.
 * Reduced motion advances by hand through the start, middle and end of the same route.
 * The caller owns the panel and restores the drawings on stop, completion or failure.
 */
export function exercise(panel: HTMLElement, id: ArchiveId, finish: (failed: boolean) => void) {
  panel.innerHTML = `
    <div data-sketch>${diagram(id)}</div>
    <div data-demo-label aria-live="polite"></div>
    <div>
      <button data-demo-skip>${text.skip}</button>
      <button data-demo-next hidden>${text.next}</button>
    </div>`
  const paper = panel.querySelector('[data-sketch]')!
  const label = panel.querySelector('[data-demo-label]')!
  const skip = panel.querySelector<HTMLButtonElement>('[data-demo-skip]')!
  const next = panel.querySelector<HTMLButtonElement>('[data-demo-next]')!
  let seconds = 0

  function stop() { finish(false) }

  function draw(ms: number, still: boolean) {
    try {
      if (!still) seconds += ms / 1000
      if (seconds > 6) {
        stop()
        return false
      }
      const beat = Math.min(2, Math.floor(seconds / 2))
      const frame = demo(id, still ? beat * 3 : seconds)
      const { upgrade } = frame.selection
      const { side, category } = archiveRoles[fileFor(id)]
      const crew = side === 'german' && category === 'personnel'
      const variant = crew ? ' · ' + (upgrade ? de[upgrade] : text.base) : ''
      const caption = `${text.example} ${beat + 1}/3${variant} · ${frame.label}`
      if (label.textContent !== caption) label.textContent = caption
      sketch(paper, frame)
      if (next.hidden === still) {
        next.hidden = !still
        if (document.activeElement === (still ? skip : next)) (still ? next : skip).focus()
      }
      if (still) next.textContent = beat === 2 ? text.finish : text.next
      return !still
    } catch {
      finish(true)
      return false
    }
  }

  skip.onclick = stop
  next.onclick = () => {
    if (seconds >= 4) return stop()
    seconds = seconds < 2 ? 3 : 6
    draw(0, true)
  }
  skip.focus()
  return { draw, stop }
}
