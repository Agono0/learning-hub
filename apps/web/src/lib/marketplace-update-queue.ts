/**
 * The update queue on this device (MKT-903). The rules live in
 * `@learning-hub/core/marketplace/offline-ops`; this file stores the queue, derives the candidates
 * from the catalog page the app already fetches, and runs the steps core decides. Per device and
 * never synced, like the install queue beside it.
 *
 * Rule 3's signal comes from the catalog, not from the counter: each listing carries its publisher's
 * `major`, and the response carries the major of each install beside its version. An entry is major
 * when those two differ, which is `queuedUpdate`'s decision, never this file's. A catalog that says
 * nothing about majors reads as 1 on both sides, so an update is not major by default.
 */
import {
  MAX_QUEUED_UPDATES,
  dropRemovedTargets,
  enqueueUpdate,
  queuedUpdate,
  rollbackClearsUpdate,
  updateApplyPlan,
  type ApplyPlan,
  type QueuedUpdate,
} from '@learning-hub/core/marketplace/offline-ops'

const UPDATES_KEY = 'lh.marketplace.updateq.v1'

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

function write(store: Store | null, key: string, text: string): boolean {
  try {
    if (!store) return false
    store.setItem(key, text)
    return true
  } catch {
    return false
  }
}

/** What the catalog page says, as far as the queue cares about it. */
export interface CatalogSnapshot {
  items: Array<{ id: string; version: number; major?: number }>
  installs: Record<string, number>
  /** The major of each installed listing; a missing entry reads as the first major. */
  installMajors?: Record<string, number>
}

export function loadUpdates(store: Store | null = defaultStore()): QueuedUpdate[] {
  const parsed = readJson<QueuedUpdate[]>(store, UPDATES_KEY)
  if (!Array.isArray(parsed)) return []
  return parsed.filter(
    (item) =>
      item &&
      typeof item.themeId === 'string' &&
      typeof item.fromVersion === 'string' &&
      typeof item.toVersion === 'string' &&
      typeof item.queuedAt === 'string',
  )
}

export function saveUpdates(
  queue: readonly QueuedUpdate[],
  store: Store | null = defaultStore(),
): boolean {
  if (queue.length === 0) {
    try {
      store?.removeItem(UPDATES_KEY)
      return true
    } catch {
      return false
    }
  }
  return write(store, UPDATES_KEY, JSON.stringify(queue.slice(0, MAX_QUEUED_UPDATES)))
}

/** Rule 1: one entry per installed theme whose published version is newer than the installed one. */
export function updateCandidates(
  snapshot: CatalogSnapshot,
  nowMs: number = Date.now(),
): QueuedUpdate[] {
  const byId = new Map(snapshot.items.map((item) => [item.id, item]))
  const majors = snapshot.installMajors ?? {}
  const queuedAt = new Date(nowMs).toISOString()
  const out: QueuedUpdate[] = []
  for (const [themeId, installedVersion] of Object.entries(snapshot.installs ?? {})) {
    const published = byId.get(themeId)
    if (!published || published.version <= installedVersion) continue
    out.push(
      queuedUpdate({
        themeId,
        fromVersion: String(installedVersion),
        toVersion: String(published.version),
        installedMajor: majors[themeId],
        targetMajor: published.major,
        queuedAt,
      }),
    )
  }
  return out
}

/** Rules 1 and 7: put every candidate in the queue; the cap and the drop order are core's. */
export function queueFromCatalog(
  snapshot: CatalogSnapshot,
  store: Store | null = defaultStore(),
  nowMs: number = Date.now(),
): QueuedUpdate[] {
  let queue = loadUpdates(store)
  for (const candidate of updateCandidates(snapshot, nowMs)) {
    queue = enqueueUpdate(queue, candidate).queue
  }
  saveUpdates(queue, store)
  return queue
}

/**
 * Rule 4: an entry whose target version is no longer published leaves the queue. A theme that is
 * gone from the catalog, or whose version no longer matches the entry, counts as removed.
 */
export function pruneRemoved(
  queue: readonly QueuedUpdate[],
  snapshot: CatalogSnapshot,
): { queue: QueuedUpdate[]; dropped: QueuedUpdate[] } {
  const published = new Map(snapshot.items.map((item) => [item.id, item.version]))
  const removed = queue
    .filter((item) => String(published.get(item.themeId) ?? '') !== item.toVersion)
    .map((item) => ({ themeId: item.themeId, version: item.toVersion }))
  const result = dropRemovedTargets(queue, removed)
  return { queue: result.queue, dropped: queue.filter((item) => !result.queue.includes(item)) }
}

/** Rules 2, 3, 5 and 8: what may apply now, and what waits for the person or the connection. */
export function planUpdates(
  queue: readonly QueuedUpdate[],
  options: { online: boolean; editedThemeIds: readonly string[] },
): ApplyPlan {
  return updateApplyPlan(queue, {
    online: options.online,
    editedThemeIds: options.editedThemeIds,
  })
}

/** One entry leaves the queue because it was applied. */
export function markApplied(
  queue: readonly QueuedUpdate[],
  themeId: string,
  toVersion: string,
): QueuedUpdate[] {
  return queue.filter((item) => !(item.themeId === themeId && item.toVersion === toVersion))
}

/** One entry leaves the queue because the person skipped it. */
export function skipUpdate(
  queue: readonly QueuedUpdate[],
  themeId: string,
  toVersion: string,
): QueuedUpdate[] {
  return markApplied(queue, themeId, toVersion)
}

/** Rule 6: a rollback clears any queued update for that theme. */
export function clearQueuedUpdate(
  themeId: string,
  store: Store | null = defaultStore(),
): QueuedUpdate[] {
  const next = rollbackClearsUpdate(loadUpdates(store), themeId)
  saveUpdates(next, store)
  return next
}
