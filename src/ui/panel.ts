/** @file Builds the yard overlay and projects building outlines over the 3D scene. */

import { pauseMarkup } from './pause'
import { navigation } from '../content/navigation'
import { de } from '../content/de'
import { sites, type Site } from '../content/yard'
import { bearing, quarter, project, type View, type Size } from '../presentation/view'
import { icon } from './icons'
import { mapDrawing, mapRenderer } from './map'
import { missionDisplay } from './mission'
import { initialQuality, presets } from '../presentation/quality'

const actions = {
  previous: ['left', ''], next: ['right', ''], rotateLeft: ['turn', 'Q'], rotateRight: ['turn', 'E'],
  zoomOut: ['minus', '−'], zoomIn: ['plus', '+'], reset: ['home', 'R'], photo: ['camera', 'P'],
  help: ['help', 'H'], close: ['close', 'Esc'],
  routes: ['routes', ''], bunker: ['map', 'F2'],
  music: ['audio', ''], cinema: ['camera', ''], reactions: ['reactions', ''], focusWave: ['plus', ''],
  time: ['dusk', 'T'], freeze: ['freeze', 'F'],
  flight: ['flight', 'G'], audio: ['silent', de.soundKey], captions: ['captions', 'U'],
} as const
export type Action = keyof typeof actions | 'briefing' | 'menu' | 'closeSettings' | 'zoomReset' | 'focus'

function button(action: keyof typeof actions, key = false) {
  const [name, shortcut] = actions[action]
  const label = de[action] + (shortcut ? ' (' + shortcut + ')' : '')
  return `<button data-action="${action}" title="${label}" aria-label="${label}">${icon(name)}${key ? '<kbd>' + shortcut + '</kbd>' : ''}</button>`
}

function option(action: keyof typeof actions, toggle = false) {
  const [name, shortcut] = actions[action]
  const label = action === 'time' ? de.lighting : action === 'freeze' ? de.weather : de[action]
  return `<button data-action="${action}"${toggle ? ' aria-pressed="true"' : ''}>
    ${icon(name)}<span>${label}</span>${shortcut ? '<kbd>' + shortcut + '</kbd>' : ''}
    <b></b></button>`
}

function settingsGroup(key: keyof typeof de.settingsGroups, image: Parameters<typeof icon>[0], content: string) {
  return `<details name="yard-settings">
    <summary${key === 'sound' ? ' autofocus' : ''}>${icon(image)}${de.settingsGroups[key]}${icon('right')}</summary>
    <div class="options">${content}</div>
  </details>`
}

// Project the outer roof and foundation corners to build an outline that stays
// visible even when another mesh lies between the camera and the selection.
function silhouette(site: Site, view: View, size: Size) {
  const points = []
  const tower = site.id === 'tower'
  for (const sign of [-1, 1]) {
    const x = site.x + sign * (site.width / 2 + .29)
    for (const side of [-1, 1]) {
      const z = site.z + side * (site.depth / 2 + .31)
      points.push(project(view, size, {x, z}, 0))
      points.push(project(view, size, {x, z}, site.height - (tower ? 0 : 1)))
    }
    points.push(project(view, size, {x, z: site.z}, site.height + .14))
  }
  type Pixel = typeof points[number]
  const half = (list: Pixel[]) => {
    const edge: Pixel[] = []
    for (const p of list) {
      while (edge.length >= 2) {
        const a = edge[edge.length - 2], b = edge[edge.length - 1]
        if ((b.x-a.x)*(p.y-a.y) > (b.y-a.y)*(p.x-a.x)) break
        edge.pop()
      }
      edge.push(p)
    }
    return edge.slice(0, -1)
  }
  points.sort((a,b) => a.x - b.x || a.y - b.y)
  return half(points).concat(half(points.reverse())).map(p => p.x + ',' + p.y).join(' ')
}

/**
 * Replace the overlay contents with the localized yard controls.
 *
 * @returns The dialogs and minimap for input handling, plus a callback to refresh the display.
 */
