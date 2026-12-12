/** @file Starts the yard, connects the controls and offers a retry if startup fails. */

import { de } from './content/de'
import { makeYard } from './presentation/scene'
import { controls } from './ui/controls'
import { openSession } from './ui/play'
import { opening } from './ui/opening'
import './ui/style.css'

const canvas = document.querySelector<HTMLCanvasElement>('#yard')!
const status = document.querySelector<HTMLElement>('#status')!
document.title = de.title
canvas.setAttribute('aria-label', de.yard)
status.textContent = de.loading

try {
  const yard = await makeYard(canvas)
  const state = openSession()
  status.hidden = true
  const bypass = !!state.session.saved || location.hash === '#yard'
  const entry = bypass ? undefined : await opening(canvas, yard, state.session.run)
  controls(canvas, document.querySelector<HTMLElement>('#overlay')!, yard, state, entry)
  canvas.focus({ preventScroll: true })
} catch (error) {
  console.error('Unable to start the yard', error)
  status.hidden = false
  status.textContent = de.error
  const retry = document.createElement('button')
  retry.textContent = de.retry
  retry.onclick = () => location.reload()
  status.append(retry)
}
