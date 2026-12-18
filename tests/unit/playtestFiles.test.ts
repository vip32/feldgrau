/** @file Check file isolation, incremental replacement and failure containment in the local Vite writer. */

import { mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, expect, test, vi } from 'vitest'
import { recordPlaytest, type Playtest } from '../../src/development/playtest'
import { Session } from '../../src/simulation/session'
import { playtestWriter } from '../../tools/playtest/files'

const roots: string[] = []
function setup() {
  const root = mkdtempSync(join(tmpdir(), 'station-'))
  roots.push(root)
  const folder = join(root, 'playtest-sessions')
  const warn = vi.fn()
  const write = playtestWriter(root, warn)
  const game = new Session()
  const samples: Playtest[] = []
  recordPlaytest(game, sample => samples.push(sample))
  game.toggle()
  game.advance(180000)
  return { root, folder, write, warn, samples }
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { force: true, recursive: true })
})

test('ordered samples replace one JSON file per attempt, leaving other attempts intact', () => {
  const { write, warn, samples, folder } = setup()
  const second = setup().samples[0]
  write(samples[0])
  write(second)
  for (const sample of samples.slice(1)) write(sample)
  expect(warn).not.toHaveBeenCalled()
  expect(readdirSync(folder)).toHaveLength(2)
  for (const sample of [samples.at(-1)!, second]) {
    const file = join(folder, sample.id + '.json')
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(sample)
  }
})

test('ignore malformed, oversized and path-like messages without writing anywhere', () => {
  const { root, write, samples } = setup()
  const sample = samples[0]
  for (const input of [null, {}, { ...sample, id: '../target' }, { ...sample, id: [sample.id] },
    { ...sample, format: 7 }, { ...sample, commands: {} }, { ...sample, outcome: 'bad' },
    { ...sample, instructor: 'x'.repeat(256 * 1024) }]) write(input)
  expect(readdirSync(root)).toEqual([])
})

test('a malformed update cannot replace a live sample even with its correct ID', () => {
  const { write, samples, folder } = setup()
  const first = samples[0]
  write(first)
  const file = join(folder, first.id + '.json')
  for (const invalid of [
    { id: first.id, format: 1, outcome: 'departed', commands: [], moments: [], waves: [], state: [] },
    { ...first, seed: undefined }, { ...first, state: [] }, { ...first, ruleVersion: null },
    { ...first, commands: [{}] }, { ...first, moments: [null] }, { ...first, waves: [{}] },
    { ...first, seed: 1 }, { ...first, difficulty: 'recruit' }, { ...first, training: true },
  ]) {
    write(invalid)
    expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(first)
  }
})

test('stale samples cannot roll a game back or reopen a final result after the server restarts', () => {
  const { root, write, warn, samples, folder } = setup()
  const file = join(folder, samples[0].id + '.json')
  write(samples[1])
  write(samples[0])
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(samples[1])
  write(samples.at(-1))
  playtestWriter(root, warn)(samples[1])
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual(samples.at(-1))
})

test('a blocked folder does not stop future writes or the server', () => {
  const { folder, write, warn, samples } = setup()
  writeFileSync(folder, 'existing file')
  write(samples[0])
  expect(warn).toHaveBeenCalledOnce()
  expect(readFileSync(folder, 'utf8')).toBe('existing file')
  rmSync(folder)
  write(samples.at(-1))
  expect(readdirSync(folder)).toHaveLength(1)
})

test('never follow a redirected output directory', () => {
  const { folder, write, samples } = setup()
  const target = setup().root
  symlinkSync(target, folder, 'junction')
  write(samples[0])
  expect(readdirSync(target)).toEqual([])
})
