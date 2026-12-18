/** @file Drives the fixed mission clock, tactical orders, story decisions and replayable checkpoints. */

import { positions } from '../content/field'
import { mission } from '../content/mission'
import { experience } from './crew'
import { encounterBuffer, type Encounter } from './encounters'
import { stationVersions } from './rules'
import {
  assign, createRun, earlyStart, issue, nextWave, reply, startingFunds, tick, ticksPerSecond,
  type Carriage, type Difficulty, type Order, type Reply, type Run,
} from './run'

type Speed = 0.5 | 1 | 2 | 3
export type Command = {
  tick: number
  order: Order | { kind: 'early' } | { kind: 'reply'; choice: Reply } | { kind: 'assign'; cargo: Carriage }
}
type Checkpoint = {
  version: number; seed: number; difficulty: Difficulty; training: boolean; instructor: string | null
  wave: number; tick: number; speed: Speed; commands: Command[]
  legacyThrough?: number
  packedWaves?: number
}
const stepMs = 1000 / ticksPerSecond
// The same simulation also runs in Node without Vite.
const development = import.meta.env?.DEV

function validSetup(difficulty: Difficulty, seed: number) {
  return typeof difficulty === 'string' && Object.hasOwn(startingFunds, difficulty)
    && Number.isInteger(seed) && seed === (seed >>> 0)
}

/** Owns one playthrough. The caller supplies active elapsed time and persists saved when it changes. */
export class Session {
  /** Optional development observer. Only the live browser session attaches one, never its internal replays. */
  declare onPlaytest?: (event: 'play' | 'order' | 'progress' | 'wave' | 'retried' | 'restarted', commands: readonly Command[]) => void
  run: Run
  mode: 'ready' | 'playing' | 'paused' = 'ready'
  speed: Speed = 1
  saved: string | null
  readonly queue: Order[] = []
  private planned: Run | null = null
  private commands: Command[] = []
  private carryMs = 0
  private legacyThrough?: number
  private encounters = encounterBuffer()
  private restored: Encounter[] = []

  /** Restore a valid checkpoint into tactical pause. Missing or invalid data leaves a fresh setup. */
  constructor(saved?: string | null, difficulty: Difficulty = 'soldier', seed = 1942) {
    this.run = validSetup(difficulty, seed) ? createRun(seed, false, null, difficulty) : createRun()
    this.saved = saved || null
    if (this.saved && !this.retry()) this.saved = null
  }

  /** Change rules and route seed only in an empty setup. Reject existing purchases without silently erasing them. */
  configure(difficulty: Difficulty, seed: number): boolean {
    if (this.mode !== 'ready' || this.commands.length || !validSetup(difficulty, seed)) return false
    this.run = createRun(seed, this.run.training, this.run.instructor, difficulty)
    return true
  }

  /** Read the projected balances and placements after all queued orders, without committing them. */
  get preview(): Run {
    return this.planned ?? this.run
  }

  /** Consume new live encounters in mission order, excluding checkpoint replay. */
  drainEncounters(): Encounter[] {
    return this.encounters.drain()
  }

  /** Consume the last validated checkpoint's encounters once for silent recovery on entry. */
  takeRestored(): Encounter[] {
    return this.restored.splice(0)
  }

  /** Set the optional campaign bonus in setup only. Checkpoints replay the same initial experience. */
  setTraining(enabled: boolean, instructor: string | null = null): boolean {
    if (this.mode !== 'ready' || (instructor !== null && !positions.some(p => p.id === instructor))) return false
    this.run.training = enabled
    this.run.instructor = enabled ? instructor : null
    for (const post of this.run.posts) {
      Object.assign(post, experience(this.run, post.id, post.upgrade === 'aa'))
    }
    return true
  }

  /** Pause, start or apply queued orders and resume. A pending radio pause needs an explicit reply. */
  toggle(): void {
    if (this.run.status !== 'holding' || this.run.radio === 'pending') return
    if (this.mode === 'playing') {
      this.mode = 'paused'
      if (development) this.onPlaytest?.('progress', this.commands)
      return
    }
    this.mode = 'playing'
    if (development) this.onPlaytest?.('play', this.commands)
    for (const order of this.queue) this.order(order)
    this.clearQueue()
  }

