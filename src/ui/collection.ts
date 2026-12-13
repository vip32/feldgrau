/** @file Tracks discovered station files separately from mission saves and the current inspection. */

import { archiveIds, fileFor, type ArchiveFile, type ArchiveId } from '../content/archive'

const key = 'feldgrau.stalingrad.units'

export interface Collection {
  readonly discovered: readonly ArchiveFile[]
  readonly read: readonly ArchiveFile[]
  readonly viewed: readonly ArchiveFile[]
  readonly persistent: boolean
  /** Save all confirmed encounters, returning just the newly discovered types in first-seen order. */
  merge(ids: readonly ArchiveId[]): ArchiveFile[]
  /** Use the first encountered example for a file, with a default for a locked silhouette. */
  subject(file: ArchiveFile): ArchiveId
  /** Suggest a file without marking it read or starting its introduction. */
  highlight(): ArchiveFile | null
  /** Mark a discovered file read and remember it for this session. Return false for a locked file. */
  open(file: ArchiveFile): boolean
  /** Record that a discovered file's introduction was watched or skipped. */
  markViewed(file: ArchiveFile): void
}

// All three version-one lists use encounter IDs. Collapse each independently so
// a mark on any previously discovered example carries over to the whole file.
function files(ids: readonly ArchiveId[]) {
  return [...new Set(ids.map(fileFor))]
}

function append(target: ArchiveId[], ids: unknown, allowed: readonly ArchiveId[]) {
  const start = target.length
  if (Array.isArray(ids)) {
    for (const id of ids) {
      if (allowed.includes(id) && !target.includes(id)) target.push(id)
    }
  }
  return target.slice(start)
}

/** Load one page's collection. If storage fails, keep changes in memory and expose persistent=false. */
export function openCollection(storage: () => Storage): Collection {
  const discovered: ArchiveId[] = []
  const read: ArchiveId[] = []
  const viewed: ArchiveId[] = []
  let last: ArchiveFile | null = null
  let local: Storage | undefined
  let raw: string | null = null
  try {
    const store = storage()
    raw = store.getItem(key)
    local = store
  } catch { /* Never write over a collection we could not read. */ }

  // Every set is append-only. A later write from an older tab must carry forward
  // any encounters already on disk, in the order that tab first saved them.
  function prepend(target: ArchiveId[], earlier: ArchiveId[]) {
    append(earlier, target, archiveIds)
    target.splice(0, target.length, ...earlier)
  }

  function absorb(value: string | null) {
    if (!value) return
    try {
      const record = JSON.parse(value)
      if (record?.version !== 1) return
      const previous: ArchiveId[] = []
      append(previous, record.discovered, archiveIds)
      prepend(read, append([], record.read, previous))
      prepend(viewed, append([], record.viewed, previous))
      prepend(discovered, previous)
    } catch { /* Ignore malformed data until the first new discovery. */ }
  }
  absorb(raw)

  let persistent = !!local
  function save() {
    if (!local) return
    try {
      const latest = local.getItem(key)
      if (latest !== raw) absorb(latest)
      const value = JSON.stringify({ version: 1, discovered, read, viewed })
      local.setItem(key, value)
      raw = value
      persistent = true
    } catch { persistent = false }
  }

  function subject(file: ArchiveFile): ArchiveId {
    return file === 'crew' ? discovered.find(id => fileFor(id) === file) ?? 'roof' : file
  }

  function mark(list: ArchiveId[], file: ArchiveFile) {
    if (files(list).includes(file)) return
    if (append(list, [subject(file)], discovered).length) save()
  }

  return {
    get discovered() { return files(discovered) },
    get read() { return files(read) },
    get viewed() { return files(viewed) },
    get persistent() { return persistent },
    subject,
    merge(ids) {
      const known = files(discovered)
      const added = append(discovered, ids, archiveIds)
      if (added.length) save()
      return files(added).filter(file => !known.includes(file))
    },
    highlight() {
      const newestFirst = files(discovered).reverse()
      const seen = files(read)
      return newestFirst.find(file => !seen.includes(file)) ?? last ?? newestFirst.at(-1) ?? null
    },
    open(file) {
      if (!files(discovered).includes(file)) return false
      last = file
      mark(read, file)
      return true
    },
    markViewed(file) { mark(viewed, file) },
  }
}
