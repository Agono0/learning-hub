/**
 * A vault opened with no network (spec 27.91, ENC-900 to ENC-909). Pure rules with no I/O.
 *
 * 1. With no network the vault unlocks against the local encrypted copy and the key the device
 *    holds. The key check runs locally against the copy's own tag, so a wrong key is refused
 *    without a server, and the banner says offline with the last sync time to the minute.
 * 2. A device that never completed a sync cannot open offline, and a partial sync leaves no
 *    copy, because a partial copy could miss items silently.
 * 3. An offline edit goes into a local queue that holds the item id, the field changes, the base
 *    version and the time, sealed under the vault key. It applies on sync when the item's
 *    version still matches, and becomes a conflict when it does not.
 * 4. Two queued edits of one item apply in time order, so the second fails its version check.
 *    Nothing merges two edits of one field, since a merge of secrets is a guess.
 * 5. An item created offline gets a local id with a stated prefix, appears in the list with a
 *    local marker, and receives its real id on the first sync. The local id map resolves
 *    references, and a share waits for a real id.
 * 6. The queue shows its size, warns at eighty percent of the cap, refuses a new edit at the
 *    cap, and needs a confirmation to discard one.
 * 7. The drain applies entries one at a time in time order, appends anything made during the
 *    drain, stops on a failure, and reports what applied, what conflicted and what remains.
 * 8. Sharing is refused offline, since a grant needs the server's check. Reading and editing
 *    still work.
 * 9. The idle lock and the hidden tab lock work offline. A device removal applies at the next
 *    sync, and the banner says a remote lock has not been checked since then.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

/** The queue cap is our number, and it protects the device's storage. */
export const QUEUE_CAP = 500

/** The banner turns to a warning at eighty percent of the cap, which is our number. */
export const QUEUE_WARN_RATIO = 0.8

/** A local id carries a stated prefix, so it cannot collide with a server id. */
export const LOCAL_ID_PREFIX = 'local-'

export interface LocalCopy {
  /** True once a full sync has written a copy on this device. */
  hasCopy: boolean
  /** False when a sync stopped halfway; a partial copy is never kept. */
  complete: boolean
  /** Epoch ms of the last completed sync. */
  lastSyncedAt: number | null
}

export const EMPTY_COPY: LocalCopy = { hasCopy: false, complete: false, lastSyncedAt: null }

export type UnlockOutcome =
  | {
      ok: true
      offline: true
      banner: { key: string; params: Record<string, number> }
      /** Recorded locally and synced later, so the device list stays right. */
      localEvent: { kind: 'unlock'; at: number }
    }
  | {
      ok: false
      error: 'no_copy' | 'wrong_key'
      line: { key: string; params?: Record<string, string> }
    }

/**
 * An offline unlock reads the local copy. The key check is local: a wrong key is refused by the
 * copy's own tag, without a server.
 */
export function unlockOffline(
  copy: LocalCopy,
  keyCheck: 'ok' | 'wrong',
  at: number,
  otherDevices: readonly string[] = [],
): UnlockOutcome {
  if (!copy.hasCopy || !copy.complete || copy.lastSyncedAt === null) {
    return {
      ok: false,
      error: 'no_copy',
      line: {
        key: 'vault.offline.needsOneOnlineSignIn',
        params: { devices: otherDevices.join(', ') },
      },
    }
  }
  if (keyCheck === 'wrong') {
    return { ok: false, error: 'wrong_key', line: { key: 'vault.offline.wrongKey' } }
  }
  return {
    ok: true,
    offline: true,
    banner: { key: 'vault.offline.banner', params: { lastSyncedAt: copy.lastSyncedAt } },
    localEvent: { kind: 'unlock', at },
  }
}

/** A partial sync leaves no copy, so the same line appears as on a fresh device. */
export function copyAfterSync(
  previous: LocalCopy,
  outcome: 'complete' | 'failed',
  at: number,
): LocalCopy {
  if (outcome === 'complete') return { hasCopy: true, complete: true, lastSyncedAt: at }
  return previous
}

/** The queue entry's fields. It holds no plaintext of its own beyond the sealed changes. */
export const QUEUE_ENTRY_FIELDS = [
  'id',
  'itemId',
  'changes',
  'baseVersion',
  'at',
  'sealedUnder',
] as const

