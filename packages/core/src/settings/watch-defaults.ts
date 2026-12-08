import type { SettingDef } from './registry'

/**
 * The file records a watched folder keeps between visits (WFD-004), so a later scan can tell a file
 * it has already imported from one it has never seen.
 *
 * `SettingValue` has four shapes - boolean, number, string, string[] - and none of them is a record
 * list. Each record is therefore one JSON object carried as a string in a `string-list`; a fifth
 * shape for this one feature would be a schema change larger than the feature.
 *
 * Two rules, both stated here because they are the whole reason this cannot grow without bound:
 *
 * - **Cap: 500 records.** The list holds the 500 most recent records, newest last.
 * - **Full: the oldest goes.** A write that would exceed the cap drops entries from the front of the
 *   list - the least recently imported - rather than refusing the new record or growing the store.
 *
 * A record is keyed by `watchId` + `path`. Importing the same path again replaces its record in
 * place instead of adding a second one, so a folder imported twice does not spend the cap twice.
 */
export const WATCH_FILE_RECORD_CAP = 500

export interface WatchFileRecord {
  watchId: string
  path: string
  size: number
  modifiedAt: number
  importedAt: number
}

export const WATCH_SETTING_DEFS: SettingDef[] = [
  {
    id: 'watch.files',
    section: 'study',
    labelKey: 'a16.watch.files.label',
    descriptionKey: 'a16.watch.files.description',
    descriptionParams: { cap: WATCH_FILE_RECORD_CAP },
    type: 'string-list',
    default: [],
    scope: 'device',
    apply: 'live',
  },
]

function isRecord(value: unknown): value is WatchFileRecord {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as Partial<WatchFileRecord>
  return (
    typeof candidate.watchId === 'string' &&
    typeof candidate.path === 'string' &&
    typeof candidate.size === 'number' &&
    typeof candidate.modifiedAt === 'number' &&
    typeof candidate.importedAt === 'number'
  )
}

/** The records a stored list holds, in the order they were written. A malformed entry is dropped. */
export function decodeWatchFileRecords(entries: readonly string[]): WatchFileRecord[] {
  const records: WatchFileRecord[] = []
  for (const entry of entries) {
    try {
      const parsed: unknown = JSON.parse(entry)
      if (isRecord(parsed)) records.push(parsed)
    } catch {
      // One unreadable entry is not a reason to lose the rest of the store.
    }
  }
  return records
}

export function encodeWatchFileRecords(records: readonly WatchFileRecord[]): string[] {
  return records.map((record) => JSON.stringify(record))
}

/**
 * The stored list after importing `added`: the same path replaces its earlier record, and anything
 * past the cap leaves from the front, which is the oldest import.
 */
export function appendWatchFileRecords(
  entries: readonly string[],
  added: readonly WatchFileRecord[],
): string[] {
  const merged = decodeWatchFileRecords(entries)
  for (const record of added) {
    const at = merged.findIndex(
      (existing) => existing.watchId === record.watchId && existing.path === record.path,
    )
    if (at === -1) merged.push(record)
    else merged[at] = record
  }
  const capped = merged.length > WATCH_FILE_RECORD_CAP ? merged.slice(-WATCH_FILE_RECORD_CAP) : merged
  return encodeWatchFileRecords(capped)
}
