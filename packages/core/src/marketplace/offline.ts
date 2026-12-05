/**
 * AS-BUILT (MKT-900, MKT-901, MKT-902): offline browse cache, queued installs and
 * package cache eviction.
 *
 * Owner modules reused, not forked:
 * - marketplace/cache.ts owns the catalog listing cache (MKT-303: etag, staleness,
 *   removed-since, catalog view). This file adds the offline surfaces that cache
 *   does not hold: theme detail pages, search result sets and the installed list.
 * - marketplace/install.ts owns install records, version history and item state.
 *   The queue here schedules work; it does not duplicate install state.
 * - design-tokens/print.ts owns nothing here; a package that is evicted renders
 *   with the neutral token set, which is the same fallback the print set uses.
 */
import { NEUTRAL_PRINT_SET } from '../design-tokens/print'

/* ------------------------------------------------------------------ *
 * MKT-900 offline browse cache
 * ------------------------------------------------------------------ */

/** Rule 1: what is cached. */
export const OFFLINE_DETAIL_PAGES = 30
export const OFFLINE_SEARCH_SETS = 5
/** Rule 2: anything older than 7 days is dropped at start. */
export const OFFLINE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000
/** Rule 6: total cap with least-recently-used eviction. */
export const OFFLINE_CACHE_MAX_BYTES = 8 * 1024 * 1024

export type OfflineEntryKind = 'detail' | 'search' | 'installed'

export interface OfflineEntry {
  key: string
  kind: OfflineEntryKind
  /** ISO fetch time, shown to the user as the age of the list (rule 3). */
  fetchedAt: string
  /** Last read time, which drives LRU eviction. */
  lastUsedAt: string
  byteSize: number
  body: Record<string, unknown>
}

/** Rule 5: these change fast and would mislead offline, so they are never stored. */
export const OFFLINE_EXCLUDED_FIELDS = [
  'reviews',
  'ratingCount',
  'installCount',
  'publisherCount',
] as const

/** Rule 5: strip the volatile fields before an entry is cached. */
export function cacheableDetail(theme: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(theme)) {
    if ((OFFLINE_EXCLUDED_FIELDS as readonly string[]).includes(key)) continue
    out[key] = value
  }
  return out
}

/** Rule 4: thumbnails are cached at the size they were displayed. */
export function thumbnailKey(themeId: string, displayedWidthPx: number): string {
  return `thumb:${themeId}:${Math.round(displayedWidthPx)}`
}

/** Rule 2: drop entries older than a week, measured from their fetch time. */
export function pruneExpired(entries: readonly OfflineEntry[], nowMs: number): OfflineEntry[] {
  return entries.filter((entry) => {
    const fetched = Date.parse(entry.fetchedAt)
    return Number.isFinite(fetched) && nowMs - fetched <= OFFLINE_MAX_AGE_MS
  })
}

/** Rules 1 and 6: keep the newest N per kind, then evict least recently used to the cap. */
export function capOfflineCache(entries: readonly OfflineEntry[], nowMs: number): OfflineEntry[] {
  const fresh = pruneExpired(entries, nowMs)
  const limits: Record<OfflineEntryKind, number> = {
    detail: OFFLINE_DETAIL_PAGES,
    search: OFFLINE_SEARCH_SETS,
    installed: Number.POSITIVE_INFINITY,
  }
  const byKind = new Map<OfflineEntryKind, OfflineEntry[]>()
  for (const entry of fresh) {
    const list = byKind.get(entry.kind) ?? []
    list.push(entry)
    byKind.set(entry.kind, list)
  }
  const kept: OfflineEntry[] = []
  for (const [kind, list] of byKind) {
    const sorted = [...list].sort((a, b) => Date.parse(b.fetchedAt) - Date.parse(a.fetchedAt))
    kept.push(...sorted.slice(0, limits[kind]))
  }
  kept.sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt))
  let total = 0
  const within: OfflineEntry[] = []
  for (const entry of kept) {
    if (total + entry.byteSize > OFFLINE_CACHE_MAX_BYTES) continue
    within.push(entry)
    total += entry.byteSize
  }
  return within
}

export interface OfflineBrowseView {
  online: false
  /** Rule 3: the offline line carries the age, never a bare empty state. */
  offlineLine: string
  ageLabel: string
  entries: OfflineEntry[]
  /** True when the cache genuinely holds nothing, which is stated as such. */
  empty: boolean
}

