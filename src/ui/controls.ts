/** @file Connects pointer and keyboard input to the yard camera, selection and overlay. */

import { mission } from '../content/mission'
import { ticksPerSecond } from '../simulation/run'
import { yardSound } from '../presentation/yardSound'
import { departureView, platformClear, platformView } from '../presentation/departureShot'
import { playback } from './playback'
import { sites, type Site } from '../content/yard'
import { adjacentSite } from '../simulation/selection'
import type { makeYard } from '../presentation/scene'
import { clamp, combatView, home, limit, pan, project, reveal, zoomAt, type Point, type View } from '../presentation/view'
import { play, type openSession } from './play'
import { openCollection } from './collection'
import { discovery } from './discovery'
import { archive } from './archive'
import { opening } from './opening'
import { deployment, preferredDifficulty, rememberDifficulty } from './deployment'
import { bunker } from './bunker'
import { showDossier } from './dossier'
import { panel, type Action } from './panel'
import { mapHeight, mapWidth } from './map'
import { crossing, duration, engineSources, formation, supportFlight, type Pass } from '../presentation/flight'
import { finalDefeat, waveRate, waveShot } from '../presentation/waveShot'
import { battleSound } from '../presentation/battleSound'
import { trainSound } from '../presentation/trainSound'
import { engineSound } from '../presentation/engineSound'
import { presets, type Quality } from '../presentation/quality'

// The temporary support overview also fits squads beyond a player's close view.
const supportView = { ...home, z: -13, zoom: .8 }

type Yard = Awaited<ReturnType<typeof makeYard>>

/**
 * Mount the controls over the yard canvas and schedule the first frame.
 * Call once per page. The input, resize and graphics recovery listeners stay
 * attached for the lifetime of the page.
 */
