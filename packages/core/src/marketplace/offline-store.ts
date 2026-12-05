/**
 * Reader-side rules for the offline browse cache and the install queue (MKT-900, MKT-901).
 *
 * `offline.ts` holds the constants and the single-step rules. This file composes them into the
 * operations a screen calls: record a viewed item page, read it back offline with its age, queue an
 * install, settle one flush step, and keep the result of the last flush until the reader dismisses it.
 * Everything here is pure: the caller passes the current time and owns storage.
 */
import {
  OFFLINE_EXCLUDED_FIELDS,
  capOfflineCache,
  enqueueInstall,
  installKey,
  failQueued,
  type EnqueueResult,
  type OfflineEntry,
  type QueuedFailureReason,
  type QueuedInstall,
} from './offline'

/** The cache key for one item page. */
export function detailKey(listingId: string): string {
  return `detail:${listingId}`
}

/** Strip a nested record of the fields that change fast (rule 5), without touching the input. */
function stripVolatile(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripVolatile)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if ((OFFLINE_EXCLUDED_FIELDS as readonly string[]).includes(k)) continue
      out[k] = stripVolatile(v)
    }
    return out
  }
  return value
}

/**
 * MKT-900 rule 5 at any depth. `cacheableDetail` strips the top level; an item response nests the
 * listing, so the install count has to go from there too.
 */
export function cacheableResponse<T extends Record<string, unknown>>(
  response: T,
): Record<string, unknown> {
  return stripVolatile(response) as Record<string, unknown>
}

function byteSizeOf(body: unknown): number {
  const text = JSON.stringify(body)
  // UTF-8 bytes, not UTF-16 units: Arabic names are two bytes a letter.
  return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(text).length : text.length
}

/**
 * Remember a viewed item page. Replaces an older copy of the same page, then applies the 30 page
 * limit, the 7 day age and the 8 MB cap through `capOfflineCache`.
 */
export function recordDetail(
  entries: readonly OfflineEntry[],
  listingId: string,
  response: Record<string, unknown>,
  nowMs: number,
): OfflineEntry[] {
  const body = { themeId: listingId, response: cacheableResponse(response) }
  const stamp = new Date(nowMs).toISOString()
  const entry: OfflineEntry = {
    key: detailKey(listingId),
    kind: 'detail',
    fetchedAt: stamp,
    lastUsedAt: stamp,
    byteSize: byteSizeOf(body),
    body,
  }
  const others = entries.filter((e) => e.key !== entry.key)
  return capOfflineCache([entry, ...others], nowMs)
}

export interface CachedDetail {
  response: Record<string, unknown>
  fetchedAt: string
  /** The cache after the read, with this page marked as just used (least recently used order). */
  entries: OfflineEntry[]
}

/** Read a page back. Null when it was never cached, expired, or evicted. */
export function readDetail(
  entries: readonly OfflineEntry[],
  listingId: string,
  nowMs: number,
): CachedDetail | null {
  const live = capOfflineCache(entries, nowMs)
  const hit = live.find((e) => e.key === detailKey(listingId))
  if (!hit) return null
  const response = hit.body.response as Record<string, unknown> | undefined
  if (!response) return null
  const touched = live.map((e) =>
    e.key === hit.key ? { ...e, lastUsedAt: new Date(nowMs).toISOString() } : e,
  )
  return { response, fetchedAt: hit.fetchedAt, entries: touched }
}

/** Rule 7: the page of a removed theme leaves the cache on the next successful refresh. */
export function forgetDetail(entries: readonly OfflineEntry[], listingId: string): OfflineEntry[] {
  return entries.filter((e) => e.key !== detailKey(listingId))
}

export type AgeUnit = 'minute' | 'hour' | 'day'
export interface AgeParts {
  unit: AgeUnit
  count: number
}

/**
 * The age of a cached page as a number and a unit, so a screen can say it in the reader's language.
 * `offline.ts` words it in English only. Whole units, rounded down; under a minute reads as one minute.
 */
