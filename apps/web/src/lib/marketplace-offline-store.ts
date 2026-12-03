/**
 * Browser storage and the flush loop for the marketplace's offline pages and queued installs
 * (MKT-900, MKT-901). The rules live in `@learning-hub/core/marketplace` (offline.ts, offline-store.ts);
 * this file only reads and writes `localStorage` and runs the steps in order.
 *
 * Per device and never synced: the keys are local, and the queue file carries the device id so a copied
 * profile does not replay another device's installs (MKT-901 rule 7).
 */
import {
  FLUSH_GAP_MS,
  classifyInstallStatus,
  deserializeQueue,
  flushPlan,
  forgetDetail,
  mergeResults,
  readDetail,
  recordDetail,
  responseVersion,
  serializeQueue,
  settleStep,
  type CachedDetail,
  type InstallFlushResult,
  type OfflineEntry,
  type QueuedInstall,
  type StepOutcome,
} from '@learning-hub/core/marketplace'
import { formatNumber, localeNumberingSystem } from '@learning-hub/core'

const DETAIL_KEY = 'lh.marketplace.offline.v1'
const QUEUE_KEY = 'lh.marketplace.installq.v1'
const RESULTS_KEY = 'lh.marketplace.installq.results.v1'

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function defaultStore(): Store | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

function readJson<T>(store: Store | null, key: string): T | null {
  try {
    const raw = store?.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

/** Write, and report whether it stuck. A full or blocked store means the page is simply not cached. */
function write(store: Store | null, key: string, text: string): boolean {
  try {
    if (!store) return false
    store.setItem(key, text)
    return true
  } catch {
    return false
  }
}

/* ------------------------------ detail pages ------------------------------ */

function loadEntries(store: Store | null): OfflineEntry[] {
  const parsed = readJson<OfflineEntry[]>(store, DETAIL_KEY)
  return Array.isArray(parsed) ? parsed.filter((e) => e && typeof e.key === 'string') : []
}

/** Remember an item page the reader just saw online. */
export function cacheDetail(
  listingId: string,
  response: Record<string, unknown>,
  nowMs: number = Date.now(),
  store: Store | null = defaultStore(),
): boolean {
  const next = recordDetail(loadEntries(store), listingId, response, nowMs)
  return write(store, DETAIL_KEY, JSON.stringify(next))
}

/** The saved item page, or null when there is none or it is older than seven days. */
export function loadCachedDetail(
  listingId: string,
  nowMs: number = Date.now(),
  store: Store | null = defaultStore(),
): CachedDetail | null {
  const hit = readDetail(loadEntries(store), listingId, nowMs)
  if (!hit) return null
  write(store, DETAIL_KEY, JSON.stringify(hit.entries))
  return hit
}

/** Rule 7: the item is gone from the marketplace, so its saved page goes on this successful refresh. */
export function dropCachedDetail(listingId: string, store: Store | null = defaultStore()): void {
  const before = loadEntries(store)
  const after = forgetDetail(before, listingId)
  if (after.length !== before.length) write(store, DETAIL_KEY, JSON.stringify(after))
}

/* ------------------------------ install queue ----------------------------- */

export function loadQueue(deviceId: string, store: Store | null = defaultStore()): QueuedInstall[] {
  const raw = store?.getItem(QUEUE_KEY)
  return raw ? deserializeQueue(raw, deviceId) : []
}

export function saveQueue(
  queue: readonly QueuedInstall[],
  deviceId: string,
  store: Store | null = defaultStore(),
): boolean {
  if (queue.length === 0) {
    try {
      store?.removeItem(QUEUE_KEY)
      return true
    } catch {
      return false
    }
  }
  return write(store, QUEUE_KEY, serializeQueue(queue, deviceId))
}

export function loadResults(store: Store | null = defaultStore()): InstallFlushResult[] {
  const parsed = readJson<InstallFlushResult[]>(store, RESULTS_KEY)
  return Array.isArray(parsed) ? parsed : []
}

export function saveResults(
  results: readonly InstallFlushResult[],
  store: Store | null = defaultStore(),
) {
  if (results.length === 0) {
    try {
      store?.removeItem(RESULTS_KEY)
    } catch {
      /* nothing to clear */
    }
    return
  }
  write(store, RESULTS_KEY, JSON.stringify(results))
}

/* --------------------------------- flush ---------------------------------- */

export interface FlushDeps {
  /** The item page, as `GET /api/marketplace?id=`. Throws with `.status` on an http answer. */
  getDetail: (id: string) => Promise<Record<string, unknown>>
  /** `POST /api/marketplace` with the install action. Throws with `.status` and `.code`. */
  install: (id: string) => Promise<unknown>
  sleep?: (ms: number) => Promise<void>
  deviceId: string
  store?: Store | null
  /** Called after each step so a screen can show the queue shrinking. */
  onProgress?: (queue: QueuedInstall[], results: InstallFlushResult[]) => void
}

interface HttpLike {
  status?: unknown
  code?: unknown
}

function outcomeOfError(error: unknown): StepOutcome {
  const e = (error ?? {}) as HttpLike
  const status = typeof e.status === 'number' ? e.status : null
  if (status === null) return { kind: 'retry' }
  return classifyInstallStatus(status, typeof e.code === 'string' ? e.code : null)
}

/** One queued item: check it still exists at the queued version, then install. */
async function runStep(item: QueuedInstall, deps: FlushDeps): Promise<StepOutcome> {
  let detail: Record<string, unknown>
  try {
    detail = await deps.getDetail(item.themeId)
  } catch (error) {
    const out = outcomeOfError(error)
    // The item page answered 4xx: it is gone or hidden. Say so instead of retrying forever.
    return out
  }
  if (detail.withdrawn === true) return { kind: 'failed', reason: 'unavailable' }
  const live = responseVersion(detail)
  if (live !== null && live !== item.version) return { kind: 'failed', reason: 'version' }
  const installed = detail.installed as { version?: unknown } | null | undefined
  if (installed && String(installed.version) === item.version) return { kind: 'already' }
  try {
    await deps.install(item.themeId)
    return { kind: 'installed' }
  } catch (error) {
    return outcomeOfError(error)
  }
}

/**
 * Flush the queue in order, one at a time, one second apart (rule 3). A dropped network leaves the rest
 * queued and stops. Returns what is left and the results of the whole run.
 */
export async function flushInstallQueue(deps: FlushDeps): Promise<{
  queue: QueuedInstall[]
  results: InstallFlushResult[]
}> {
  const store = deps.store === undefined ? defaultStore() : deps.store
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)))
  let queue = loadQueue(deps.deviceId, store)
  let all = loadResults(store)
  const ran: InstallFlushResult[] = []
  const plan = flushPlan(queue)
  let previousStart = 0
  for (const step of plan) {
    if (step.startAfterMs > previousStart) await sleep(FLUSH_GAP_MS)
    previousStart = step.startAfterMs
    // Read the stored queue again: the reader may have cancelled this item while an earlier one ran.
    queue = loadQueue(deps.deviceId, store)
    const item = queue.find((q) => q.themeId === step.themeId && q.version === step.version)
    if (!item) continue
    const outcome = await runStep(item, deps)
    // And again after the network calls, so a cancel made during them is not written back over.
    queue = loadQueue(deps.deviceId, store)
    if (!queue.some((q) => q.themeId === step.themeId && q.version === step.version)) continue
    const settled = settleStep(queue, step.themeId, step.version, outcome)
    queue = settled.queue
    if (settled.result) {
      ran.push(settled.result)
      all = mergeResults(all, [settled.result])
    }
    saveQueue(queue, deps.deviceId, store)
    saveResults(all, store)
    deps.onProgress?.(queue, all)
    if (settled.stop) break
  }
  return { queue, results: ran }
}

