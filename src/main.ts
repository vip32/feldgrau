/** @file Starts the yard, connects the controls and offers a retry if startup fails. */

import { de } from './content/de'
import { recordPlaytest } from './development/playtest'
import { makeYard } from './presentation/scene'
import { controls } from './ui/controls'
import { openSession } from './ui/play'
import './ui/style.css'

const canvas = document.querySelector<HTMLCanvasElement>('#yard')!
const status = document.querySelector<HTMLElement>('#status')!
document.title = de.title
canvas.setAttribute('aria-label', de.yard)
status.textContent = de.loading

try {
  const yard = await makeYard(canvas)
  const state = openSession()
  if (import.meta.env.DEV && import.meta.hot && ['127.0.0.1', 'localhost', '[::1]'].includes(location.hostname)) {
    const hot = import.meta.hot
    recordPlaytest(state.session, sample => hot.send('feldgrau:playtest', sample))
  }
  status.hidden = true
  controls(canvas, document.querySelector<HTMLElement>('#overlay')!, yard, state)
} catch (error) {
  console.error('Unable to start the yard', error)
  status.hidden = false
  status.textContent = de.error
  const retry = document.createElement('button')
  retry.textContent = de.retry
  retry.onclick = () => location.reload()
  status.append(retry)
}
