/**
 * @file index.ts
 * @description Device-local task trash and recent searches (spec 25, PLAT-968, PLAT-969).
 *
 * Pure, no I/O. Both stores are device-local on purpose and never sync: the trash exists so the
 * snapshot merge cannot resurrect deleted rows elsewhere (PLAT-968 rule 1), and recents are a
 * convenience, not data (PLAT-969 rule 6). Reads are tolerant: corruption degrades to fewer rows
 * or an empty list, never a crash.
 */
import { isExpired, trashEntrySchema, trashList, type TrashEntry } from '../tasks/trash'

/** Storage keys; one key per store, no adjacent feature may grow a new one (PLAT-968 rule 2). */
export const TASK_TRASH_STORAGE_KEY = 'lh:task-trash'
export const RECENT_SEARCHES_STORAGE_KEY = 'lh-palette-recent-searches'

/** The trash holds at most this many entries (PLAT-968 rule 2). */
export const TASK_TRASH_LIMIT = 200

/** Recents cap at five, and a query needs two trimmed characters to land (PLAT-969 rules 1-2). */
export const RECENT_SEARCH_LIMIT = 5
export const RECENT_SEARCH_MIN_CHARS = 2

/**
 * The most characters of a query kept on the device. A recents list is a convenience, not an
 * archive: a pasted paragraph is trimmed to something a person can recognise in a one-line row.
 */
export const RECENT_SEARCH_QUERY_MAX = 120

/** Cut a stored query to the stored length, counting characters, not UTF-16 units. */
export function clampRecentQuery(query: string): string {
  const chars = Array.from(query)
  return chars.length > RECENT_SEARCH_QUERY_MAX
    ? chars.slice(0, RECENT_SEARCH_QUERY_MAX).join('')
    : query
}

/** Neither store travels in a sync snapshot (PLAT-968 rule 1, PLAT-969 rule 6). */
export function storeSyncs(): false {
  return false
}

/** Validate one stored record against the full schema; `deletedAt` is the TTL anchor (rule 4). */
export function validTrashEntry(item: unknown): TrashEntry | null {
  const parsed = trashEntrySchema.safeParse(item)
  return parsed.success ? parsed.data : null
}

/** The restorable entries, newest first, expired ones dropped on read (rule 3). */
export function liveTrash(entries: readonly TrashEntry[], now: string): TrashEntry[] {
  return trashList([...entries], now).slice(0, TASK_TRASH_LIMIT)
}

/** Stash an entry, replacing any earlier copy of the same task and keeping the cap (rule 2). */
export function putTrashEntry(
  entries: readonly TrashEntry[],
  entry: TrashEntry,
  now: string,
): TrashEntry[] {
  const alive = liveTrash(entries, now).filter((item) => item.taskId !== entry.taskId)
  return [entry, ...alive].slice(0, TASK_TRASH_LIMIT)
}

/** Restore consumes the entry; the trash never keeps a second copy (rule 5). */
export function removeTrashEntry(entries: readonly TrashEntry[], taskId: number): TrashEntry[] {
  return entries.filter((item) => item.taskId !== taskId)
}

/** The purge list: ids past their TTL (rule 3). */
export function expiredTrashIds(entries: readonly TrashEntry[], now: string): number[] {
  return entries.filter((item) => isExpired(item, now)).map((item) => item.taskId)
}

/** A read that finds corrupt storage behaves like an empty trash (rule 6). */
export function emptyTrash(): [] {
  return []
}

/** Push a query: trim, clamp, drop short noise, dedupe case-insensitively to the front, cap (rules 1-3). */
export function pushRecentSearch(list: readonly string[], query: string): string[] {
  const trimmed = clampRecentQuery(query.trim())
  if (trimmed.length < RECENT_SEARCH_MIN_CHARS) return [...list]
  // Existing entries are clamped too, so a long query stored before the cap existed is the same
  // entry as its cut form instead of a duplicate sitting next to it.
  const base = list.map((item) => clampRecentQuery(item.trim()))
  const withoutDuplicate = base.filter((item) => item.toLowerCase() !== trimmed.toLowerCase())
  return [trimmed, ...withoutDuplicate].slice(0, RECENT_SEARCH_LIMIT)
}

/** Tolerant read of a parsed recents value: anything wrong yields an empty list (rule 4). */
export function readRecentSearches(parsed: unknown): string[] {
  if (!Array.isArray(parsed)) return []
  return parsed
    .filter(
      (item): item is string =>
        typeof item === 'string' && item.trim().length >= RECENT_SEARCH_MIN_CHARS,
    )
    .map((item) => clampRecentQuery(item))
    .slice(0, RECENT_SEARCH_LIMIT)
}