/** Rule 3: offline browse shows the cache with its age, never a fake empty state. */
export function offlineBrowseView(
  entries: readonly OfflineEntry[],
  nowMs: number,
): OfflineBrowseView {
  const usable = capOfflineCache(entries, nowMs)
  const newest = usable.reduce((best, entry) => {
    const at = Date.parse(entry.fetchedAt)
    return at > best ? at : best
  }, 0)
  const ageMs = newest > 0 ? nowMs - newest : 0
  const ageLabel = newest === 0 ? 'no cached data' : humanAge(ageMs)
  return {
    online: false,
    offlineLine:
      usable.length === 0
        ? 'You are offline and nothing is cached yet. Browse will fill in when you reconnect.'
        : `You are offline. Showing saved pages from ${ageLabel}.`,
    ageLabel,
    entries: usable,
    empty: usable.length === 0,
  }
}

function humanAge(ageMs: number): string {
  const minutes = Math.max(1, Math.round(ageMs / 60000))
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
  const days = Math.round(hours / 24)
  return `${days} day${days === 1 ? '' : 's'} ago`
}

/** Rule 7: a removed theme leaves the cache on the next successful refresh. */
export function dropRemoved(
  entries: readonly OfflineEntry[],
  removedThemeIds: readonly string[],
): OfflineEntry[] {
  const removed = new Set(removedThemeIds)
  return entries.filter((entry) => {
    const themeId = entry.key.startsWith('thumb:')
      ? entry.key.split(':')[1]
      : (entry.body.themeId as string | undefined)
    return !themeId || !removed.has(themeId)
  })
}

/* ------------------------------------------------------------------ *
 * MKT-901 queued installs
 * ------------------------------------------------------------------ */

export const MAX_PENDING_INSTALLS = 10
export const FLUSH_GAP_MS = 1000

export type QueuedFailureReason = 'integrity' | 'version' | 'unavailable'

export interface QueuedInstall {
  themeId: string
  version: string
  queuedAt: string
  status: 'pending' | 'failed'
  failure?: { reason: QueuedFailureReason; message: string }
}

export type EnqueueResult =
  { ok: true; queue: QueuedInstall[] } | { ok: false; code: 'limit' | 'duplicate'; message: string }

/** Rule 4: idempotent by theme id and version, so a retry never double installs. */
export function installKey(themeId: string, version: string): string {
  return `${themeId}@${version}`
}

/** Rule 1 and 2: at most 10 pending, each carrying theme id, version and time. */
export function enqueueInstall(
  queue: readonly QueuedInstall[],
  next: { themeId: string; version: string; queuedAt: string },
): EnqueueResult {
  const pending = queue.filter((item) => item.status === 'pending')
  if (
    pending.some(
      (item) => installKey(item.themeId, item.version) === installKey(next.themeId, next.version),
    )
  ) {
    return { ok: false, code: 'duplicate', message: 'That version is already queued.' }
  }
  if (pending.length >= MAX_PENDING_INSTALLS) {
    return {
      ok: false,
      code: 'limit',
      message: `The queue holds ${MAX_PENDING_INSTALLS} installs. Wait for one to finish or cancel one.`,
    }
  }
  return { ok: true, queue: [...queue, { ...next, status: 'pending' }] }
}

export interface FlushStep {
  themeId: string
  version: string
  /** Rule 3: one at a time, one second apart, so reconnecting does not burst. */
  startAfterMs: number
}

/** Rule 3: flush runs in queue order, one at a time, with a one second gap. */
export function flushPlan(queue: readonly QueuedInstall[]): FlushStep[] {
  return queue
    .filter((item) => item.status === 'pending')
    .map((item, index) => ({
      themeId: item.themeId,
      version: item.version,
      startAfterMs: index * FLUSH_GAP_MS,
    }))
}