export function panel(overlay: HTMLElement) {
  overlay.innerHTML = `
    <div class="vignette"></div>
    <svg id="markers" aria-hidden="true"><polygon id="hover"/><polygon id="selected"/></svg>
    <header class="location plate">
      <h1>${de.city}</h1>
      <p>${de.chapter}</p>
    </header>
    ${missionDisplay()}
    <div class="tools">
      <div class="plate actions">
        <button data-action="menu" aria-haspopup="dialog" aria-controls="pause" aria-keyshortcuts="Escape"
          title="${navigation.menu} (Esc)" aria-label="${navigation.menu}">${icon('menu')}</button>
      </div>
    </div>
    ${pauseMarkup()}
    <dialog id="settings" aria-labelledby="settings-title">
      <header><h2 id="settings-title">${de.settings}</h2>
        <button data-action="closeSettings" aria-label="${de.close}">${icon('close')}</button>
      </header>
      <div class="topics">
        ${settingsGroup('sound', 'audio', `
          ${option('audio')}${option('music', true)}${option('reactions', true)}${option('captions')}`)}
        ${settingsGroup('display', 'quality', `
          <label for="quality">${icon('quality')}${de.quality}
            <select id="quality">${(Object.keys(presets) as (keyof typeof presets)[]).map(key =>
              `<option value="${key}" ${key === initialQuality ? 'selected' : ''}>${de.qualities[key]}</option>`).join('')}</select>
          </label>
          <label for="hud-scale">${icon('plus')}${de.scale}
            <select id="hud-scale">${[80,90,100,110].map(n => `<option value="${n}">${n} %</option>`).join('')}</select>
          </label>
          ${option('routes', true)}`)}
        ${settingsGroup('weather', 'dusk', option('time') + option('freeze') + option('flight'))}
        ${settingsGroup('camera', 'camera', `
          ${option('focusWave', true)}${option('cinema', true)}${option('photo')}
          <small hidden>${de.motionOff}</small>`)}
      </div>
    </dialog>
    <div id="sound-error" role="status" hidden>${de.noAudio}</div>
    <div class="map-area">
      <div class="plate overview" title="${de.overview} (M)">${mapDrawing}</div>
      <div class="compass" aria-hidden="true">
        <svg viewBox="-40 -40 80 80">
          <circle r="38" stroke-width="1" stroke="currentColor" fill="#14191be8"/>
          <circle r="32" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray=".8 5.483"/>
          <g id="needle"><path fill="#d64432" d="M0 -15L6 4L0 1L-6 4Z"/>
          <path fill="currentColor" d="M0 17L6 4L0 1L-6 4Z"/><text y="-18" text-anchor="middle">${de.north}</text></g>
        </svg>
      </div>
    </div>
    <nav class="plate camera" aria-label="${de.help}">
      ${button('rotateLeft', true)}${button('rotateRight', true)}
      <span></span>${button('zoomOut')}
      <button data-action="zoomReset" aria-label="${de.zoomReset}" title="${de.zoomReset}">100%</button>
      ${button('zoomIn')}<span></span>${button('reset', true)}
    </nav>
    <aside class="plate selection">
      ${button('previous')}
      <button data-action="focus" title="${de.focus}"><span id="emblem"></span>
        <span class="description" aria-live="polite"><small id="count"></small><strong id="object"></strong></span>
      </button>
      ${button('next')}
    </aside>
    <dialog id="help" aria-labelledby="help-title">
      <header><h2 id="help-title">${de.help}</h2>${button('close')}</header>
      <div class="topics">
        ${de.directions.map(section => `
          <details name="yard-controls">
            <summary>${icon(section.icon)}${section.title}${icon('right')}</summary>
            <dl>${section.rows.map(([key, text]) => `<div><dt>${text}</dt><dd>${key}</dd></div>`).join('')}</dl>
            ${'hint' in section ? `<p>${section.hint}</p>` : ''}
          </details>`).join('')}
      </div>
    </dialog>
  `
  const get = <T extends Element = HTMLElement>(selector: string) => overlay.querySelector<T>(selector)!
  const dialog = get<HTMLDialogElement>('#help')
  const settings = get<HTMLDialogElement>('#settings')
  const pause = get<HTMLDialogElement>('#pause')
  const confirmation = get<HTMLDialogElement>('#confirmation')
  // Keep the selected topic in view on short displays. Reopen at the compact list.
  for (const menu of [dialog, settings]) {
    for (const section of menu.querySelectorAll('details')) {
      section.ontoggle = () => {
        if (section.open) section.scrollIntoView({ block: 'nearest' })
      }
    }
    menu.addEventListener('beforetoggle', event => {
      if (event.newState === 'closed') menu.querySelector('details[open]')?.removeAttribute('open')
    })
  }
  const order = get<HTMLDialogElement>('#order')
  const briefing = get<HTMLDialogElement>('#briefing')
  const quality = get<HTMLSelectElement>('#quality')
  const map = get('.overview')
  const renderMap = mapRenderer(map)
  const selection = get('#selected'), hover = get('#hover')
  const needle = get('#needle'), zoom = get('[data-action="zoomReset"]')
  const counter = get('#count'), name = get('#object'), emblem = get('#emblem')
  const focus = get<HTMLButtonElement>('[data-action="focus"]')
  const time = get<HTMLButtonElement>('[data-action="time"]')
  const freeze = get<HTMLButtonElement>('[data-action="freeze"]')
  const audio = get('[data-action="audio"]')
  const captions = get('[data-action="captions"]')
  const subtitle = get('#subtitle')
  const error = get('#sound-error')
  function toggle(key: 'music' | 'cinema' | 'routes' | 'audio' | 'captions' | 'focusWave' | 'reactions', enabled: boolean) {
    const button = get('[data-action="' + key + '"]')
    button.setAttribute('aria-pressed', String(enabled))
    button.querySelector('b')!.textContent = enabled ? de.enabled : de.disabled
  }
  function motion(reduced: boolean, enabled: boolean, cinema: boolean) {
    toggle('cinema', cinema && !reduced)
    get<HTMLButtonElement>('[data-action="cinema"]').disabled = reduced
    toggle('focusWave', enabled && !reduced)
    get<HTMLButtonElement>('[data-action="focusWave"]').disabled = reduced
    get('#settings small').hidden = !reduced
  }
  toggle('reactions', true)
  toggle('music', true)
  const hudScale = get<HTMLSelectElement>('#hud-scale')
  const scaleKey = 'feldgrau.settings.scale'
  const compact = matchMedia('(max-width: 1120px), (max-height: 590px)')
  let preference = '100'
  function applyScale(value: string) {
    hudScale.value = value
    if (!hudScale.value) hudScale.value = '100'
    preference = hudScale.value
    hudScale.querySelector<HTMLOptionElement>('[value="110"]')!.disabled = compact.matches
    if (compact.matches && preference === '110') hudScale.value = '100'
    overlay.style.setProperty('--hud', String(Number(hudScale.value) / 100))
  }
  try { applyScale(localStorage.getItem(scaleKey) ?? '100') } catch { applyScale('100') }
  compact.addEventListener('change', () => applyScale(preference))
  hudScale.onchange = () => {
    applyScale(hudScale.value)
    try { localStorage.setItem(scaleKey, hudScale.value) } catch { /* Use the session value. */ }
  }
  const routeKey = 'feldgrau.settings.routes'
  const viewer = overlay.parentElement!
  function routes(enabled: boolean) {
    toggle('routes', enabled)
    viewer.toggleAttribute('data-hide-routes', !enabled)
  }
  try { routes(localStorage.getItem(routeKey) !== 'off') } catch { routes(true) }
  function toggleRoutes() {
    const enabled = viewer.hasAttribute('data-hide-routes')
    routes(enabled)
    try { localStorage.setItem(routeKey, enabled ? 'on' : 'off') } catch { /* Keep this page's choice. */ }
  }
  function sound(enabled: boolean, failed = false) {
    toggle('audio', enabled)
    audio.querySelector('svg')!.outerHTML = icon(enabled ? 'audio' : 'silent')
    error.hidden = !failed
  }
  function radio(passing: boolean, speaking: boolean, enabled: boolean) {
    const state = passing ? 'passing' : 'idle'
    if (overlay.dataset.flight !== state) overlay.dataset.flight = state
    if (captions.getAttribute('aria-pressed') !== String(enabled)) toggle('captions', enabled)
    const hide = !(enabled && speaking)
    if (subtitle.hidden !== hide) subtitle.hidden = hide
  }
  function atmosphere(dusk: boolean, paused: boolean, fading: boolean) {
    const phase = dusk ? 'dusk' : 'afternoon'
    time.querySelector('svg')!.outerHTML = icon(phase)
    time.querySelector('b')!.textContent = de[phase]
    time.title = de.time + ' (T)'
    time.setAttribute('aria-label', de[phase] + ' · ' + time.title)
    time.setAttribute('aria-pressed', String(dusk))
    time.setAttribute('aria-busy', String(fading))
    const action = paused ? 'resume' : 'freeze'
    freeze.querySelector('svg')!.outerHTML = icon(action)
    freeze.querySelector('b')!.textContent = paused ? de.still : de.animated
    freeze.setAttribute('aria-pressed', String(paused))
    freeze.title = de[action] + ' (F)'
    freeze.setAttribute('aria-label', freeze.title)
  }
  let previous: Site | null | undefined

  /**
   * Update the camera indicators, minimap and site details for the current view.
   * Use the canvas size in CSS pixels to align both outlines with the scene.
   */
  function render(view: View, size: Size, site: Site | null, hovered: Site | null) {
    if (previous !== site) {
      emblem.innerHTML = site ? icon(site.id) : icon('home')
      name.textContent = site ? de.buildings[site.id] : de.empty
      counter.textContent = de.selection + '   ' + (site ? '0' + (sites.indexOf(site) + 1) : '–') + ' / 0' + sites.length
      focus.disabled = !site
      previous = site
    }
    const percentage = Math.round(view.zoom * 100) + '%'
    if (percentage !== zoom.textContent) zoom.textContent = percentage
    needle.setAttribute('transform', 'rotate(' + -(bearing + view.turn * quarter) * 180 / Math.PI + ')')
    selection.setAttribute('points', site ? silhouette(site, view, size) : '')
    hover.setAttribute('points', hovered && hovered !== site ? silhouette(hovered, view, size) : '')
    renderMap(view, size, site)
  }
  return { render, pause, confirmation, dialog, order, briefing, map, atmosphere, sound, toggle, toggleRoutes, motion, radio, quality, settings }
}
