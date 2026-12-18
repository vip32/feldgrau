/** @file Receive development playtests on Vite's existing socket and replace one private JSON document per attempt. */

import { randomUUID } from 'node:crypto'
import { lstatSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import type { Playtest } from '../../src/development/playtest'

const folder = 'playtest-sessions'
const sizeLimit = 256 * 1024
const attemptId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const outcomes = new Set(['partial', 'restarted', 'retried', 'departed', 'stationLost'])
const fixedFields = ['id', 'startedAt', 'seed', 'fromTick', 'inheritedCommands', 'ruleVersion', 'ticksPerSecond',
  'difficulty', 'training', 'instructor'] as const

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function boundary(state: Playtest['state']) {
  return count(state?.tick) && count(state.cleared) && count(state.station)
    && count(state.rm) && Array.isArray(state.posts)
}

// Check the fields needed to identify and compare attempts without replaying the simulation in Vite.
function validSample(input: unknown): input is Playtest {
  const sample = input as Partial<Playtest> | null
  return sample?.format === 1 && typeof sample.id === 'string' && attemptId.test(sample.id)
    && typeof sample.startedAt === 'string' && Number.isFinite(Date.parse(sample.startedAt))
    && count(sample.seed) && count(sample.ruleVersion) && sample.ruleVersion > 0
    && count(sample.ticksPerSecond) && sample.ticksPerSecond > 0
    && typeof sample.difficulty === 'string' && ['recruit', 'soldier', 'veteran'].includes(sample.difficulty)
    && typeof sample.training === 'boolean' && (sample.instructor === null || typeof sample.instructor === 'string')
    && typeof sample.outcome === 'string' && outcomes.has(sample.outcome)
    && !!sample.state && boundary(sample.state) && count(sample.fromTick) && sample.state.tick >= sample.fromTick
    && Array.isArray(sample.waves) && sample.waves.every(boundary)
    && Array.isArray(sample.commands) && count(sample.inheritedCommands) && sample.inheritedCommands <= sample.commands.length
    && sample.commands.every(c => count(c?.tick) && typeof c.order?.kind === 'string')
    && Array.isArray(sample.moments) && sample.moments.every(m => count(m?.tick) && typeof m.kind === 'string')
}

function canUpdate(file: string, next: Playtest) {
  const info = lstatSync(file, { throwIfNoEntry: false })
  if (!info) return true
  if (!info.isFile() || info.size > sizeLimit) return false
  const previous: unknown = JSON.parse(readFileSync(file, 'utf8'))
  return validSample(previous) && previous.outcome === 'partial' && fixedFields.every(key => previous[key] === next[key])
    && previous.state.tick <= next.state.tick && previous.commands.length <= next.commands.length
    && previous.waves.length <= next.waves.length && previous.moments.length <= next.moments.length
}

/** Return a synchronous receiver so two consecutive events cannot complete out of order. Warn on filesystem errors. */
export function playtestWriter(root: string, warn: (message: string) => void) {
  const directory = join(root, folder)
  return (sample: unknown) => {
    if (!validSample(sample)) return
    try {
      const json = JSON.stringify(sample, null, 2) + '\n'
      if (Buffer.byteLength(json) > sizeLimit) return
      mkdirSync(directory, { recursive: true, mode: 0o700 })
      if (!lstatSync(directory).isDirectory()) throw new Error('Expected a local directory')
      const file = join(directory, sample.id + '.json')
      if (!canUpdate(file, sample)) return
      const temp = join(directory, randomUUID() + '.tmp')
      try {
        writeFileSync(temp, json, { flag: 'wx', mode: 0o600 })
        renameSync(temp, file)
      } finally {
        rmSync(temp, { force: true })
      }
    } catch (error) {
      warn('Could not write local playtest data. ' + String(error))
    }
  }
}

/** Enable local game recording only on the loopback development server. Keep recordings out of HTTP and hot reloads. */
export function playtestFiles(): Plugin {
  return {
    name: 'local-playtest-files',
    apply: 'serve',
    config() {
      return {
        server: {
          watch: { ignored: ['**/' + folder + '/**'] },
          // Vite replaces the default deny list when a project supplies its own.
          fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/' + folder + '/**'] },
        },
      }
    },
    configureServer(server) {
      const { host } = server.config.server
      if (host !== undefined && host !== 'localhost' && host !== '127.0.0.1' && host !== '::1') return
      server.ws.on('feldgrau:playtest', playtestWriter(server.config.root, message => server.config.logger.warn(message)))
    },
  }
}
