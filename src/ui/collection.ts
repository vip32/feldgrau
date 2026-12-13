/** @file Tracks discovered station files separately from mission saves and the current inspection. */

import { archiveIds, type ArchiveId } from '../content/archive'

const key = 'feldgrau.stalingrad.units'

export interface Collection {
  readonly discovered: readonly ArchiveId[]
  readonly read: readonly ArchiveId[]
  readonly viewed: readonly ArchiveId[]
  readonly persistent: boolean
  /** Record confirmed encounters in order and return only newly discovered files. */
  merge(ids: readonly ArchiveId[]): ArchiveId[]
  /** Suggest a file without marking it read or starting its introduction. */
  highlight(): ArchiveId | null
  /** Mark a discovered file read and remember it for this session. Return false for a locked file. */
  open(id: ArchiveId): boolean
  /** Record that a discovered file's introduction was watched or skipped. */
  markViewed(id: ArchiveId): void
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
  let last: ArchiveId | null = null
  let local: Storage | undefined
  let raw: string | null = null
  try {
    const store = storage()
    raw = store.getItem(key)
    local = store
  } catch { /* Never write over a collection we could not read. */ }

  if (raw) {
    try {
      const record = JSON.parse(raw)
      if (record?.version === 1) {
        append(discovered, record.discovered, archiveIds)
        append(read, record.read, discovered)
        append(viewed, record.viewed, discovered)
      }
    } catch { /* Ignore malformed data until the first new discovery. */ }
  }

  let persistent = !!local
  function save() {
    if (!local) return
    try {
      local.setItem(key, JSON.stringify({ version: 1, discovered, read, viewed }))
      persistent = true
    } catch { persistent = false }
  }

  return {
    discovered, read, viewed,
    get persistent() { return persistent },
    merge(ids) {
      const added = append(discovered, ids, archiveIds)
      if (added.length) save()
      return added
    },
    highlight() {
      return [...discovered].reverse().find(id => !read.includes(id)) ?? last ?? discovered[0] ?? null
    },
    open(id) {
      if (!discovered.includes(id)) return false
      last = id
      if (append(read, [id], discovered).length) save()
      return true
    },
    markViewed(id) {
      if (append(viewed, [id], discovered).length) save()
    },
  }
}