export function ageParts(fetchedAt: string, nowMs: number): AgeParts {
  const ageMs = Math.max(0, nowMs - Date.parse(fetchedAt))
  const minutes = Math.max(1, Math.floor(ageMs / 60000))
  if (minutes < 60) return { unit: 'minute', count: minutes }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return { unit: 'hour', count: hours }
  return { unit: 'day', count: Math.floor(hours / 24) }
}

/* ------------------------------------------------------------------ *
 * MKT-901 queue
 * ------------------------------------------------------------------ */

/** Rule 2: a queued install shows as pending, and the reader can cancel it before it runs. */
export function cancelQueued(
  queue: readonly QueuedInstall[],
  themeId: string,
  version: string,
): QueuedInstall[] {
  const key = installKey(themeId, version)
  return queue.filter((q) => installKey(q.themeId, q.version) !== key)
}

export function pendingFor(queue: readonly QueuedInstall[], themeId: string): QueuedInstall | null {
  return queue.find((q) => q.themeId === themeId && q.status === 'pending') ?? null
}

export function queueInstall(
  queue: readonly QueuedInstall[],
  themeId: string,
  version: string,
  nowMs: number,
): EnqueueResult {
  return enqueueInstall(queue, { themeId, version, queuedAt: new Date(nowMs).toISOString() })
}

/** What one flush step found. `retry` means the network dropped again: leave it queued and stop. */
export type StepOutcome =
  | { kind: 'installed' }
  | { kind: 'already' }
  | { kind: 'failed'; reason: QueuedFailureReason }
  | { kind: 'retry' }

export interface InstallFlushResult {
  themeId: string
  version: string
  ok: boolean
  reason?: QueuedFailureReason
}

/**
 * Map an HTTP answer to the step outcome. A missing or withdrawn listing is "unavailable" (rule 6);
 * a version or compatibility refusal is "version"; a failed hash is "integrity" (rule 5). Anything else
 * that is not a plain network failure is treated as the same unavailable case, because retrying a
 * 4xx forever would block the rest of the queue.
 */
export function classifyInstallStatus(status: number | null, code?: string | null): StepOutcome {
  if (status === null || status === 0 || status === 408 || status === 429 || status >= 500)
    return { kind: 'retry' }
  if (status >= 200 && status < 300) return { kind: 'installed' }
  if (code === 'integrity') return { kind: 'failed', reason: 'integrity' }
  if (status === 409 || status === 422 || code === 'version')
    return { kind: 'failed', reason: 'version' }
  return { kind: 'failed', reason: 'unavailable' }
}

/** Version of an item page response, as the string the queue stores. */
export function responseVersion(
  response: Record<string, unknown> | null | undefined,
): string | null {
  const listing = response?.listing as { version?: unknown } | undefined
  return listing && listing.version !== undefined ? String(listing.version) : null
}

export interface Settled {
  queue: QueuedInstall[]
  result: InstallFlushResult | null
  /** True when the flush must stop here (network back down). */
  stop: boolean
}

/** Apply one step outcome: drop the item from the queue and record what happened. */
export function settleStep(
  queue: readonly QueuedInstall[],
  themeId: string,
  version: string,
  outcome: StepOutcome,
): Settled {
  if (outcome.kind === 'retry') return { queue: [...queue], result: null, stop: true }
  if (outcome.kind === 'installed' || outcome.kind === 'already') {
    return {
      queue: cancelQueued(queue, themeId, version),
      result: { themeId, version, ok: true },
      stop: false,
    }
  }
  const { queue: rest } = failQueued(queue, themeId, version, outcome.reason)
  return {
    queue: rest,
    result: { themeId, version, ok: false, reason: outcome.reason },
    stop: false,
  }
}

/** Results of the last flush are kept until dismissed, newest flush replacing the old summary. */
export function mergeResults(
  previous: readonly InstallFlushResult[],
  fresh: readonly InstallFlushResult[],
): InstallFlushResult[] {
  if (fresh.length === 0) return [...previous]
  const keys = new Set(fresh.map((r) => installKey(r.themeId, r.version)))
  return [...previous.filter((r) => !keys.has(installKey(r.themeId, r.version))), ...fresh].slice(
    -20,
  )
}