  /** Apply now or reserve resources while paused. Rejected orders leave both balances unchanged. */
  order(order: Order): boolean {
    if (this.mode === 'paused') {
      const planned = this.planned ?? structuredClone(this.run)
      if (!issue(planned, order)) return false
      this.planned = planned
      this.queue.push({ ...order })
    } else {
      if (!issue(this.run, order)) return false
      this.commands.push({ tick: this.run.tick, order: { ...order } })
      this.encounters.committed(order, this.run.tick)
      if (development && this.mode === 'playing') this.onPlaytest?.('order', this.commands)
    }
    return true
  }

  /** Cancel the latest queued order and recompute the remaining reservations in order. */
  undo(): void {
    if (!this.queue.pop()) return
    this.planned = this.queue.length ? structuredClone(this.run) : null
    if (this.planned) for (const order of this.queue) issue(this.planned, order)
  }

  /** Confirm a pending reply and resume at the previous speed. An unaffordable hold leaves the question open. */
  reply(choice: Reply): boolean {
    if (!reply(this.run, choice)) return false
    this.commands.push({ tick: this.run.tick, order: { kind: 'reply', choice } })
    this.mode = 'playing'
    this.checkpoint()
    if (development) this.onPlaytest?.('order', this.commands)
    return true
  }

  /** Commit the last carriage once during waves eight and nine. Preserve any unconfirmed tactical orders. */
  assign(cargo: Carriage): boolean {
    if (!assign(this.run, cargo)) return false
    if (this.planned) this.planned.carriage = cargo
    this.commands.push({ tick: this.run.tick, order: { kind: 'assign', cargo } })
    this.checkpoint()
    if (development) this.onPlaytest?.('order', this.commands)
    return true
  }

  /** Start the next wave now, applying queued orders first. Outside a gap nothing changes. */
  early(): boolean {
    if (nextWave(this.run) === null) return false
    if (this.mode !== 'playing') this.toggle()
    this.commands.push({ tick: this.run.tick, order: { kind: 'early' } })
    this.carryMs = 0
    const cargo = this.run.carriage
    earlyStart(this.run, this.encounters.record)
    if (cargo !== this.run.carriage) this.checkpoint()
    if (development) this.onPlaytest?.('order', this.commands)
    return true
  }

  /** Include the unspent fraction of the current tick for smooth slow-motion rendering only. */
  get presentationTick(): number {
    return this.run.tick + Math.max(0, this.carryMs / stepMs)
  }

  /** Advance by positive finite wall milliseconds. Discard excess time on entering the radio pause. */
  advance(ms: number): void {
    if (this.mode !== 'playing' || this.run.status !== 'holding' || !Number.isFinite(ms) || ms <= 0) return
    this.carryMs += ms * this.speed
    // Allow for floating point rounding when a tick spans several fractional frames.
    while (this.carryMs >= stepMs - 1e-8 && this.run.status === 'holding') {
      this.carryMs -= stepMs
      const { cleared, carriage } = this.run
      tick(this.run, this.encounters.record)
      if (development && this.onPlaytest) {
        if (cleared !== this.run.cleared) this.onPlaytest('wave', this.commands)
        else if (this.run.status !== 'holding' || this.run.radio === 'pending' || this.run.tick % (15 * ticksPerSecond) === 0)
          this.onPlaytest('progress', this.commands)
      }
      if (this.run.radio === 'pending') {
        this.mode = 'paused'
        this.carryMs = 0
        this.checkpoint()
        return
      }
      if (carriage !== this.run.carriage || (cleared !== this.run.cleared && this.run.cleared < mission.waves.length)) {
        this.checkpoint()
      }
    }
  }

  /** Restore the latest checkpoint in tactical pause, or return false without changing the run. */
  retry(): boolean {
    const restored = this.saved && replay(this.saved)
    if (!restored) return false
    if (development) this.onPlaytest?.('retried', this.commands)
    this.clearQueue()
    this.run = restored.run
    this.encounters = restored.encounters
    this.restored = this.encounters.drain()
    this.legacyThrough = restored.legacyThrough
    this.commands = restored.commands
    this.speed = restored.speed
    this.mode = 'paused'
    this.carryMs = 0
    return true
  }

  /** Reset to setup with the same difficulty and scenario seed, no saved progress and normal speed. */
  restart(): void {
    if (development) this.onPlaytest?.('restarted', this.commands)
    this.clearQueue()
    this.run = createRun(this.run.seed, false, null, this.run.difficulty)
    this.encounters = encounterBuffer()
    this.restored = []
    this.commands = []
    this.legacyThrough = undefined
    this.saved = null
    this.mode = 'ready'
    this.carryMs = 0
    this.speed = 1
  }

