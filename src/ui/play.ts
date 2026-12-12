/** @file Connects the mission clock, live controls, order sheets and browser checkpoint storage. */

import { de } from '../content/de'
import { mission } from '../content/mission'
import { sites, type Site } from '../content/yard'
import type { Size, View } from '../presentation/view'
import { nextWave, rules, ticksPerSecond, type Order } from '../simulation/run'
import { Session } from '../simulation/session'
import { battleMarkers } from './markers'
import { clock, money, points, type Sheet } from './mission'
import { earlySheet, orderSheet, report, restartSheet, siteName } from './orders'
import { icon } from './icons'

const saveKey = 'feldgrau.stalingrad.checkpoint'
const speeds = [1, 2, 3, .5] as const
const { delivery, departureSeconds, waves, station } = mission

/** Read the local slot once before choosing the entry screen. Blocked storage permits in-memory play. */
export function openSession() {
  let stored: string | null = null
  let local = true
  try { stored = localStorage.getItem(saveKey) } catch { local = false }
  const session = new Session(stored)
  return { session, local, invalid: stored !== null && !session.saved }
}

/** Mount the loaded session. The yard scheduler calls update before drawing each visible frame. */
export function play(overlay: HTMLElement, requestDraw: () => void, state: ReturnType<typeof openSession>) {
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => overlay.querySelector<T>(selector)!
  const dialog = get<HTMLDialogElement>('#order')
  const briefing = get<HTMLDialogElement>('#briefing')
  const detail = get('.order-detail')
  const toggle = get<HTMLButtonElement>('[data-play="toggle"]')
  const early = get<HTMLButtonElement>('[data-play="early"]')
  const undo = get('[data-play="undo"]')
  const train = get('.timetable')
  const news = get('#news')
  const markers = battleMarkers(overlay)
  let previous: number | null = null
  let selected: Site | null = sites[0]
  let target: string = sites[0].id
  let sheet: Sheet = 'build'
  const { session } = state
  let local = state.local
  // An invalid slot still needs removal on a confirmed restart.
  let lastSave = state.invalid ? undefined : session.saved
  let notice = state.invalid ? de.expired : ''
  if (session.saved) notice = de.checkpoint + ' · ' + de.wave + ' ' + session.run.cleared
  let noticeUntil = session.run.tick + ticksPerSecond * 6
  let lastTick = -1
  let lastSecond = -1
  let hudChanged = true

  function announce(message: string) {
    hudChanged = true
    notice = message
    noticeUntil = session.run.tick + ticksPerSecond * 6
  }

  function persist() {
    if (session.saved === lastSave) return
    lastSave = session.saved
    try {
      if (lastSave) localStorage.setItem(saveKey, lastSave)
      else localStorage.removeItem(saveKey)
      local = true
    } catch { local = false }
  }

  function running() {
    return session.mode === 'playing' && session.run.status === 'holding' && !document.hidden &&
      !overlay.hidden && !overlay.querySelector('dialog[open], :popover-open')
  }

  function show(title: string, content: string, kind: string) {
    previous = null
    get('#order-name').textContent = title
    dialog.dataset.sheet = kind
    detail.innerHTML = content
    const retry = detail.querySelector<HTMLButtonElement>('[data-play="retry"]')
    if (retry) retry.disabled = !session.saved
    if (!dialog.open) dialog.showModal()
  }

  function openSheet(key: Sheet, id: string) {
    if (session.run.status !== 'holding') return openReport()
    sheet = key
    target = id
    show(de[key], orderSheet(session.preview, target, key, session.mode === 'paused'), key)
  }

  function openReport() {
    show(de.result, report(session.run), 'result')
  }

  function sync() {
    const now = performance.now()
    const { run } = session
    const { station: before, cleared, delivery: state } = run
    if (running()) {
      if (previous !== null) session.advance(now - previous)
      previous = now
    } else previous = null
    if (run.tick === lastTick) return
    if (before !== run.station) announce(de.breach + ' · −' + (before - run.station))
    if (run.cleared > cleared) {
      persist()
      const save = run.cleared < waves.length ? ' · ' + (local ? de.saved : de.unsaved) : ''
      announce(de.wave + ' ' + run.cleared + ' · +' + money(rules.waveReward) + save)
    }
    if (state !== run.delivery) announce(run.delivery === 'arrived'
      ? de.delivery + ' · +' + money(rules.deliveryReward) : de.deliveryState[run.delivery])
    if (run.status !== 'holding') openReport()
  }

  function refresh() {
    const run = session.preview
    const { mode, speed, queue } = session
    const seconds = run.tick / ticksPerSecond
    const elapsed = Math.floor(seconds)
    const start = nextWave(run)
    const finished = run.status !== 'holding'
    const wave = Math.min(waves.length, run.cleared + 1)
    const waiting = start !== null
    const label = de.wave + ' ' + wave + '/' + waves.length
    get('#money').textContent = money(run.rm)
    get('#points').textContent = points(run.commandPoints)
    get('#points').parentElement!.setAttribute('aria-label', de.points + ' · ' + points(run.commandPoints))
    get('#health').textContent = String(run.station)
    get('#gauge').style.setProperty('--health', run.station / station.initial * 100 + '%')
    get('.wave').classList.toggle('danger', run.station <= station.initial * .3)
    get('#departure').textContent = clock(departureSeconds - seconds)
    get('#elapsed').textContent = clock(elapsed)
    get('.speed').textContent = String(speed).replace('.', ',') + '×'
    const button = finished ? de.summary : de.mode[mode]
    toggle.innerHTML = icon(!finished && mode === 'playing' ? 'freeze' : 'resume') + button
    toggle.title = button + ' (V)'
    early.disabled = !waiting
    early.title = waiting ? de.early + ' (N) · +' + money(rules.earlyReward) : de.groups
    const entered = run.spawned - waves.slice(0, wave - 1).reduce((sum, w) => sum + w.count, 0)
    early.innerHTML = waiting ? label + ' ' + de.inTime + ' ' + clock(start - seconds) + icon('right')
      : run.cleared === waves.length ? de.departure + ' · ' + clock(departureSeconds - seconds)
      : label + ' · ' + de.groups + ' ' + entered + '/' + waves[wave - 1].count
    undo.hidden = !queue.length
    if (queue.length) undo.innerHTML = de.pending + ' · ' + queue.length + icon('close')
    const arriving = seconds < delivery.arrivalSeconds
    get('.timetable small').textContent = arriving ? de.train : de.departure
    get('.timetable strong').textContent = clock((arriving ? delivery.arrivalSeconds : departureSeconds) - seconds)
    get('.booking').textContent = run.delivery === 'open' ? de.bookingCountdown + ' ' +
      clock(delivery.bookingClosesSeconds - seconds) : de.deliveryState[run.delivery]
    train.dataset.delivery = run.delivery
    get('#remaining').textContent = run.station + ' / ' + station.initial
    get('#brief-state').textContent = clock(elapsed) + ' · ' + label + ' · ' + de.deliveryState[run.delivery]
    get<HTMLButtonElement>('#briefing [data-play="retry"]').disabled = !session.saved
    const info = []
    if (notice && run.tick <= noticeUntil) info.push(notice)
    else if (!run.posts.length && mode === 'ready' && !session.saved) info.push(de.startHint)
    if (run.priorityUntil > run.tick) info.push(de.priority + ' · ' + clock((run.priorityUntil-run.tick)/ticksPerSecond))
    news.textContent = info.join(' · ')
    news.hidden = !info.length
    overlay.dataset.mode = mode
    lastSecond = elapsed
    hudChanged = false
  }

  function update(view: View, size: Size, site: Site | null, dirty: boolean) {
    selected = site
    sync()
    const run = session.run
    if (lastTick !== run.tick || dirty) {
      if (hudChanged || lastSecond !== Math.floor(run.tick / ticksPerSecond)
        || (lastTick < run.priorityUntil && run.tick >= run.priorityUntil)
        || run.groups.length !== get('#groups').childElementCount) refresh()
      markers(view, size, session.preview, session.mode === 'ready')
    }
    lastTick = run.tick
  }

  function command(action: string) {
    const { run } = session
    hudChanged = true
    if (action === 'toggle') {
      if (run.status !== 'holding') return openReport()
      session.toggle()
    } else if (action === 'speed') {
      session.speed = speeds[(speeds.indexOf(session.speed) + 1) % speeds.length]
    } else if (action === 'early') {
      if (nextWave(run) !== null) show(de.early, earlySheet(session.preview), 'early')
    } else if (action === 'jump') {
      if (session.early()) {
        const result = run.cleared === 1 ? ' · ' + de.deliveryState[run.delivery] : ''
        announce(de.early + ' · +' + money(rules.earlyReward) + result)
        dialog.close()
      }
    } else if (action === 'undo') {
      session.undo()
      notice = ''
    } else if (action === 'retry') {
      if (session.retry()) {
        briefing.close()
        dialog.close()
        announce(de.checkpoint + ' · ' + de.wave + ' ' + session.run.cleared)
      }
    } else if (action === 'restart') {
      briefing.close()
      show(de.restart, restartSheet(), 'restart')
    } else if (action === 'reset') {
      session.restart()
      notice = ''
      persist()
      dialog.close()
    } else if (action === 'cancel') dialog.close()
    previous = null
    requestDraw()
  }

  function submit(kind: Order['kind']) {
    const order: Order = kind === 'delivery' || kind === 'priority' ? { kind } : { kind, id: target }
    if (!session.order(order)) return
    const label = 'id' in order ? siteName(target) : ''
    announce(kind === 'priority' ? '' : [label, kind === 'delivery' ? de.deliveryState.booked : de[kind]].filter(Boolean).join(' · '))
    dialog.close()
    requestDraw()
  }

  overlay.addEventListener('click', event => {
    const button = (event.target as Element).closest('button')
    if (!button) return
    const { play, order, issue, siteChoice, position, sheet: change } = button.dataset
    if (play) command(play)
    else if (issue) submit(issue as Order['kind'])
    else if (order) {
      const id = selected?.id ?? sites[0].id
      const posts = session.preview.posts
      const first = posts.find(p => !p.upgrade) ?? posts[0]
      const current = posts.find(p => p.id === id)
      const upgradeId = current && !current.upgrade ? id : first?.id ?? id
      openSheet(order as Sheet, order === 'upgrade' ? upgradeId : id)
    } else if (position) {
      openSheet(session.preview.posts.some(p => p.id === position) ? 'upgrade' : 'build', position)
    } else if (siteChoice || change) {
      openSheet((change as Sheet | undefined) ?? sheet, siteChoice ?? target)
      get(`[data-site-choice="${target}"]`).focus({ preventScroll: true })
    }
  })

  function resetClock() {
    previous = null
    requestDraw()
  }
  for (const modal of overlay.querySelectorAll('dialog')) modal.addEventListener('close', resetClock)
  get('#settings').addEventListener('toggle', resetClock)
  document.addEventListener('visibilitychange', resetClock)
  return { session, update, running, command, resetClock }
}