/* --------------------------- size and clearing (MKT-906) --------------------------- */

export interface CacheSizes {
  /** Saved item pages and the saved catalog page, in bytes. */
  savedPages: number
  /** Number of queued installs. They hold no files, so the byte count is not shown for them. */
  queuedInstalls: number
}

/** What the marketplace keeps on this device. Installed themes and the reader's own pages are never counted. */
export function cacheSizes(
  deviceId: string,
  catalogBytes: number,
  store: Store | null = defaultStore(),
): CacheSizes {
  const detail = loadEntries(store).reduce((sum, e) => sum + (e.byteSize || 0), 0)
  return {
    savedPages: detail + catalogBytes,
    queuedInstalls: loadQueue(deviceId, store).filter((q) => q.status === 'pending').length,
  }
}

/** Clear saved pages (the item pages here; the caller clears the catalog page with its own helper). */
export function clearSavedDetails(store: Store | null = defaultStore()): void {
  try {
    store?.removeItem(DETAIL_KEY)
  } catch {
    /* storage unavailable: nothing to clear */
  }
}

/** Cancel every queued install. Returns how many were cancelled. */
export function clearQueuedInstalls(
  deviceId: string,
  store: Store | null = defaultStore(),
): number {
  const n = loadQueue(deviceId, store).filter((q) => q.status === 'pending').length
  saveQueue([], deviceId, store)
  return n
}

/** A number in the reader's own digits for the panel's language, through the core formatter. */
export function formatCacheNumber(
  value: number,
  lang: 'en' | 'ar',
  options?: Intl.NumberFormatOptions,
): string {
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US'
  return formatNumber(value, locale, options, localeNumberingSystem(locale))
}

/** "12 KB" or "1.4 MB" in the reader's digits. Under 1 MB it says KB so a small cache does not read "0 MB". */
export function formatCacheBytes(bytes: number, lang: 'en' | 'ar'): string {
  const nf = { format: (n: number) => formatCacheNumber(n, lang, { maximumFractionDigits: 1 }) }
  const mb = 1024 * 1024
  if (bytes >= mb) return `${nf.format(bytes / mb)} ${lang === 'ar' ? 'م.ب' : 'MB'}`
  return `${nf.format(Math.max(bytes > 0 ? 1 : 0, Math.round(bytes / 1024)))} ${lang === 'ar' ? 'ك.ب' : 'KB'}`
}