  private checkpoint() {
    const { seed, difficulty, training, instructor, cleared, tick, packedWaves } = this.run
    // A cutover must be a real checkpoint. An invented boundary never switches
    // to the current rules, so the exact replay comparison below rejects it.
    if (tick === this.run.replayingUntil) {
      this.legacyThrough = tick
      delete this.run.replayingUntil
    }
    this.saved = JSON.stringify({
      version: this.run.ruleVersion, seed, difficulty, training, instructor, wave: cleared, tick,
      speed: this.speed, commands: this.commands, legacyThrough: this.legacyThrough, packedWaves,
    } satisfies Checkpoint)
  }

  private clearQueue() {
    this.queue.length = 0
    this.planned = null
  }
}

// Only replay bounded inputs. All balances, groups and rewards come from the normal simulation.
function replay(saved: string): Session | null {
  // Allow 126 bonus volleys and 115 reserve moves alongside construction, wave and point orders.
  if (saved.length > 32768) return null
  let data: Checkpoint
  try { data = JSON.parse(saved) } catch { return null }
  if (!data) return null
  const version = data.version === 5 || data.version === 6 ? 7 : stationVersions.find(v => v === data.version)
  if (version === undefined || typeof data.training !== 'boolean' || !validSetup(data.difficulty, data.seed)
    || (data.instructor !== null && (!data.training || !positions.some(p => p.id === data.instructor)))
    || !Number.isInteger(data.tick) || data.tick <= 0 || data.tick >= mission.departureSeconds * ticksPerSecond
    || ![0.5, 1, 2, 3].includes(data.speed) || !Array.isArray(data.commands) || data.commands.length > 320) return null

  const session = new Session(null, data.difficulty, data.seed)
  // A checkpoint is a command log. Preserve its economy and combat through
  // departure, including any subsequent saves produced by this attempt.
  session.run.ruleVersion = version
  if (data.version >= 8 && (data.packedWaves !== undefined || data.legacyThrough !== undefined)) return null
  // Replay the old prefix exactly. From the first new step onward cover applies,
  // including when the player reloads a later save from this same playthrough.
  const boundary = data.version === 5 ? data.tick : data.legacyThrough
  if (boundary !== undefined) {
    if (!Number.isInteger(boundary) || boundary <= 0 || boundary > data.tick) return null
    session.run.replayingUntil = boundary
  }
  // Some checkpoints (radio and carriage decisions) fall mid-wave. Finish
  // that wave on its original clock so no pending slot is skipped or doubled.
  const started = mission.waves.filter(w => w.startSeconds * ticksPerSecond <= data.tick).length
  const packed = data.version < 7 ? started : data.packedWaves
  if (packed !== undefined) {
    if (!Number.isInteger(packed) || packed < 1 || packed > started) return null
    session.run.packedWaves = packed
  }
  session.setTraining(data.training, data.instructor)
  session.speed = data.speed
  session.toggle()
  const advanceTo = (at: number) => session.advance((at - session.run.tick) * stepMs / data.speed)
  for (const command of data.commands) {
    // Reply and carriage commands are saved on their own tick. A command beyond
    // a mandatory pause or inside an early jump can never be reached.
    if (!command || !Number.isInteger(command.tick) || command.tick < session.run.tick || command.tick > data.tick
      || !command.order || typeof command.order !== 'object') return null
    advanceTo(command.tick)
    if (session.run.tick !== command.tick) return null
    const { order } = command
    let accepted: boolean
    switch (order.kind) {
      case 'early': accepted = session.early(); break
      case 'reply': accepted = session.reply(order.choice); break
      case 'assign': accepted = session.assign(order.cargo); break
      default: accepted = session.order(order)
    }
    if (!accepted) return null
  }
  advanceTo(data.tick)
  // The replay must emit this exact checkpoint, including the wave boundary and command history.
  if (!session.saved) return null
  if (data.version >= 7) return session.saved === saved ? session : null
  const original: Checkpoint = JSON.parse(session.saved)
  original.version = data.version
  delete original.packedWaves
  if (data.version === 5) delete original.legacyThrough
  return JSON.stringify(original) === saved ? session : null
}