/** Rules 5 and 6: a failure carries its reason and leaves the queue. */
export function failQueued(
  queue: readonly QueuedInstall[],
  themeId: string,
  version: string,
  reason: QueuedFailureReason,
): { queue: QueuedInstall[]; failed: QueuedInstall } {
  const message =
    reason === 'integrity'
      ? 'The package failed its integrity check.'
      : reason === 'version'
        ? 'This version cannot be installed on your app version.'
        : 'This theme is no longer available.'
  const failed: QueuedInstall = {
    themeId,
    version,
    queuedAt: new Date(0).toISOString(),
    status: 'failed',
    failure: { reason, message },
  }
  const found = queue.find(
    (item) => installKey(item.themeId, item.version) === installKey(themeId, version),
  )
  const record = found
    ? { ...found, status: 'failed' as const, failure: { reason, message } }
    : failed
  return {
    queue: queue.filter(
      (item) => installKey(item.themeId, item.version) !== installKey(themeId, version),
    ),
    failed: record,
  }
}

export interface StoredQueue {
  deviceId: string
  items: QueuedInstall[]
}

/** Rule 7: the queue survives a restart and is stored per device. */
export function serializeQueue(queue: readonly QueuedInstall[], deviceId: string): string {
  const stored: StoredQueue = { deviceId, items: [...queue] }
  return JSON.stringify(stored)
}

export function deserializeQueue(raw: string, deviceId: string): QueuedInstall[] {
  try {
    const parsed = JSON.parse(raw) as StoredQueue
    if (parsed.deviceId !== deviceId || !Array.isArray(parsed.items)) return []
    return parsed.items.filter((item) => item.status === 'pending' || item.status === 'failed')
  } catch {
    return []
  }
}

/* ------------------------------------------------------------------ *
 * MKT-902 package cache eviction
 * ------------------------------------------------------------------ */

export const PACKAGE_CACHE_MAX_BYTES = 40 * 1024 * 1024
export const PACKAGE_NEVER_CACHE_BYTES = 8 * 1024 * 1024
export const PACKAGE_PROTECT_DAYS = 7
/** Rule 4: spinner budget before falling back to neutral tokens. */
export const REFETCH_SPINNER_MS = 300

export interface CachedPackage {
  themeId: string
  /** Uncompressed bytes, which is what the cap counts. */
  byteSize: number
  lastUsedAt: string
  /** True when a page used this theme inside the protection window. */
  usedRecently: boolean
}

export interface EvictionResult {
  kept: CachedPackage[]
  evicted: string[]
  /** Rule 7: eviction never touches the user's own content. */
  untouched: string[]
}

/**
 * Rules 1, 2, 5 and 7: count uncompressed bytes, protect the active theme and any
 * theme used in the last seven days, never cache a package over 8 MB, and leave the
 * user's pages, layouts and notes alone.
 */
export function evictPackages(
  packages: readonly CachedPackage[],
  activeThemeId: string | null,
): EvictionResult {
  const evicted: string[] = []
  const candidates: CachedPackage[] = []
  for (const pkg of packages) {
    if (pkg.byteSize > PACKAGE_NEVER_CACHE_BYTES) {
      evicted.push(pkg.themeId)
      continue
    }
    candidates.push(pkg)
  }
  const protectedIds = new Set(
    candidates
      .filter((pkg) => pkg.themeId === activeThemeId || pkg.usedRecently)
      .map((pkg) => pkg.themeId),
  )
  const sorted = [...candidates].sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt))
  let total = 0
  const kept: CachedPackage[] = []
  for (const pkg of sorted) {
    if (protectedIds.has(pkg.themeId) || total + pkg.byteSize <= PACKAGE_CACHE_MAX_BYTES) {
      kept.push(pkg)
      total += pkg.byteSize
      continue
    }
    evicted.push(pkg.themeId)
  }
  return { kept, evicted, untouched: ['pages', 'layouts', 'notes'] }
}

/** Rule 3: an evicted theme stays installed but renders neutral and says so. */
export function evictedRenderState(
  themeId: string,
  evicted: readonly string[],
): {
  tokens: typeof NEUTRAL_PRINT_SET | null
  notice: string | null
} {
  if (!evicted.includes(themeId)) return { tokens: null, notice: null }
  return {
    tokens: NEUTRAL_PRINT_SET,
    notice:
      'This theme is installed but its package was cleared to save space. It shows in neutral colours until it loads again.',
  }
}

/** Rules 4 and 6: refetch once on next online use, per device, never synced. */
export const PACKAGE_CACHE_SYNCED = false
export function refetchBudget(): { attempts: 1; spinnerMs: number } {
  return { attempts: 1, spinnerMs: REFETCH_SPINNER_MS }
}