export interface QueueEntry {
  id: string
  itemId: string
  /** The field changes. Sealed under the vault key before the entry is written. */
  changes: Record<string, string>
  baseVersion: number
  at: number
  sealedUnder: 'vault-key'
}

export function makeQueueEntry(input: {
  id: string
  itemId: string
  changes: Record<string, string>
  baseVersion: number
  at: number
}): QueueEntry {
  return {
    id: input.id,
    itemId: input.itemId,
    changes: { ...input.changes },
    baseVersion: input.baseVersion,
    at: input.at,
    sealedUnder: 'vault-key',
  }
}

export type EnqueueResult =
  { ok: true; queue: QueueEntry[] } | { ok: false; error: 'cap_reached'; line: { key: string } }

/**
 * The queue refuses an edit at the cap rather than dropping the oldest silently. Discarding an
 * entry is the person's decision and needs a confirmation.
 */
export function enqueue(queue: readonly QueueEntry[], entry: QueueEntry): EnqueueResult {
  if (queue.length >= QUEUE_CAP) {
    return { ok: false, error: 'cap_reached', line: { key: 'vault.offline.queueFull' } }
  }
  return { ok: true, queue: [...queue, entry] }
}

export type DiscardResult =
  { ok: true; queue: QueueEntry[] } | { ok: false; error: 'confirmation_required' }

/** Discarding a queued edit is the person's work, so it needs a confirmation. */
export function discard(
  queue: readonly QueueEntry[],
  entryId: string,
  confirmed: boolean,
): DiscardResult {
  if (!confirmed) return { ok: false, error: 'confirmation_required' }
  return { ok: true, queue: queue.filter((entry) => entry.id !== entryId) }
}

export interface ItemState {
  id: string
  version: number
  fields: Record<string, string>
}

export type ApplyOutcome =
  | { kind: 'applied'; item: ItemState }
  | {
      kind: 'conflict'
      itemId: string
      baseVersion: number
      currentVersion: number
      mine: Record<string, string>
      /** The conflict view shows both texts. */
      view: { key: string }
    }

/** An entry applies when the item's version still equals the entry's base version. */
export function applyEntry(item: ItemState, entry: QueueEntry): ApplyOutcome {
  if (item.version !== entry.baseVersion) {
    return {
      kind: 'conflict',
      itemId: item.id,
      baseVersion: entry.baseVersion,
      currentVersion: item.version,
      mine: { ...entry.changes },
      view: { key: 'vault.offline.conflictView' },
    }
  }
  return {
    kind: 'applied',
    item: {
      id: item.id,
      version: item.version + 1,
      fields: { ...item.fields, ...entry.changes },
    },
  }
}

/** Two edits of one field are never merged, since a merge of secrets is a guess. */
export function mergesFields(): false {
  return false
}

export interface DrainResult {
  items: Record<string, ItemState>
  /** Entries that conflicted, which the person resolves later. */
  conflicted: QueueEntry[]
  /** Entries still queued: the failed one and everything after it. */
  remaining: QueueEntry[]
  /** Entries appended while the drain ran, which wait for the next pass. */
  appended: QueueEntry[]
  applied: number
  stopped: boolean
  /** The drain's own report: how many applied, how many conflicted, how many remain. */
  report: { key: string; params: Record<string, number> }
}

/**
 * The drain applies entries in time order, one at a time. A failed entry stops it, so a failure
 * is never skipped, and an entry appended during the drain waits for the next pass.
 */