export function controls(canvas: HTMLCanvasElement, overlay: HTMLElement, yard: Yard,
  state: ReturnType<typeof openSession>) {
  const ui = panel(overlay)
  let needsDeployment = state.session.mode === 'ready'
  if (needsDeployment) state.session.configure(preferredDifficulty(), state.session.run.seed)
  const collection = openCollection(() => localStorage)
  const discoveries = discovery(overlay, state.session, collection)
  const viewer = archive(collection, state.session, suspendArchive, {
    canvas, createScene: yard.createArchiveScene, requestDraw,
    preferences: () => ({ audible, music, subtitles, reducedMotion }),
    restore: () => yard.resize({ width: canvas.clientWidth, height: canvas.clientHeight }),
  })
  const game = play(overlay, requestDraw, state, discoveries, viewer)
  const media = playback(overlay, requestDraw, game.openReport)
  ui.briefing.querySelector('[data-entry="dossier"]')!.addEventListener('click', () =>
    showDossier(undefined, game.session.run.arrivalSeconds, viewer.open))
  const size = { width: canvas.clientWidth, height: canvas.clientHeight }
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let selected: Site | null = sites[0]
  let picked = false
  let hovered: Site | null = null
  let view: View = { ...home }
  let transition: { from: View; to: View; start: number } | null = null
  let frame = 0
  let dirty = false
  // Apply the media preference to lighting, weather and turns as one change.
  let reducedMotion = motion.matches
  let paused = reducedMotion
  let seconds = 0
  const start = reducedMotion ? -crossing : 2.8
  let pass: Pass = { origin: view, start }
  const sound = engineSound()
  const battle = battleSound()
  let bed: ReturnType<typeof yardSound> | undefined
  let train: ReturnType<typeof trainSound> | undefined
  let subtitles = true
  let audible = false
  let reactions = true
  let focusWave = true
  let cinema = true
  let music = true
  let platformStart: number | null = null
  let platformDismissed = false
  let shot: { point: Point; ms: number; speed: number; obscured: boolean } | null = null
  ui.motion(reducedMotion, focusWave, cinema)
  ui.sound(false)
  ui.toggle('captions', subtitles)
  let dusk = true
  let phase = reducedMotion ? 1 : .15
  // The opening fades slowly. An explicit time change needs prompt visual feedback.
  let fadeDurationMs = 7000
  let previousTime: number | null = null
  let lastRun = game.session.run
  let previousMissionTime = -1
  let prior: { view: View; site: Site | null } | null = null
  let skipped = false
  function updateSky() {
    ui.atmosphere(dusk, paused, phase !== Number(dusk))
  }
  updateSky()

  const room = bunker(overlay, ui, game, enterYard, title, () => prepare('requests'), viewer.open, collection, {
    read: () => ({ audible, subtitles, reducedMotion, device: sound.context() }),
    toggle: action,
  })
  let archiveStart = 0

  function silenceYard() {
    discoveries.flush(true)
    sound.silence()
    battle.silence()
    bed?.silence()
    media.stop()
    train?.silence()
  }

  // The dialog leaves its caller mounted. Neither wall clock may include time at the desk.
  function suspendArchive(active: boolean) {
    previousTime = null
    game.resetClock()
    if (active) {
      archiveStart = performance.now()
      if (drag) {
        canvas.releasePointerCapture(drag.id)
        drag = null
      }
      silenceYard()
    } else {
      if (transition) transition.start += performance.now() - archiveStart
      if (size.width !== canvas.clientWidth || size.height !== canvas.clientHeight) resize()
      else requestDraw()
    }
  }

  function suspend(screen: 'title' | 'bunker' | 'deployment') {
    overlay.dataset.lobby = screen
    canvas.inert = true
    previousTime = null
    game.resetClock()
    shot = null
    silenceYard()
  }

  // The bunker telephone can spend the starting budget before the player visits the yard.
  async function prepare(destination: 'yard' | 'requests') {
    if (needsDeployment) {
      const inRoom = overlay.dataset.lobby === 'bunker'
      if (!inRoom) suspend('deployment')
      const { session } = game
      const level = await deployment(session.run.difficulty, destination)
      if (!level || !session.configure(level, session.run.seed)) {
        if (!inRoom) void title()
        return
      }
      rememberDifficulty(level)
      needsDeployment = false
      game.refresh()
    }
    if (destination === 'requests') return game.requests()
    room.hide()
    delete overlay.dataset.lobby
    discoveries.enter()
    canvas.inert = false
    canvas.focus({ preventScroll: true })
    previousTime = null
    game.resetClock()
  }

  function enterYard() {
    void prepare('yard')
  }

  function headquarters() {
    ui.order.close()
    ui.briefing.close()
    suspend('bunker')
    room.show()
  }

  async function title() {
    room.hide()
    suspend('title')
    const { run, mode } = game.session
    const started = mode !== 'ready' || run.posts.length || run.delivery !== 'open' || run.reserve || run.training
    const entry = await opening(canvas, yard, {
      elapsed: started ? Math.floor(run.tick / ticksPerSecond) : undefined,
      arrival: run.arrivalSeconds, settings: ui.settings, order: ui.order,
      audible: () => audible, subtitles: () => subtitles,
      toggle: action, restart: () => game.command('restart'),
    })
    // A full screening already showed the pair. Keep replay available with G.
    if (entry.watched && mode === 'ready') {
      pass = { origin: view, start: seconds - duration }
      phase = Number(dusk)
      updateSky()
    }
    if (entry.destination === 'bunker') headquarters()
    else enterYard()
  }

  ui.order.addEventListener('close', () => {
    if (ui.order.returnValue === 'reset') {
      needsDeployment = true
      // The title resolves its own opening promise after the restart dialog closes.
      if (overlay.dataset.lobby !== 'title') enterYard()
    } else if (overlay.dataset.lobby === 'bunker' && ui.order.returnValue === 'retry') enterYard()
  })
  ui.briefing.querySelector('[data-enter-yard]')!.addEventListener('click', () => {
    ui.briefing.close()
    enterYard()
  })

  // Camera input gets the next available frame. Weather alone runs at most
  // about 30 times per second and leaves the DOM and picking state alone.
  function draw(time: number) {
    frame = 0
    if (viewer.active()) {
      const ms = previousTime === null ? 0 : clamp(time - previousTime, 0, 100)
      previousTime = time
      if (viewer.draw(ms, reducedMotion)) frame = requestAnimationFrame(draw)
      else previousTime = null
      return
    }
    if (overlay.dataset.lobby) {
      if (overlay.dataset.lobby === 'bunker') {
        room.refresh()
        if (ui.briefing.open) game.refresh()
      }
      return
    }
    const frameMs = previousTime === null ? 0 : Math.max(0, time - previousTime)
    const elapsed = Math.min(100, frameMs)
    if (!dirty && !transition && !game.running() && elapsed < 32) {
      frame = requestAnimationFrame(draw)
      return
    }
    previousTime = time
    if (!paused) seconds += elapsed / 1000
    const fading = phase !== Number(dusk)
    phase = reducedMotion ? Number(dusk) : clamp(phase + (dusk ? 1 : -1) * elapsed / fadeDurationMs, 0, 1)
    if (transition) {
      const { from, to, start } = transition
      const t = Math.min(1, (performance.now() - start) / 300)
      const ease = t * t * (3 - 2 * t)
      view = { ...to, x: from.x + (to.x - from.x) * ease, z: from.z + (to.z - from.z) * ease,
        turn: from.turn + (to.turn - from.turn) * ease }
      if (t === 1) transition = null
      dirty = true
    }
    const previousCleared = game.session.run.cleared
    // Use real display time for the lens and sound, even on a slow GPU.
    // Scale only active mission time. Never overwrite the player's speed or saved orders.
    if (shot) {
      dirty = true
      if (shot.speed !== game.session.speed || !game.running() || !focusWave || reducedMotion || drag) shot = null
      else shot.ms += frameMs
    }
    game.sync(shot ? waveRate(shot.ms, shot.speed) : 1)
    const { run, mode } = game.session
    const now = run.tick / ticksPerSecond
    const { duskSeconds } = mission.story
    const changed = lastRun !== run
    if (changed) {
      prior = null
      skipped = false
      previousMissionTime = -1
      platformStart = null
      platformDismissed = false
      lastRun = run
    }
    if (mode === 'ready') {
      if (changed) {
        picked = false
        selected = sites[0]
        move({ ...home })
      }
      previousMissionTime = -1
    } else {
      if (previousMissionTime < 0 && !picked) selected = null
      if (previousMissionTime < 0 && !transition && view.x === home.x && view.z === home.z
        && view.zoom === home.zoom && view.turn === home.turn) move({ ...combatView })
      if (previousMissionTime < 0 || (previousMissionTime < duskSeconds && now >= duskSeconds)) {
        dusk = now >= duskSeconds
        fadeDurationMs = 1800
        if (reducedMotion || changed) phase = Number(dusk)
        updateSky()
      }
      if (run.status !== 'holding' && previousMissionTime < now) {
        move({ ...home })
        selected = null
      }
      previousMissionTime = now
    }
    // The flight has a real-time clock. Its message is an exact mission tick,
    // independent of speed, weather, camera position and the visible aircraft.
    if (run.radio === 'pending' && !prior) {
      prior = { view: settle(), site: selected }
      selected = sites[0]
      move({ ...home })
      skipped = false
      pass = { origin: view, start: paused ? seconds - crossing : seconds - 2.8 }
    } else if (prior && run.radio !== 'pending') {
      const restore = prior
      prior = null
      selected = restore.site
      move(restore.view)
    }
    if (run.radio === 'pending' && game.skipped() && !skipped) {
      skipped = true
      pass = { origin: view, start: seconds - duration }
      sound.silence()
    }
    // A weather freeze holds the ambient formation. Ordered support and its
    // falling silhouettes share the mission clock, including tactical pause.
    const attack = run.radio !== 'pending' && (!paused || !reducedMotion) && run.status === 'holding'
    const impact = attack && !run.raid ? run.events.find(event => event.cause === 'support') : undefined
    const support = attack && run.raid ? supportFlight(run.raid, (run.tick - run.raid.impactTick) / ticksPerSecond)
      : impact ? supportFlight(impact.to, (run.tick - impact.tick) / ticksPerSecond) : []
    const departure = media.update(run, elapsed, reducedMotion || !cinema, subtitles)
    const exiting = media.exiting()
    const leaving = exiting && run.status === 'departed'
    const planes = leaving ? formation({ origin: home, start: 0 }, media.exitSeconds()) :
      run.status !== 'holding' ? [] : support.length ? support : formation(pass, seconds)
    const age = seconds - pass.start
    const finish = finalDefeat(run, previousCleared)
    const live = game.running()
    if (!live || !focusWave || reducedMotion || changed || transition || drag || game.aiming() || run.groups.length) {
      shot = null
    } else if (finish) {
      const pixel = project(view, size, finish, .65)
      shot = { point: finish, ms: 0, speed: game.session.speed, obscured: !!yard.pick(pixel.x, pixel.y) }
      highlight(null)
    }
    let camera = game.aiming() ? supportView : view
    if (exiting) {
      camera = leaving ? departureView(view, media.exitSeconds(), run.carriage) :
        { ...view, zoom: 1 + .21 * Math.sin(Math.min(1, media.exitSeconds() / 4.2) * Math.PI / 2) }
      dirty = true
    }
    if (shot) {
      camera = waveShot(view, shot.point, shot.ms, shot.obscured)
      if (shot.ms > 0 && camera === view) shot = null
      dirty = true
    }
    // Give the last defeat its own shot. A manual pan, zoom or turn takes the camera back.
    const ready = platformClear(run) && cinema && !reducedMotion && !platformDismissed
    if (ready && !shot && !transition && !drag && !game.aiming()) {
      const time = game.session.presentationTick / ticksPerSecond
      platformStart ??= time
      camera = platformView(view, time - platformStart, mission.departureSeconds - time)
      dirty = true
    } else platformStart = null
    if (dirty) overlay.toggleAttribute('data-platform', platformStart !== null)
    // The wave ending is known only after sync has published this frame's discoveries.
    if (shot) discoveries.flush(true)
    if (dirty) overlay.toggleAttribute('data-finale', !!shot || platformStart !== null)
    game.update(camera, size, selected, dirty)
    // Sample falls, smoke and impacts between the fixed 20 Hz simulation steps.
    const picture = shot ? { ...run, tick: game.session.presentationTick } : run
    yard.render(camera, size, seconds, phase * phase * (3 - 2 * phase), planes, picture, departure, reducedMotion)
    ui.radio(planes.length > 0, mode === 'ready' && age >= 2.25 && age < 9, subtitles)
    if (audible && (!paused || departure)) sound.update(engineSources(planes, camera))
    const device = sound.context()
    if (audible && leaving && device?.state === 'running') {
      train ??= trainSound(device, 'departure')
      train.update(media.exitSeconds())
    } else train?.silence()
    if (audible && device?.state === 'running' && (live || leaving || game.dialogOpen())) {
      bed ??= yardSound(device)
      if (live || leaving) bed.update(run, camera, music, media.speaking(), leaving ? media.exitSeconds() : undefined)
      else bed.dialog(run, camera, media.speaking())
    } else bed?.silence()
    if (audible && live) battle.update(run, camera, reactions, finish, media.speaking())
    else battle.silence()
    if (fading && phase === Number(dusk)) updateSky()
    if (dirty && !overlay.hidden) ui.render(camera, size, selected, hovered)
    dirty = false
    if (transition || !paused || phase !== Number(dusk) || live || exiting) {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    else previousTime = null
  }
  function requestDraw() {
    dirty = true
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw)
  }
  motion.addEventListener('change', event => {
    reducedMotion = event.matches
    viewer.settings()
    room.settings()
    paused = reducedMotion
    ui.motion(reducedMotion, focusWave, cinema)
    if (reducedMotion) {
      settle()
      sound.silence()
    }
    updateSky()
    requestDraw()
  })
  document.addEventListener('visibilitychange', () => {
    previousTime = null
    viewer.settings()
    room.settings()
    if (document.hidden) {
      discoveries.flush(true)
      shot = null
      sound.silence()
      battle.silence()
      bed?.silence()
      train?.silence()
      cancelAnimationFrame(frame)
      frame = 0
    } else requestDraw()
  })
  ui.quality.addEventListener('change', () => {
    const key = ui.quality.value
    if (!Object.hasOwn(presets, key)) return
    yard.setQuality(key as Quality, size)
    ui.settings.hidePopover()
    if (!overlay.dataset.lobby) canvas.focus()
    requestDraw()
  })
  function move(next: View) {
    if (platformStart !== null) platformDismissed = true
    shot = null
    transition = null
    view = next
    highlight(null)
    requestDraw()
  }
  function settle() {
    if (transition) move(transition.to)
    return view
  }
  function showSite(site: Site | null, center = false) {
    picked = true
    selected = site
    settle()
    if (site && center) move({ ...view, x: site.x, z: clamp(site.z, -limit, limit) })
    else move(site ? reveal(view, size, site) : view)
  }
  function turn(direction: number) {
    if (platformStart !== null) platformDismissed = true
    const target = transition?.to ?? view
    let to = { ...target, turn: target.turn + direction }
    if (selected && !overlay.hidden) to = reveal(to, size, selected)
    highlight(null)
    if (reducedMotion) move(to)
    else {
      transition = { from: view, to, start: performance.now() }
      requestDraw()
    }
  }
  function zoom(factor: number) {
    const next = zoomAt(settle(), size, factor)
    move(selected && !overlay.hidden ? reveal(next, size, selected) : next)
  }
  function highlight(site: Site | null) {
    if (site === hovered) return
    hovered = site
    canvas.toggleAttribute('data-hover', !!site)
    requestDraw()
  }
  function replay() {
    pass = { origin: view, start: seconds }
    paused = false
    previousTime = null
    updateSky()
    requestDraw()
  }
  async function toggleSound(replayIfNeeded = true) {
    audible = !audible
    ui.sound(audible)
    viewer.settings()
    room.settings()
    media.mute(!audible, !viewer.active() && !overlay.dataset.lobby)
    if (!audible) {
      battle.silence()
      bed?.silence()
      train?.silence()
      return sound.silence()
    }
    const ready = await sound.enable()
    if (ready && audible) await battle.enable(sound.context())
    if (!audible) return
    if (!ready) {
      audible = false
      viewer.settings()
      ui.sound(false, true)
      media.mute(true)
      room.settings(true)
      return
    }
    room.settings()
    if (replayIfNeeded && !game.dialogOpen() && !paused && seconds - pass.start > crossing + 1) replay()
    else requestDraw()
  }
  function action(key: Action) {
    if (ui.settings.matches(':popover-open') && ['help','photo','flight'].includes(key)) ui.settings.hidePopover()
    switch (key) {
      case 'bunker':
        if (ui.briefing.open && game.session.mode !== 'ready' && game.session.run.status === 'holding') {
          game.command('leave')
          break
        }
        if (ui.settings.matches(':popover-open')) ui.settings.hidePopover()
        headquarters()
        break
      case 'confirmLeave':
        if (game.session.mode === 'playing') game.command('toggle')
        headquarters()
        break
      case 'routes': ui.toggleRoutes(); break
      case 'music':
        music = !music
        viewer.settings()
        ui.toggle('music', music)
        break
      case 'cinema':
        cinema = !cinema
        ui.motion(reducedMotion, focusWave, cinema)
        break
      case 'reactions':
        reactions = !reactions
        ui.toggle('reactions', reactions)
        break
      case 'focusWave':
        focusWave = !focusWave
        ui.motion(reducedMotion, focusWave, cinema)
        break
      case 'previous': showSite(adjacentSite(selected, -1)); break
      case 'next': showSite(adjacentSite(selected, 1)); break
      case 'focus': showSite(selected, true); break
      case 'rotateLeft': turn(-1); break
      case 'rotateRight': turn(1); break
      case 'zoomIn': zoom(1.16); break
      case 'zoomOut': zoom(1 / 1.16); break
      case 'zoomReset': zoom(1 / view.zoom); break
      case 'reset': move(game.session.mode === 'ready' ? { ...home } : { ...combatView }); break
      case 'flight': replay(); break
      case 'audio': void toggleSound(!overlay.dataset.lobby && game.session.mode === 'ready'); break
      case 'captions':
        subtitles = !subtitles
        viewer.settings()
        room.settings()
        ui.toggle('captions', subtitles)
        requestDraw()
        break
      case 'time':
      case 'freeze':
        if (key === 'time') {
          fadeDurationMs = 1200
          dusk = !dusk
        } else {
          paused = !paused
          if (paused) sound.silence()
        }
        updateSky()
        requestDraw()
        break
      case 'briefing': ui.briefing.showModal(); break
      case 'help': ui.dialog.showModal(); break
      case 'close': ui.dialog.close(); break
      case 'photo':
        game.display(overlay.hidden ? 'play' : 'photo')
        canvas.focus()
        highlight(null)
        requestDraw()
        break
    }
  }

  overlay.addEventListener('click', event => {
    if (viewer.active()) return
    const target = (event.target as Element).closest<HTMLButtonElement>('[data-action]')
    if (target) {
      action(target.dataset.action as Action)
      if (event.detail && !ui.settings.matches(':popover-open') && !ui.dialog.open && !ui.briefing.open) canvas.focus()
    }
  })
  ui.map.addEventListener('pointerdown', event => {
    if (viewer.active()) return
    const rect = ui.map.querySelector('svg')!.getBoundingClientRect()
    const x = ((event.clientX - rect.x) / rect.width - .5) * mapWidth
    const z = (.5 - (event.clientY - rect.y) / rect.height) * mapHeight
    move({ ...settle(), x: clamp(x, -limit, limit), z: clamp(z, -limit, limit) })
    canvas.focus()
  })
  for (const dialog of [ui.dialog, ui.order, ui.briefing]) dialog.addEventListener('click', e => {
    if (e.target !== dialog) return
    const { left, right, top, bottom } = dialog.getBoundingClientRect()
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close()
  })

  let drag: { id: number; x: number; y: number; start: View; moved: boolean } | null = null
  canvas.addEventListener('pointerdown', e => {
    if (viewer.active() || drag || (e.button !== 0 && e.button !== 1)) return
    canvas.focus()
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, start: settle(), moved: false }
  })
  canvas.addEventListener('pointermove', e => {
    if (viewer.active()) return
    if (!drag) {
      if (!transition && !shot && !overlay.hidden) highlight(yard.pick(e.clientX, e.clientY))
      return
    }
    if (drag.id !== e.pointerId) return
    const dx = drag.x - e.clientX, dy = drag.y - e.clientY
    if (!drag.moved && Math.hypot(dx, dy) < 4) return
    drag.moved = true
    canvas.classList.add('dragging')
    move(pan(drag.start, size, dx, dy))
  })
  canvas.addEventListener('pointerup', e => {
    if (viewer.active() || e.pointerId !== drag?.id) return
    if (!drag.moved && e.button === 0) {
      if (overlay.hidden) action('photo')
      else if (!game.clickSquad(e.clientX, e.clientY)) showSite(yard.pick(e.clientX, e.clientY))
    }
    drag = null
  })
  canvas.addEventListener('lostpointercapture', () => {
    drag = null
    canvas.classList.remove('dragging')
  })
  canvas.addEventListener('pointerleave', () => { if (!viewer.active()) highlight(null) })
  canvas.addEventListener('wheel', event => {
    if (viewer.active()) return
    event.preventDefault()
    const d = event.deltaY * (event.deltaMode ? 30 : 1)
    const next = zoomAt(settle(), size, Math.exp(-clamp(d, -200, 200) * .0014),
      event.clientX - size.width / 2, event.clientY - size.height / 2)
    // Let the player zoom anywhere. When zooming in on the selected building,
    // keep the roof clear of the resource strip just as the zoom buttons do.
    const focus = d < 0 && selected && !overlay.hidden ? yard.pick(event.clientX, event.clientY) : null
    move(focus && focus === selected ? reveal(next, size, focus) : next)
  }, { passive: false })

  const bindings: Record<string, Action> = {
    q: 'rotateLeft', e: 'rotateRight', '+': 'zoomIn', '=': 'zoomIn', '-': 'zoomOut',
    r: 'reset', home: 'reset', ' ': 'focus', p: 'photo', b: 'briefing', escape: 'briefing', h: 'help', '?': 'help',
    t: 'time', f: 'freeze', g: 'flight', u: 'captions',
  }
  const steps: Record<string, [number, number]> = {
    arrowup: [0,-1], w: [0,-1], arrowdown: [0,1], s: [0,1],
    arrowleft: [-1,0], a: [-1,0], arrowright: [1,0], d: [1,0],
  }
  window.addEventListener('keydown', e => {
    // Holding Enter or Escape must not activate a newly focused file or its caller.
    if (e.repeat && ['Enter', ' ', 'Escape'].includes(e.key) &&
      (viewer.active() || ui.briefing.open || overlay.dataset.lobby)) {
      e.preventDefault()
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey || drag) return
    const key = e.key.toLowerCase()
    if (viewer.active() || e.target instanceof Element && e.target.closest('#deployment')) {
      if (!(e.target instanceof HTMLSelectElement) && (key === 'u' || key === 'm' && e.shiftKey)) {
        e.preventDefault()
        if (!e.repeat) action(key === 'u' ? 'captions' : 'audio')
      }
      return
    }
    if (overlay.dataset.lobby) {
      if (ui.settings.matches(':popover-open')) {
        if (key === ',') {
          e.preventDefault()
          ui.settings.hidePopover()
        } else if (!(e.target instanceof HTMLSelectElement) && (key === 'u' || key === 'm' && e.shiftKey)) {
          e.preventDefault()
          if (!e.repeat) action(key === 'u' ? 'captions' : 'audio')
        }
      } else if (overlay.dataset.lobby === 'bunker') room.keydown(e)
      return
    }
    // Keep the master switch available over the yard without changing the map behind a dialog.
    if (key === 'm' && e.shiftKey) {
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return
      e.preventDefault()
      if (!e.repeat) action('audio')
      return
    }
    if (game.aiming()) return
    if (game.session.run.radio === 'pending' || ui.order.open) {
      // A held key must not also activate the newly focused confirmation.
      if (e.repeat && key === 'enter') {
        e.preventDefault()
        return
      }
      if (key === 'u' || key === 'g' && game.session.run.radio === 'pending') {
        e.preventDefault()
        if (e.repeat) return
        if (key === 'g') game.command('skip')
        else action('captions')
      }
      return
    }
    if (ui.briefing.open) return
    if (ui.settings.matches(':popover-open')) {
      if (key === ',') {
        e.preventDefault()
        if (!e.repeat) ui.settings.hidePopover()
      } else if (['u', 't', 'f', 'g', 'p', 'h', '?'].includes(key) && !(e.target instanceof HTMLSelectElement)) {
        e.preventDefault()
        if (!e.repeat) action(bindings[key])
      }
      return
    }
    if (media.exiting()) {
      if (key === 'escape' || key === 'v') {
        e.preventDefault()
        media.showReport()
      } else if (key === 'u') action('captions')
      return
    }
    if (ui.dialog.open) {
      if (key === 'h' || key === '?') ui.dialog.close()
      return
    }
    if (key === 'f2' && !overlay.hidden) {
      e.preventDefault()
      if (!e.repeat) headquarters()
      return
    }
    if (key === 'm' && !overlay.hidden) {
      e.preventDefault()
      if (!e.repeat) game.toggleMap()
      return
    }
    if (key === 'tab' && !e.shiftKey && (game.watching() || game.running())) {
      e.preventDefault()
      if (e.repeat) return
      game.display(game.watching() ? 'play' : 'watch')
      canvas.focus()
      highlight(null)
      return
    }
    if (game.watching() && ['v', 'b', 'escape', 'h', '?', ','].includes(key)) game.display('play')
    if (key === ',' && !overlay.hidden && game.session.run.status === 'holding') {
      e.preventDefault()
      ui.settings.showPopover()
      return
    }
    if (key === ' ' && e.target instanceof HTMLButtonElement) return
    if (!overlay.hidden && ['z','x','l','c','j','k','i','o'].includes(key)) {
      if (!e.repeat) {
        if (key === 'o') game.command('blackout')
        else if (key === 'k' || key === 'i') game.command(key === 'k' ? 'support' : 'volley')
        else if (key === 'c' || key === 'j') game.command(key === 'c' ? 'carriage' : 'speed')
        else {
          const order = key === 'z' ? 'build' : key === 'x' ? 'upgrade' : 'request'
          overlay.querySelector<HTMLButtonElement>(`.orders [data-order="${order}"]`)!.click()
        }
      }
    } else if ((key === 'v' || key === 'n') && !overlay.hidden) {
      if (!e.repeat) game.command(key === 'v' ? 'toggle' : 'early')
    } else if (key === 'escape' && overlay.hidden) {
      action('photo')
    } else if (key === '0' && !overlay.hidden) {
      showSite(null)
      canvas.focus()
    } else if (Object.hasOwn(steps, key)) {
      const [x,z] = steps[key]
      move(pan(settle(), size, x * 44, z * 44))
    } else if (/^[1-4]$/.test(key) && !overlay.hidden) {
      showSite(sites[Number(key) - 1])
    } else if (Object.hasOwn(bindings, key)) {
      if (e.repeat && !['+','=','-'].includes(key)) return
      if (overlay.hidden && ['b', 'h', '?', ' '].includes(key)) return
      action(bindings[key])
    } else return
    e.preventDefault()
  })

  function resize() {
    if (viewer.active()) return viewer.resize()
    size.width = canvas.clientWidth
    size.height = canvas.clientHeight
    yard.resize(size)
    if (selected) move(reveal(settle(), size, selected))
    else requestDraw()
  }
  window.addEventListener('resize', resize)
  yard.onRestore(resize)
  resize()
  void title()
}
