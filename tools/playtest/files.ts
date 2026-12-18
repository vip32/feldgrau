/** @file Receive development playtests on Vite's existing socket and replace one private JSON document per attempt. */

import { randomUUID } from 'node:crypto'
import { lstatSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const folder = 'playtest-sessions'
const attemptId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
const outcomes = new Set(['partial', 'restarted', 'retried', 'departed', 'stationLost'])

/** Return a synchronous receiver so two consecutive events cannot complete out of order. Warn on filesystem errors. */
export function playtestWriter(root: string, warn: (message: string) => void) {
  const directory = join(root, folder)
  return (input: unknown) => {
    if (!input || typeof input !== 'object') return
    const sample = input as Record<string, unknown>
    const { id, outcome, state } = sample
    if (sample.format !== 1 || typeof id !== 'string' || !attemptId.test(id)
      || typeof outcome !== 'string' || !outcomes.has(outcome) || !state || typeof state !== 'object'
      || !Array.isArray(sample.commands) || !Array.isArray(sample.moments) || !Array.isArray(sample.waves)) return
    try {
      const json = JSON.stringify(sample, null, 2) + '\n'
      if (Buffer.byteLength(json) > 256 * 1024) return
      mkdirSync(directory, { recursive: true, mode: 0o700 })
      if (!lstatSync(directory).isDirectory()) throw new Error('Expected a local directory')
      const temp = join(directory, randomUUID() + '.tmp')
      try {
        writeFileSync(temp, json, { flag: 'wx', mode: 0o600 })
        renameSync(temp, join(directory, id + '.json'))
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