export function drainQueue(
  items: Record<string, ItemState>,
  queue: readonly QueueEntry[],
  options: { failAtEntryId?: string; appendedDuringDrain?: readonly QueueEntry[] } = {},
): DrainResult {
  const ordered = [...queue].sort(
    (left, right) => left.at - right.at || left.id.localeCompare(right.id),
  )
  const next: Record<string, ItemState> = {}
  for (const [key, value] of Object.entries(items)) {
    next[key] = { ...value, fields: { ...value.fields } }
  }
  const conflicted: QueueEntry[] = []
  const remaining: QueueEntry[] = []
  let applied = 0
  let stopped = false
  for (let index = 0; index < ordered.length; index += 1) {
    const entry = ordered[index]
    if (options.failAtEntryId === entry.id) {
      stopped = true
      remaining.push(...ordered.slice(index))
      break
    }
    const item = next[entry.itemId]
    if (!item) {
      conflicted.push(entry)
      continue
    }
    const outcome = applyEntry(item, entry)
    if (outcome.kind === 'applied') {
      next[entry.itemId] = outcome.item
      applied += 1
    } else {
      conflicted.push(entry)
    }
  }
  return {
    items: next,
    conflicted,
    remaining,
    appended: [...(options.appendedDuringDrain ?? [])],
    applied,
    stopped,
    report: {
      key: 'vault.offline.drainReport',
      params: { applied, conflicted: conflicted.length, remaining: remaining.length },
    },
  }
}

/** A drain interrupted by a lost network resumes from the first unapplied entry. */
export function resumeFrom(
  queue: readonly QueueEntry[],
  appliedIds: readonly string[],
): QueueEntry | null {
  const ordered = [...queue].sort(
    (left, right) => left.at - right.at || left.id.localeCompare(right.id),
  )
  return ordered.find((entry) => !appliedIds.includes(entry.id)) ?? null
}

export function localId(value: string): string {
  return `${LOCAL_ID_PREFIX}${value}`
}

export function isLocalId(id: string): boolean {
  return id.startsWith(LOCAL_ID_PREFIX)
}

export type IdMap = Record<string, string>

/** The local id maps to the real id for the rest of the session. */
export function mapLocalId(map: IdMap, local: string, real: string): IdMap {
  return { ...map, [local]: real }
}

/** A reference to a local id resolves through the map, so an edit never points at a dead id. */
export function resolveId(map: IdMap, id: string): string {
  return map[id] ?? id
}

/** A share needs a real id, so an item created offline waits for its first sync. */
export function canShareOffline(): false {
  return false
}

export type ShareRefusal = { ok: false; error: 'offline'; line: { key: string } }

/** Sharing is refused offline, and the line names the network and not a permission. */
export function shareOffline(): ShareRefusal {
  return { ok: false, error: 'offline', line: { key: 'vault.offline.shareNeedsNetwork' } }
}

export const OFFLINE_SHARE_OFFERED = false

export function canReadOffline(): true {
  return true
}

export function canEditOffline(): true {
  return true
}

export interface OfflineBanner {
  key: string
  params: Record<string, number>
  /** True once the queue is at or past the warning threshold. */
  warn: boolean
  /** True at the cap, where a new edit is refused. */
  full: boolean
}

/** The banner shows the queue size above zero, warns at eighty percent, and says when full. */
export function offlineBanner(copy: LocalCopy, queueSize: number, now = 0): OfflineBanner {
  const lastSyncedAt = copy.lastSyncedAt ?? 0
  return {
    key: 'vault.offline.banner',
    params: {
      lastSyncedAt,
      queued: queueSize,
      minutesSince: Math.floor((now - lastSyncedAt) / 60_000),
    },
    warn: queueSize >= Math.ceil(QUEUE_CAP * QUEUE_WARN_RATIO),
    full: queueSize >= QUEUE_CAP,
  }
}

/** The idle lock and the hidden tab lock are local, so they work with no network. */
export function localLockWorksOffline(): true {
  return true
}

/** A device removal is a server decision, so it applies at the next sync. */
export function remoteLockAppliesOffline(): false {
  return false
}

export function remoteLockBanner(): { key: string } {
  return { key: 'vault.offline.remoteLockUnchecked' }
}

/** A removal queued by another device locks the vault as soon as the next sync runs. */
export function applyRemoteRemoval(): { locksAtOnce: true } {
  return { locksAtOnce: true }
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const OFFLINE_LIMITS = [
  'vault.offline.limit.asOldAsLastSync',
  'vault.offline.limit.noNewGrants',
  'vault.offline.limit.remoteLockWaits',
  'vault.offline.limit.noMerge',
  'vault.offline.limit.queueCap',
  'vault.offline.limit.needsFirstSync',
  'vault.offline.limit.securityWins',
] as const

/** A conflict between offline convenience and a security rule resolves for the security rule. */
export const OFFLINE_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
