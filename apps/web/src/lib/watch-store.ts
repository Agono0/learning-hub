'use client'

/**
 * What a watch remembers between visits (WFD-001 to WFD-006, spec 17.12): the folder it points at,
 * the health the module's state machine has reached, and the file records that stop a second scan
 * importing the same file twice.
 *
 * The rules are the module's, not this file's. This module only decides *where* that state lives
 * (one localStorage key, as JSON) and keeps the transitions pure so they can be tested without a
 * browser. The handle itself is not JSON and lives in `watch-handle.ts`.
 *
 * Reading a broken or foreign value gives no watch at all, the way the outbox store reads a broken
 * queue as empty: a watch that cannot be understood is not one this page should scan.
 */
import {
  afterRemoval,
  healthyWatch,
  newWatch,
  onScanFailure,
  onScanSuccess,
  pauseWatch,
  removeWatch,
  type FailureKind,
  type FileRecord,
  type WatchConfig,
  type WatchHealth,
} from '@learning-hub/core/watch/index'

export const WATCH_STORAGE_KEY = 'lh.capture.watch.v1'

/**
 * How many file records a watch keeps. The records are what stop a second scan importing the same
 * file twice, and they live in the one stored value, so an uncapped list would grow with every file
 * the folder ever held. The oldest record goes first: it is the one whose file is least likely to
 * still be in the folder, and losing it costs at most one duplicate import of a file that came back.
 */
export const WATCH_RECORD_CAP = 500

export interface StoredWatch {
  watch: WatchConfig
  health: WatchHealth
  records: FileRecord[]
}

const STATES: WatchHealth['state'][] = ['active', 'paused', 'failing', 'off']

/** A watch that has never run: off until the person attaches a folder and lets it read. */
export function startWatch(input: { id: string; pathLabel: string; now: number }): StoredWatch {
  return {
    watch: newWatch({ id: input.id, pathLabel: input.pathLabel, createdAt: input.now }).watch,
    health: healthyWatch(),
    records: [],
  }
}

function isRecord(value: unknown): value is FileRecord {
  if (value === null || typeof value !== 'object') return false
  const record = value as Partial<FileRecord>
  return (
    typeof record.watchId === 'string' &&
    typeof record.path === 'string' &&
    typeof record.hash === 'string' &&
    typeof record.documentId === 'string' &&
    typeof record.importedAt === 'number'
  )
}

/** The stored watch, or null when there is none or it does not make sense. Never throws. */
export function readStoredWatch(): StoredWatch | null {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(WATCH_STORAGE_KEY)
  } catch {
    return null
  }
  if (raw === null) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (parsed === null || typeof parsed !== 'object') return null
  const value = parsed as Partial<StoredWatch>
  const watch = value.watch
  const health = value.health
  if (watch === null || typeof watch !== 'object') return null
  if (typeof watch.id !== 'string' || typeof watch.pathLabel !== 'string') return null
  if (typeof watch.enabled !== 'boolean' || typeof watch.includeSubfolders !== 'boolean') return null
  if (typeof watch.createdAt !== 'number') return null
  if (health === null || typeof health !== 'object' || !STATES.includes(health.state)) return null
  const records = Array.isArray(value.records) ? value.records.filter(isRecord) : []
  return { watch, health, records }
}

/** Keeps the watch. False means this browser kept nothing and the panel must not claim otherwise. */
export function writeStoredWatch(state: StoredWatch): boolean {
  try {
    window.localStorage.setItem(WATCH_STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function clearStoredWatch(): void {
  try {
    window.localStorage.removeItem(WATCH_STORAGE_KEY)
  } catch {
    // Nothing to clear if the store is unavailable.
  }
}

/** A pause keeps the records and the folder; it stops the scanning and nothing else. */
export function pauseStoredWatch(state: StoredWatch): StoredWatch {
  return { ...state, health: pauseWatch(state.health), watch: { ...state.watch, enabled: false } }
}

/** Resuming starts the watch again from where it stopped; imported items are not touched. */
export function resumeStoredWatch(state: StoredWatch, now: number): StoredWatch {
  const next = onScanSuccess(state.health).health
  return {
    ...state,
    health: { ...next, state: 'active' },
    watch: { ...state.watch, enabled: true, lastScanAt: now },
  }
}

/** A scan that read the folder: the health clears and the last scan time moves. */
export function markScanRead(state: StoredWatch, now: number): StoredWatch {
  const next = onScanSuccess(state.health).health
  return {
    ...state,
    health: { ...next, state: state.health.state === 'paused' ? 'paused' : 'active' },
    // A paused watch that got read anyway does not quietly start scanning again.
    watch: { ...state.watch, enabled: state.health.state !== 'paused', lastScanAt: now },
  }
}

/** A scan that could not read the folder: the module's state machine decides what happens next. */
export function markScanFailed(
  state: StoredWatch,
  kind: FailureKind,
  now: number,
): { state: StoredWatch; notify: boolean; nextRetryAt: number | null } {
  const outcome = onScanFailure(state.health, kind, now)
  return {
    state: { ...state, health: outcome.health, watch: { ...state.watch, enabled: false } },
    notify: outcome.notify,
    nextRetryAt: outcome.nextRetryAt,
  }
}

/** After an import: the records that stop the same bytes being taken twice, and the last scan time. */
export function recordImports(
  state: StoredWatch,
  records: readonly FileRecord[],
  now: number,
): StoredWatch {
  const known = new Map(state.records.map((record) => [record.path, record]))
  for (const record of records) known.set(record.path, record)
  const kept = [...known.values()]
    .sort((a, b) => b.importedAt - a.importedAt)
    .slice(0, WATCH_RECORD_CAP)
  return { ...state, records: kept, watch: { ...state.watch, lastScanAt: now } }
}

/**
 * Removing a watch: the module's `afterRemoval` decides what the records do, and its removal plan
 * keeps the items. This surface never deletes an imported capture - the panel does not hold the item
 * list, and the module's own safe choice is to keep them.
 */
export function removeStoredWatch(
  state: StoredWatch,
  options: { deletePaths?: readonly string[] } = {},
): {
  state: StoredWatch
  remaining: number
} {
  const removal = afterRemoval(state.records, state.watch.id)
  removeWatch()
  // The caller's removal plan names the records that go. Without a plan every record goes, which is
  // what a watch's own records are; a plan that names only some of them keeps the rest.
  const deleted = new Set(options.deletePaths ?? [])
  return {
    state: {
      ...state,
      records:
        options.deletePaths === undefined
          ? []
          : state.records.filter((record) => !deleted.has(record.path)),
      health: { ...healthyWatch(), state: 'off' },
      watch: { ...state.watch, enabled: false },
    },
    remaining: removal.remaining,
  }
}
