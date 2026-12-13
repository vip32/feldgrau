/** @file Checks station file selection and persistence independently of mission saves. */

import { beforeEach, expect, test, vi } from 'vitest'
import { archiveFiles, archiveIds, archiveRoles, fileFor } from '../../src/content/archive'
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

test('the twelve encounter records form ten unit types, grouped by side and category', () => {
  expect(archiveIds).toHaveLength(12)
  expect([...new Set(archiveIds.map(fileFor))]).toEqual(archiveFiles)
  expect(archiveFiles).toEqual(['crew', 'reserve', 'stuka', 'line', 'runner', 'guard', 'truck', 'car', 'tank', 'flight'])
  expect(archiveFiles.filter(id => archiveRoles[id].side === 'german')).toEqual(['crew', 'reserve', 'stuka'])
  expect(archiveFiles.filter(id => archiveRoles[id].category === 'personnel')).toEqual(['crew', 'line', 'runner', 'guard'])
  expect(archiveFiles.filter(id => archiveRoles[id].category === 'vehicles')).toEqual(['reserve', 'truck', 'car', 'tank'])
  expect(archiveFiles.filter(id => archiveRoles[id].category === 'aircraft')).toEqual(['stuka', 'flight'])
})

test('one crew tab and introduction survive later deployments and a reload', () => {
  const c = openCollection(() => storage)
  expect(c.merge(['tower', 'line', 'roof'])).toEqual(['crew', 'line'])
  expect(c.highlight()).toBe('line')
  expect(c.subject('crew')).toBe('tower')
  expect(c.open('crew')).toBe(true)
  c.markViewed('crew')
  expect(c.merge(['outpost'])).toEqual([])
  const restored = openCollection(() => storage)
  expect(restored.discovered).toEqual(['crew', 'line'])
  expect(restored.highlight()).toBe('line')
  expect(restored.read).toEqual(['crew'])
  expect(restored.viewed).toEqual(['crew'])
  expect(JSON.parse(storage.getItem(key)!)).toMatchObject({
    discovered: ['tower', 'line', 'roof', 'outpost'], read: ['tower'], viewed: ['tower'],
  })
})

test('a read or viewed crew example counts for the whole file in an existing collection', () => {
  const raw = JSON.stringify({ version: 1, discovered: ['outpost', 'tower', 'roof'], read: ['tower'], viewed: ['roof'] })
  storage.setItem(key, raw)
  const c = openCollection(() => storage)
  expect(c.discovered).toEqual(['crew'])
  expect(c.read).toEqual(['crew'])
  expect(c.viewed).toEqual(['crew'])
  expect(c.subject('crew')).toBe('outpost')
  c.open('crew')
  c.markViewed('crew')
  expect(storage.getItem(key)).toBe(raw)
})

test('an unread file survives highlighting and reopening the collection', () => {
  const c = openCollection(() => storage)
  expect(c.highlight()).toBeNull()
  expect(c.merge(['line', 'tower', 'line'])).toEqual(['line', 'crew'])
  expect(c.highlight()).toBe('crew')
  expect(c.read).toEqual([])
  expect(c.open('tank')).toBe(false)
  expect(c.open('crew')).toBe(true)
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
  c.open('crew')
  c.markViewed('crew')
  expect(writes).not.toHaveBeenCalled()
  c.merge(['stuka', 'roof'])
  expect(c.merge(['roof', 'stuka'])).toEqual([])
  c.open('crew')
  c.open('crew')
  c.markViewed('crew')
  c.markViewed('crew')
  expect(writes).toHaveBeenCalledTimes(3)
  expect(storage.length).toBe(1)
  expect(JSON.parse(storage.getItem(key)!)).toEqual({
    version: 1, discovered: ['stuka', 'roof'], read: ['roof'], viewed: ['roof'],
  })
  expect(openCollection(() => storage).viewed).toEqual(['crew'])
})

test.each(['{', 'null', '{"version":2,"discovered":["line"]}', '{"version":1,"discovered":"line"}'])(
  'an invalid record %s grants no files and is replaced on the next discovery',
  raw => {
    storage.setItem(key, raw)
    const c = openCollection(() => storage)
    expect(c.discovered).toEqual([])
    expect(storage.getItem(key)).toBe(raw)
    c.merge(['roof'])
    expect(openCollection(() => storage).discovered).toEqual(['crew'])
  },
)

test('stored IDs are deduplicated in encounter order and flags require a valid discovery', () => {
  storage.setItem(key, JSON.stringify({
    version: 1, discovered: ['tower', 'unknown', 'line', 'tower', null, 12, 'guard'],
    read: ['line', 'tank', 'line', 'tower'], viewed: ['truck', 'unknown', 'tower', 'tower'],
  }))
  const c = openCollection(() => storage)
  expect(c.discovered).toEqual(['crew', 'line', 'guard'])
  expect(c.read).toEqual(['line', 'crew'])
  expect(c.viewed).toEqual(['crew'])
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
  expect(c.discovered).toEqual(['crew'])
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
