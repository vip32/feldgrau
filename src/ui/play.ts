/** @file Connects the mission clock, live controls, order sheets and browser checkpoint storage. */

import { de } from '../content/de'
import { story as text } from '../content/story'
import { mission } from '../content/mission'
import { grid } from '../content/field'
import { sites, type Site } from '../content/yard'
import type { Size, View } from '../presentation/view'
import { balance, nextWave, rules, ticksPerSecond, type Order } from '../simulation/run'
import { Session } from '../simulation/session'
import { costsFor } from '../simulation/rules'
import type { discovery } from './discovery'
import type { ArchiveFile } from '../content/archive'
import type { archive } from './archive'
import { missionOptions, recordAttempt } from './refinement'
import { refinement as extra } from '../content/refinement'
import { research } from './research'
import { support } from './support'
import { stationMarker } from './station'
import { battleMarkers } from './markers'
import { alerts } from './alerts'
import { clock, money, points, schedule, type Sheet } from './mission'
import { earlySheet, leaveSheet, orderSheet, report, restartSheet, siteName } from './orders'
import { carriageSheet, guide, journal, radioSheet } from './story'
import { icon } from './icons'

const saveKey = 'feldgrau.stalingrad.checkpoint'
const speeds = [1, 2, 3, .5] as const
const { delivery, departureSeconds, waves, station } = mission

/** Validate the local slot once before the title offers Continue. Blocked storage permits in-memory play. */
export function openSession() {
  let stored: string | null = null
  let local = true
  try { stored = localStorage.getItem(saveKey) } catch { local = false }
  const session = new Session(stored)
  return { session, local, invalid: stored !== null && !session.saved }
}

