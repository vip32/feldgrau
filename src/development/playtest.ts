/** @file Capture a development playthrough without touching the player's checkpoint or rendering state. */

import { ticksPerSecond } from '../simulation/rules'
import type { Run } from '../simulation/run'
import type { Command, Session } from '../simulation/session'

function snapshot(run: Run) {
  const { tick, cleared, station, rm, spent, commandPoints, repairs, losses, repelled, escaped, vehicles,
    intercepted, disrupted, blackouts, strikes, delivery, radio, carriage, defaulted } = run
  return {
    tick, cleared, station, rm, spent, commandPoints, repairs, losses, repelled, escaped, vehicles,
    intercepted, disrupted, blackouts, strikes, delivery, radio, carriage, defaulted,
    posts: run.posts.map(({ id, upgrade, ap, mastered, credited, veteran, damaged, lost }) =>
      ({ id, upgrade, ap: !!ap, mastered, credited, veteran, damaged, lost })),
  }
}

type Boundary = ReturnType<typeof snapshot>
type Attempt = {
  id: string
  startedAt: string
  fromTick: number
  inheritedCommands: number
  waves: Boundary[]
}

export type Playtest = Attempt & Pick<Run, 'ruleVersion' | 'seed' | 'difficulty' | 'training' | 'instructor' | 'moments'> & {
  format: 1
  ticksPerSecond: number
  commands: readonly Command[]
  state: Boundary
  outcome: 'partial' | 'retried' | 'restarted' | 'departed' | 'stationLost'
}

/** Attach to the live session after restore. Send independent snapshots and tolerate a disconnected writer. */
export function recordPlaytest(session: Session, send: (sample: Playtest) => void): void {
  let attempt: Attempt | undefined
  session.onPlaytest = (event, commands) => {
    const run = session.run
    const reset = event === 'retried' || event === 'restarted'
    if (reset && !attempt) return
    try {
      // A pending radio or carriage choice can be committed before the first resume.
      attempt ??= {
        id: crypto.randomUUID(), startedAt: new Date().toISOString(), fromTick: run.tick,
        inheritedCommands: run.tick === 0 ? 0 : commands.length - Number(event === 'order'), waves: [],
      }
      const state = snapshot(run)
      if (event === 'wave') attempt.waves.push(state)
      const { ruleVersion, seed, difficulty, training, instructor, moments } = run
      const outcome = reset ? event : run.status === 'holding' ? 'partial' : run.status
      send(structuredClone({
        ...attempt, format: 1, ticksPerSecond, ruleVersion, seed, difficulty, training, instructor,
        commands, moments, state, outcome,
      }))
    } catch (error) {
      console.warn('Could not send local playtest data', error)
    } finally {
      if (reset || run.status !== 'holding') attempt = undefined
    }
  }
}
