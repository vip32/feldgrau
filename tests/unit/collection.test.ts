/** @file Checks station file selection and persistence independently of mission saves. */

import { beforeEach, expect, test, vi } from 'vitest'
import { archiveIds, archiveRoles } from '../../src/content/archive'
import { openCollection } from '../../src/ui/collection'

const key = 'feldgrau.stalingrad.units'
let storage: Storage

beforeEach(() => {
  const values = new Map<string, string>()
  storage = {
    get length() { return values.size },
    key: index => [...values.keys()][index] ?? null,
    getItem: name => values.get(name) ?? null,
    setItem: (name, value) => { values.set(name, value) },
    removeItem: name => { values.delete(name) },
    clear: () => values.clear(),
  }
})

test('the station index groups the twelve files by side and type', () => {
  expect(archiveIds).toEqual(['roof', 'outpost', 'tower', 'reserve', 'stuka', 'line', 'runner', 'guard', 'truck', 'car', 'tank', 'flight'])
  expect(archiveIds.filter(id => archiveRoles[id].side === 'german')).toEqual(['roof', 'outpost', 'tower', 'reserve', 'stuka'])
  expect(archiveIds.filter(id => archiveRoles[id].category === 'personnel')).toEqual(['roof', 'outpost', 'tower', 'line', 'runner', 'guard'])
  expect(archiveIds.filter(id => archiveRoles[id].category === 'vehicles')).toEqual(['reserve', 'truck', 'car', 'tank'])
  expect(archiveIds.filter(id => archiveRoles[id].category === 'aircraft')).toEqual(['stuka', 'flight'])
})

test('an unread file survives highlighting and reopening the collection', () => {
  const c = openCollection(() => storage)
  expect(c.highlight()).toBeNull()
  expect(c.merge(['line', 'tower', 'line'])).toEqual(['line', 'tower'])
  expect(c.highlight()).toBe('tower')
  expect(c.read).toEqual([])
  expect(c.open('tank')).toBe(false)
  expect(c.open('tower')).toBe(true)
  expect(openCollection(() => storage).highlight()).toBe('line')
  expect(c.viewed).toEqual([])
})

test('last inspection breaks ties only in this session after every file is read', () => {
  const c = openCollection(() => storage)
  c.merge(['stuka', 'line', 'truck'])
  c.open('line')
  c.open('truck')
  expect(c.highlight()).toBe('stuka')
  c.open('stuka')
  c.open('line')
  expect(c.highlight()).toBe('line')
  expect(openCollection(() => storage).highlight()).toBe('stuka')
})

test('only new discoveries, reads and viewed introductions change the record', () => {
  const writes = vi.spyOn(storage, 'setItem')
  const c = openCollection(() => storage)
  c.merge([])
  c.open('tower')
  c.markViewed('tower')
  expect(writes).not.toHaveBeenCalled()
  c.merge(['stuka', 'roof'])
  expect(c.merge(['roof', 'stuka'])).toEqual([])
  c.open('roof')
  c.open('roof')
  c.markViewed('roof')
  c.markViewed('roof')
  expect(writes).toHaveBeenCalledTimes(3)
  expect(storage.length).toBe(1)
  expect(JSON.parse(storage.getItem(key)!)).toEqual({
    version: 1, discovered: ['stuka', 'roof'], read: ['roof'], viewed: ['roof'],
  })
  expect(openCollection(() => storage).viewed).toEqual(['roof'])
})

test.each(['{', 'null', '{"version":2,"discovered":["line"]}', '{"version":1,"discovered":"line"}'])(
  'an invalid record %s grants no files and is replaced on the next discovery',
  raw => {
    storage.setItem(key, raw)
    const c = openCollection(() => storage)
    expect(c.discovered).toEqual([])
    expect(storage.getItem(key)).toBe(raw)
    c.merge(['roof'])
    expect(openCollection(() => storage).discovered).toEqual(['roof'])
  },
)

test('stored IDs are deduplicated in encounter order and flags require a valid discovery', () => {
  storage.setItem(key, JSON.stringify({
    version: 1, discovered: ['tower', 'unknown', 'line', 'tower', null, 12, 'guard'],
    read: ['line', 'tank', 'line', 'tower'], viewed: ['truck', 'unknown', 'tower', 'tower'],
  }))
  const c = openCollection(() => storage)
  expect(c.discovered).toEqual(['tower', 'line', 'guard'])
  expect(c.read).toEqual(['line', 'tower'])
  expect(c.viewed).toEqual(['tower'])
  expect(c.merge(['tower', 'tank', 'guard'])).toEqual(['tank'])
  expect(c.highlight()).toBe('tank')
})

test('blocked storage keeps discoveries and inspection in memory', () => {
  const c = openCollection(() => { throw new Error('Storage unavailable') })
  expect(c.persistent).toBe(false)
  c.merge(['reserve'])
  expect(c.open('reserve')).toBe(true)
  c.markViewed('reserve')
  expect(c.viewed).toEqual(['reserve'])
  expect(c.highlight()).toBe('reserve')
  expect(c.persistent).toBe(false)
})

test('a failed read does not overwrite previously stored files', () => {
  storage.setItem(key, '{"version":1,"discovered":["line"]}')
  vi.spyOn(storage, 'getItem').mockImplementationOnce(() => { throw new Error('Read failed') })
  const c = openCollection(() => storage)
  c.merge(['roof'])
  expect(c.persistent).toBe(false)
  expect(c.discovered).toEqual(['roof'])
  expect(openCollection(() => storage).discovered).toEqual(['line'])
})

test('the next change saves all pending discoveries after a failed write', () => {
  const c = openCollection(() => storage)
  vi.spyOn(storage, 'setItem').mockImplementationOnce(() => { throw new Error('Storage full') })
  expect(c.merge(['runner'])).toEqual(['runner'])
  expect(c.persistent).toBe(false)
  expect(storage.getItem(key)).toBeNull()
  expect(c.open('runner')).toBe(true)
  expect(c.persistent).toBe(true)
  const restored = openCollection(() => storage)
  expect(restored.discovered).toEqual(['runner'])
  expect(restored.read).toEqual(['runner'])
})
test('returning to an older tab retains files and view flags saved since it opened', () => {
  const first = openCollection(() => storage)
  first.merge(['stuka'])
  const second = openCollection(() => storage)
  first.merge(['line'])
  first.open('line')
  first.markViewed('line')
  second.merge(['runner'])
  second.open('stuka')
  const restored = openCollection(() => storage)
  expect(restored.discovered).toEqual(['stuka', 'line', 'runner'])
  expect(restored.read).toEqual(['line', 'stuka'])
  expect(restored.viewed).toEqual(['line'])
})