/** Mount the loaded session. The yard scheduler calls update before drawing each visible frame. */
export function play(overlay: HTMLElement, requestDraw: () => void, state: ReturnType<typeof openSession>,
  discoveries: ReturnType<typeof discovery>, viewer: ReturnType<typeof archive>) {
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => overlay.querySelector<T>(selector)!
  const dialog = get<HTMLDialogElement>('#order')
  const radio = get<HTMLDialogElement>('#transmission')
  const hint = get('#guide')
  let lastHint = ''
  let skipFlight = false
  let journalKey = ''
  radio.addEventListener('cancel', event => event.preventDefault())
  const briefing = get<HTMLDialogElement>('#briefing')
  const detail = get('.order-detail')
  const toggle = get<HTMLButtonElement>('[data-play="toggle"]')
  const early = get<HTMLButtonElement>('[data-play="early"]')
  const undo = get('[data-play="undo"]')
  const train = get('.timetable')
  const news = get('#news')
  const gate = stationMarker(overlay)
  const markers = battleMarkers(overlay)
  const signals = alerts(overlay)
  let previous: number | null = null
  let selected: Site | null = sites[0]
  let target: string = sites[0].id
  let sheet: Sheet = 'build'
  const { session } = state
  const training = research(briefing, session, requestDraw)
  const options = missionOptions(briefing, session, () => {
    lastTick = -1
    hudChanged = true
    journalKey = ''
    refresh()
    requestDraw()
  })
  let local = state.local
  // An invalid slot still needs removal on a confirmed restart.
  let lastAttempt = state.invalid ? undefined : session.saved
  let notice = state.invalid ? de.expired : ''
  if (session.saved) notice = de.checkpoint + ' · ' + de.wave + ' ' + session.run.cleared
  let noticeUntil = session.run.tick + ticksPerSecond * 6
  let lastTick = -1
  let lastSecond = -1
  let hudChanged = true
  const weapons = support(overlay, session, message => {
    announce(message)
    requestDraw()
  })

  function announce(message: string) {
    hudChanged = true
    notice = message
    noticeUntil = session.run.tick + ticksPerSecond * 6
  }

  function persist() {
    if (session.saved === lastAttempt) return
    lastAttempt = session.saved
    try {
      if (lastAttempt) localStorage.setItem(saveKey, lastAttempt)
      else localStorage.removeItem(saveKey)
      local = true
    } catch {
      // Retry with the next checkpoint. Never write on every animation frame.
      local = false
    }
    hudChanged = true
  }

  // Keep the full and compact layouts independent for the lifetime of the page.
  const navigation = { play: 'auto', watch: 'hidden' }
  let watching = false
  function toggleMap() {
    const mode = watching ? 'watch' : 'play'
    // At small sizes CSS can omit the map before the first keypress.
    navigation[mode] = get('.map-area').getClientRects().length ? 'hidden' : 'shown'
    overlay.dataset.navigation = navigation[mode]
  }

  function display(mode: 'play' | 'watch' | 'photo') {
    if (mode !== 'play') discoveries.flush(true)
    const wasPhoto = overlay.hidden
    watching = mode === 'watch'
    overlay.toggleAttribute('data-minimal', watching)
    if (mode !== 'photo') overlay.dataset.navigation = navigation[mode]
    overlay.hidden = mode === 'photo'
    if (wasPhoto || mode === 'photo') previous = null
    requestDraw()
  }

  function dialogOpen() {
    return viewer.active() || !!overlay.querySelector('dialog[open], :popover-open')
  }

  function running() {
    return session.mode === 'playing' && session.run.status === 'holding' && !document.hidden &&
      !overlay.hidden && !overlay.hasAttribute('data-lobby') && !dialogOpen()
  }

  function show(title: string, content: string, kind: string) {
    previous = null
    get('#order-name').textContent = title
    dialog.returnValue = ''
    dialog.dataset.sheet = kind
    detail.innerHTML = content
    training.sheet(kind, detail)
    const retry = detail.querySelector<HTMLButtonElement>('[data-play="retry"]')
    if (retry) retry.disabled = !session.saved
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
  }

  function openSheet(key: Sheet, id: string) {
    if (session.run.status !== 'holding') return openReport()
    sheet = key
    target = id
    show(de[key], orderSheet(session.preview, target, key, session.mode === 'paused', session.queue), key)
  }

  function requests() {
    openSheet('request', session.preview.reserve?.site ?? grid[0].id)
  }

  function openReport() {
    show(de.result, report(session.run), 'result')
    requestDraw()
  }

  function sync(timeScale = 1) {
    const now = performance.now()
    const { run } = session
    const { station: before, cleared, delivery: state, bonus } = run
    const eventCount = run.moments.length
    if (running()) {
      if (previous !== null) session.advance((now - previous) * timeScale)
      previous = now
    } else previous = null
    // Setup orders commit without advancing the clock. Keep quiet on the first frame of a decision or ending.
    discoveries.flush(watching || !!overlay.hidden || run.radio === 'pending' || run.status !== 'holding')
    if (watching && (run.radio === 'pending' || run.status !== 'holding')) display('play')
    if (run.radio === 'pending' && !radio.open) {
      previous = null
      skipFlight = false
      persist()
      radio.innerHTML = radioSheet(run)
      if (!local) radio.insertAdjacentHTML('beforeend', `<p class="missing">${de.unsaved}</p>`)
      radio.showModal()
      radio.querySelector<HTMLButtonElement>('[data-reply="schedule"]')!.focus()
    }
    if (session.saved) persist()
    if (run.tick === lastTick) return
    // A final crossing can also pay the wave reward. Keep the loss visible.
    if (before !== run.station) announce(de.breach + ' · −' + (before - run.station))
    else if (run.cleared > cleared) {
      const save = run.cleared < waves.length && local ? ' · ' + de.saved : ''
      announce(de.wave + ' ' + run.cleared + ' · +' + money(rules.waveReward) + save)
    }
    if (state !== run.delivery) announce(run.delivery === 'arrived'
      ? de.delivery + ' · +' + money(rules.deliveryReward) : de.deliveryState[run.delivery])
    if (run.bonus !== bonus) {
      if (run.bonus === 'earned') announce(extra.bonus + ' · +' + money(rules.bonusReward))
      if (run.bonus === 'missed') announce(extra.bonus + ' · ' + extra.missed)
    }
    if (run.moments.length > eventCount) {
      const entry = run.moments.at(-1)!
      if (entry.id && (entry.kind === 'loss' || entry.kind === 'damage')) {
        announce(siteName(entry.id) + ' · ' + (entry.kind === 'loss' ? extra.lost : extra.damaged) + ' (X)')
      }
    }
  }

  function refresh() {
    training.update()
    options()
    const committed = session.run
    if (committed.status !== 'holding') recordAttempt(committed)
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
    early.title = waiting ? de.early + ' (N) · +' + money(balance(run).earlyReward) : de.present
    early.innerHTML = waiting ? label + ' ' + de.inTime + ' ' + clock(start - seconds) + icon('right')
      : run.cleared === waves.length ? de.departure + ' · ' + clock(departureSeconds - seconds)
      : label + ' · ' + de.present + ' ' + run.groups.length
    signals(run, wave, waiting)
    overlay.toggleAttribute('data-last-minute', seconds >= departureSeconds - 60 && !finished)
    overlay.dataset.difficulty = run.difficulty
    overlay.dataset.seed = String(run.seed)
    if (overlay.dataset.wave !== String(wave)) {
      overlay.dataset.wave = String(wave)
      briefing.querySelectorAll('.wave-list li').forEach((row, i) => row.toggleAttribute('data-active', i === wave - 1))
    }
    undo.hidden = !queue.length
    if (queue.length) undo.innerHTML = de.pending + ' · ' + queue.length + icon('close')
    const arriving = seconds < run.arrivalSeconds
    const key = [run.ruleVersion, run.bonus, run.bonusWave, run.radio, run.carriage, run.delivery, seconds >= run.arrivalSeconds,
      seconds >= mission.story.duskSeconds, seconds >= mission.story.archiveSeconds].join('/')
    if (key !== journalKey) {
      get('[data-rapid-price]').textContent = money(costsFor(run).capacity)
      briefing.querySelectorAll<HTMLElement>('[data-ap]').forEach(item => item.hidden = run.ruleVersion < 10)
      get('#schedule').innerHTML = schedule(run.arrivalSeconds)
      get('#journal').innerHTML = journal(run)
      journalKey = key
    }
    const lesson = guide(run)
    if (lesson !== lastHint) {
      hint.innerHTML = lesson
      lastHint = lesson
    }
    overlay.dataset.cleared = String(run.cleared)
    overlay.dataset.radio = run.radio
    overlay.dataset.carriage = run.carriage
    overlay.dataset.status = run.status
    get('.timetable small').textContent = arriving ? de.train : de.departure
    get('.timetable strong').textContent = clock((arriving ? run.arrivalSeconds : departureSeconds) - seconds)
    get('.booking').textContent = run.delivery === 'open' ? de.bookingCountdown + ' ' +
      clock(delivery.bookingClosesSeconds - seconds) : arriving || run.carriage === 'open' ?
        de.deliveryState[run.delivery] : text[run.carriage]
    train.dataset.delivery = run.delivery
    get('#remaining').textContent = run.station + ' / ' + station.initial
    get('#brief-state').textContent = clock(elapsed) + ' · ' + label + ' · ' + de.deliveryState[run.delivery]
    get<HTMLButtonElement>('#briefing [data-play="retry"]').disabled = !session.saved
    const info = []
    if (!local && session.saved) info.push(de.unsaved)
    else if (notice && run.tick <= noticeUntil) info.push(notice)
    else if (run.delivery === 'booked' && mode === 'ready' && run.posts.some(post => post.upgrade)) info.push(text.ready)
    else if (!run.posts.length && mode === 'ready' && !session.saved) info.push(de.goal)
    else if (run.cleared === 0 && run.groups.length && run.posts.length) info.push(de.volleyHint)
    if (run.priorityUntil > run.tick) info.push(de.priority + ' · ' + clock((run.priorityUntil-run.tick)/ticksPerSecond))
    news.textContent = info.join(' · ')
    news.hidden = !info.length
    overlay.dataset.mode = mode
    lastSecond = elapsed
    hudChanged = false
  }

  function update(view: View, size: Size, site: Site | null, dirty: boolean) {
    selected = site
    const run = session.run
    if (lastTick !== run.tick || dirty) {
      if (hudChanged || lastSecond !== Math.floor(run.tick / ticksPerSecond)
        || (lastTick < run.priorityUntil && run.tick >= run.priorityUntil)
        || run.groups.length !== get('#groups').childElementCount) refresh()
      gate(view, size, run, session.mode !== 'playing')
      markers(view, size, session.preview, session.mode === 'ready')
      weapons.update(session.preview, view, size)
    }
    lastTick = run.tick
  }

  function command(action: string) {
    const { run } = session
    hudChanged = true
    if (action === 'support') weapons.open()
    else if (action === 'volley') return weapons.volley()
    else if (action === 'blackout') {
      if (session.order({ kind: 'blackout' })) announce(de.blackout + ' · ' + (session.mode === 'paused' ? de.pending : de.active))
    }
    else if (action === 'skip') {
      skipFlight = true
      get('[data-play="skip"]').hidden = true
      get('[data-reply="schedule"]').focus()
    } else if (action === 'carriage') {
      const now = run.tick / ticksPerSecond
      if (run.status === 'holding' && run.carriage === 'open' && now >= mission.story.choiceSeconds && now < mission.story.defaultSeconds) {
        show(text.last, carriageSheet(), 'carriage')
      }
    } else if (action === 'toggle') {
      if (run.status !== 'holding') return openReport()
      session.toggle()
    } else if (action === 'speed') {
      session.speed = speeds[(speeds.indexOf(session.speed) + 1) % speeds.length]
    } else if (action === 'early') {
      if (nextWave(run) !== null) show(de.early, earlySheet(session.preview), 'early')
    } else if (action === 'jump') {
      const before = session.preview.delivery
      if (session.early()) {
        persist()
        const result = run.delivery === before ? '' : run.delivery === 'arrived'
          ? ' · ' + de.delivery + ' +' + money(rules.deliveryReward) : ' · ' + de.deliveryState[run.delivery]
        announce(de.early + ' · +' + money(balance(run).earlyReward) + result)
        dialog.close()
      }
    } else if (action === 'undo') {
      session.undo()
      notice = ''
    } else if (action === 'retry') {
      if (session.retry()) {
        if (!overlay.dataset.lobby) discoveries.restored()
        lastTick = -1
        briefing.close()
        dialog.close('retry')
        announce(de.checkpoint + ' · ' + de.wave + ' ' + session.run.cleared)
      }
    } else if (action === 'leave') {
      // Keep the plan underneath so cancelling restores its focus and scroll position.
      show(de.leaveMission, leaveSheet(), 'leave')
      get('#order [data-play="cancel"]').focus()
    } else if (action === 'restart') {
      briefing.close()
      show(de.restart, restartSheet(), 'restart')
    } else if (action === 'reset') {
      session.restart()
      lastTick = -1
      notice = ''
      journalKey = ''
      persist()
      dialog.close('reset')
    } else if (action === 'cancel') dialog.close()
    previous = null
    requestDraw()
  }

  function submit(kind: Exclude<Order['kind'], 'raid' | 'volley'>) {
    const order: Order = kind === 'delivery' || kind === 'priority' || kind === 'blackout' ? { kind } : { kind, id: target }
    const before = session.preview.rm
    if (!session.order(order)) return
    // In the bunker no yard frame will run sync. Leave replay candidates untouched until entry.
    if (overlay.dataset.lobby) discoveries.flush(true)
    const delta = session.preview.rm - before
    if (delta && !overlay.dataset.lobby) {
      const node = document.createElement('span')
      node.className = 'debit'
      node.textContent = money(delta)
      overlay.querySelector('.debit')?.remove()
      overlay.append(node)
      window.setTimeout(() => node.remove(), 1300)
    }
    const label = 'id' in order ? siteName(target) : ''
    announce(kind === 'priority' ? '' : [label, kind === 'delivery' ? de.deliveryState.booked : de[kind]].filter(Boolean).join(' · '))
    dialog.close()
    requestDraw()
  }

  overlay.addEventListener('click', event => {
    const button = (event.target as Element).closest('button')
    if (!button || viewer.active()) return
    if (button.hasAttribute('data-archive')) {
      if (briefing.open) viewer.open(button, button.dataset.archive as ArchiveFile || undefined)
      return
    }
    const { play, order, issue, siteChoice, reserveSite, position, sheet: change, reply, cargo, confirm } = button.dataset
    const task = button.dataset.instruct
    if (task === 'briefing') briefing.showModal()
    else if (task === 'ap' && button.dataset.site) {
      openSheet('upgrade', button.dataset.site)
      // Short screens may show only the map and the final upgrade above the fold.
      detail.querySelector('[data-issue="ap"]')?.scrollIntoView({ block: 'nearest' })
    } else if (task === 'tower') openSheet(session.preview.posts.some(p => p.id === task) ? 'upgrade' : 'build', task)
    else if (task === 'store' || task === 'workshop' || task === 'grid3') openSheet('build', task)
    else if (task === 'request' || task === 'upgrade') get(`.orders [data-order="${task}"]`).click()
    else if (reply === 'schedule' || reply === 'hold') {
      if (!session.reply(reply)) return
      persist()
      announce(text[reply] + ' · ' + text.train + ' ' + clock(session.run.arrivalSeconds))
      radio.close()
      resetClock()
    } else if (cargo === 'passengers' || cargo === 'archive') {
      show(text.last, carriageSheet(cargo), 'carriage')
      get('[data-confirm]').focus()
    } else if (confirm === 'passengers' || confirm === 'archive') {
      if (!session.assign(confirm)) return
      persist()
      announce(text.last + ' · ' + text[confirm])
      dialog.close()
      resetClock()
    } else if (play) command(play)
    else if (issue) submit(issue as Exclude<Order['kind'], 'raid' | 'volley'>)
    else if (order === 'request') requests()
    else if (order) {
      const id = selected?.id ?? sites[0].id
      const posts = session.preview.posts
      const current = posts.find(p => p.id === id)
      const first = posts.find(p => !p.upgrade && !p.lost)
      const repair = posts.find(p => p.lost) ?? posts.find(p => p.damaged)
      const upgradeId = current && (!current.upgrade || current.damaged || current.lost) ? id :
        first?.id ?? repair?.id ?? current?.id ?? posts.find(p => !p.mastered)?.id ?? posts[0]?.id ?? id
      openSheet(order as Sheet, order === 'upgrade' ? upgradeId : id)
    } else if (position) {
      openSheet(session.preview.posts.some(p => p.id === position) ? 'upgrade' : 'build', position)
    } else if (reserveSite) {
      const scroll = dialog.scrollTop
      openSheet('request', reserveSite)
      dialog.scrollTop = scroll
      get(`[data-reserve-site="${reserveSite}"]`).focus({ preventScroll: true })
    } else if (siteChoice || change) {
      openSheet((change as Sheet | undefined) ?? sheet, siteChoice ?? target)
      get(`[data-site-choice="${target}"]`).focus({ preventScroll: true })
    }
  })

  function resetClock() {
    previous = null
    requestDraw()
  }
  for (const modal of overlay.querySelectorAll('dialog')) {
    // Setup and tactical pause can be completely idle with reduced motion.
    modal.addEventListener('beforetoggle', event => {
      if (event.newState === 'open') {
        discoveries.flush(true)
        requestDraw()
      }
    })
    modal.addEventListener('close', resetClock)
  }
  get('#settings').addEventListener('toggle', resetClock)
  document.addEventListener('visibilitychange', resetClock)
  return {
    session, sync, update, refresh, requests, display, toggleMap, watching: () => watching,
    clickSquad: weapons.clickSquad, aiming: weapons.aiming, running, dialogOpen, command, resetClock,
    openReport, skipped: () => skipFlight,
  }
}
