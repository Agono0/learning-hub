/**
 * Device storage for the offline capture outbox (spec 17.65 SWK-002, 17.06 CAP-004).
 *
 * An IndexedDB-backed `OutboxStore` (see `capture-outbox-idb.ts`) for the pure rules in
 * `@learning-hub/core/capture`. Items are written before any request is made, so a crash or an
 * offline moment keeps them. Items are tagged with the account they were made under. The
 * signed-in principal's id is passed in from the page (`setOutboxScope`), and the fixed `local`
 * stays only as the anonymous-device fallback, so a capture one account queued offline never
 * drains under the next account (CAP-007). A guest session's rows are marked on the row and
 * removed on sign-out. localStorage is only the fallback for a browser with no IndexedDB.
 * Reading a broken or foreign value gives an empty queue and never throws.
 */
import {
  blockedState,
  guardCapture,
  outboxItemMark,
  retriesWhenFree,
  outboxDrainOrder,
  outboxAfterFailure,
  type DrainResult,
  type OutboxItem,
  type OutboxStore,
  type SendOutcome,
  type SessionKind,
} from '@learning-hub/core/capture'
import { apiSend, HubApiError } from '@/lib/transport'
import {
  createIdbRowBackend,
  LEGACY_OUTBOX_KEY,
  type OutboxRowBackend,
  type StoredOutboxItem,
} from '@/lib/capture-outbox-idb'
import { shareRetryDueAt } from '@/lib/share-retry-schedule'

/**
 * The two retry rules the retired `core/capture/retry.ts` owned, back in the drain where their
 * caller lives (S22): a server's Retry-After sets the next attempt time instead of the fixed
 * backoff, and the drain pauses while the page has been hidden for more than a minute.
 */

/** A page hidden longer than this pauses the drain until it is visible or online again. */
export const DRAIN_HIDDEN_PAUSE_MS = 60_000

/** True while the drain should wait: the page has been hidden for more than a minute. */
export function drainPausedWhileHidden(hiddenSince: number | null, now: number): boolean {
  return hiddenSince !== null && now - hiddenSince > DRAIN_HIDDEN_PAUSE_MS
}

/** The next attempt time a server's Retry-After sets, or null when it sent none. */
export function retryAfterAttemptAt(retryAfterMs: number | undefined, now: number): number | null {
  return typeof retryAfterMs === 'number' && Number.isFinite(retryAfterMs) && retryAfterMs > 0
    ? now + retryAfterMs
    : null
}

/** Next-attempt times a server's Retry-After set, keyed by client id. They beat the share schedule. */
const retryAfterDue = new Map<string, number>()

/** Records the server's Retry-After as the row's next attempt time. */
export function noteRetryAfter(
  clientId: string,
  retryAfterMs: number | undefined,
  now: number,
): void {
  const at = retryAfterAttemptAt(retryAfterMs, now)
  if (at !== null) retryAfterDue.set(clientId, at)
}

/**
 * When this page went hidden, or null while it is visible. Becoming visible or the online event
 * starts the drain again, so a background tab does not spend attempts.
 */
let pageHiddenSince: number | null = null
if (typeof document !== 'undefined') {
  pageHiddenSince = document.hidden ? Date.now() : null
  document.addEventListener('visibilitychange', () => {
    pageHiddenSince = document.hidden ? Date.now() : null
  })
}

/**
 * The anonymous-device account id: the fallback when nobody is signed in. `local` is only this
 * fallback; a signed-in page tags items with the principal's id through `setOutboxScope`.
 */
export const OUTBOX_ACCOUNT = 'local'

/** An outbox row as the page keeps it: the stored row plus the session mark it was made under. */
export type ScopedOutboxItem = StoredOutboxItem & { sessionMark?: 'guest' | null }

/**
 * The session the capture screens are running under. `accountId` is the signed-in principal's id
 * (the same id `requirePrincipal` resolves server-side), passed in from the page rather than read
 * from a global, so a test can drive two accounts through one store.
 */
export interface OutboxScope {
  accountId: string
  session: SessionKind
}

let scope: OutboxScope | null = null

/** Sets the session scope on sign-in (and clears it with `null` on sign-out). */
export function setOutboxScope(next: OutboxScope | null): void {
  scope = next
}

/** The account items are tagged with now: the signed-in principal's, or the anonymous fallback. */
export function currentOutboxAccount(): string {
  return scope?.accountId ?? OUTBOX_ACCOUNT
}

/**
 * Applies the session scope to a row being written. The signed-in account replaces the fallback
 * tag (a caller that names a real account keeps it, so a test drives two accounts), and a guest
 * session's mark is stamped on the row. A mark already on the row is never stripped.
 */
function scoped(item: OutboxItem): ScopedOutboxItem {
  const accountId =
    scope !== null && item.accountId === OUTBOX_ACCOUNT ? scope.accountId : item.accountId
  const next: ScopedOutboxItem = { ...item, accountId }
  const mark =
    (item as ScopedOutboxItem).sessionMark ??
    outboxItemMark(scope?.session ?? 'account').sessionMark
  if (mark) next.sessionMark = mark
  return next
}

/**
 * Where an outbox store reads and writes, whole-array and synchronous. Kept so a failed write can be
 * tested with a plain object; the device store itself uses the row backend in `capture-outbox-idb`.
 */
export interface OutboxBackend {
  read(): OutboxItem[]
  write(items: OutboxItem[]): boolean
}

function rowsOver(backend: OutboxBackend): OutboxRowBackend {
  return {
    async list() {
      return backend.read().sort((a, b) => a.queuedAt - b.queuedAt)
    },
    async put(item) {
      const rest = backend.read().filter((i) => i.clientId !== item.clientId)
      return backend.write([...rest, item])
    },
    async remove(clientId) {
      backend.write(backend.read().filter((i) => i.clientId !== clientId))
    },
  }
}

/**
 * A capture the device refused to store (CRL-005, spec 17.08). The text is kept and the record
 * carries both numbers the surface prints: what the capture needed and what the device had free
 * after the offline cache was cleared, plus how much that clear gave back.
 */
export interface HeldCapture {
  item: OutboxItem
  state: 'blocked_storage'
  textKept: true
  neededBytes: number
  availableBytes: number
  freedBytes: number
}

/** What the guard reads from the device. Injected so a test can fill or empty the device. */
export interface StorageEnv {
  /** Free bytes (quota minus usage), or null when the browser cannot say. Unknown means proceed. */
  freeBytes(): Promise<number | null>
  /** Bytes the worker's caches hold, 0 when there is no worker. */
  cacheBytes(): Promise<number>
  /** Clears the worker's caches; the bytes freed, or null when there is no worker. */
  clearCaches(): Promise<number | null>
}

/** The browser's own answer: `navigator.storage.estimate()` and the service worker. */
const deviceStorageEnv: StorageEnv = {
  async freeBytes() {
    try {
      const e = await navigator.storage?.estimate?.()
      if (typeof e?.quota !== 'number' || typeof e.usage !== 'number') return null
      return Math.max(0, e.quota - e.usage)
    } catch {
      return null
    }
  },
  cacheBytes: () => askWorker('lh-cache-bytes').then((r) => r?.bytes ?? 0),
  clearCaches: () => clearOfflineCaches(),
}

/**
 * An outbox store over one row backend. A write that does not land is not silent. Before a write
 * the guard (`guardCapture`) compares what the row needs with what the device has: when it does not
 * fit, the worker's caches are cleared and the guard runs once more. A row that still does not fit,
 * or a write that fails anyway, is held with both numbers and the text kept, and `retryHeld` writes
 * it again once there is room. A put is only trusted when the row reads back.
 */
function createHeldStore(rows: OutboxRowBackend, env: StorageEnv = deviceStorageEnv) {
  const held = new Map<string, HeldCapture>()
  const freed = new Map<string, number>()
  const listeners = new Set<() => void>()
  /**
   * Surfaces that read this store. More than one does: the share sheet writes the outbox and the
   * share page's "Waiting to send" panel lists it, so a row the sheet queued used to stay invisible
   * to the panel until it remounted, and the page said "Nothing is waiting" over a row the store
   * held. Every surface reads the store through this instead of its own mount-time snapshot.
   */
  const changeListeners = new Set<() => void>()
  let hydrated: Promise<void> | null = null

  function notify(): void {
    for (const listener of listeners) {
      try {
        listener()
      } catch {
        // A listener that throws is the surface's problem, not the store's.
      }
    }
  }

  /** Any change a surface can see: a row written, sent or removed, or a held row appearing. */
  function notifyChange(): void {
    for (const listener of changeListeners) {
      try {
        listener()
      } catch {
        // Same: a listener that throws is the surface's problem, not the store's.
      }
    }
    notify()
  }

  /**
   * Loads the held rows this device kept from an earlier page (CAP-1). Runs once, on the first use
   * of the store. A backend that cannot keep them (the localStorage fallback, and the plain-object
   * backend the tests drive) leaves the list empty, which is the honest answer: the row was held
   * because that storage refused it.
   */
  function hydrate(): Promise<void> {
    if (hydrated !== null) return hydrated
    hydrated = (async () => {
      if (rows.listHeld === undefined) return
      try {
        const kept = await rows.listHeld()
        for (const row of kept) {
          held.set(row.clientId, {
            item: row.item,
            state: row.state,
            textKept: row.textKept,
            neededBytes: row.neededBytes,
            availableBytes: row.availableBytes,
            freedBytes: row.freedBytes,
          })
        }
        if (kept.length > 0) notifyChange()
      } catch {
        // A held row that cannot be read is not a reason to fail the page.
      }
    })()
    return hydrated
  }

  function hold(item: OutboxItem, neededBytes: number, availableBytes: number, freedBytes: number) {
    const record: HeldCapture = {
      item,
      ...blockedState(),
      neededBytes,
      availableBytes,
      freedBytes,
    }
    held.set(item.clientId, record)
    // The row outlives the page: the device keeps it, so a reload still says held, not saved.
    const keeping = rows.putHeld?.({ clientId: item.clientId, ...record })
    if (keeping !== undefined) void keeping.catch(() => {})
    notifyChange()
  }

  async function put(item: OutboxItem): Promise<void> {
    const row = scoped(item)
    const neededBytes = JSON.stringify(row).length
    let free = await env.freeBytes()
    let freedBytes = 0
    if (free !== null) {
      const first = guardCapture({
        neededBytes,
        availableBytes: free,
        cacheBytes: await env.cacheBytes(),
      })
      if (first.outcome !== 'ok') {
        freedBytes = (await env.clearCaches()) ?? 0
        free = await env.freeBytes()
        const second = guardCapture({
          neededBytes,
          availableBytes: free ?? first.availableBytes,
          cacheBytes: 0,
        })
        if (second.outcome === 'refused') {
          hold(row, neededBytes, second.availableBytes, freedBytes)
          return
        }
      }
    }
    const written = await rows.put(row)
    const landed = written && (await rows.list()).some((i) => i.clientId === row.clientId)
    if (landed) {
      held.delete(row.clientId)
      if (freedBytes > 0) freed.set(row.clientId, freedBytes)
      const dropped = rows.removeHeld?.(row.clientId)
      if (dropped !== undefined) void dropped.catch(() => {})
      notifyChange()
      return
    }
    hold(row, neededBytes, free ?? 0, freedBytes)
  }

  /**
   * Writes a held row again. Without `manual` it waits for the free-space floor (`retriesWhenFree`,
   * CRL-005 rule 4); a person pressing Retry skips the floor, and the guard still checks the fit.
   * True when the row is now stored.
   */
  async function retryHeld(clientId: string, opts: { manual?: boolean } = {}): Promise<boolean> {
    const h = held.get(clientId)
    if (!h) return false
    const free = await env.freeBytes()
    if (free !== null && !opts.manual && !retriesWhenFree(free)) return false
    held.delete(clientId)
    await put(h.item)
    return !held.has(clientId)
  }

  // The kept rows load at once, so a page that opens the queue panel has them by the first read.
  void hydrate()

  return {
    async list(): Promise<OutboxItem[]> {
      return rows.list()
    },
    put,
    async remove(clientId: string) {
      await rows.remove(clientId)
      held.delete(clientId)
      freed.delete(clientId)
      const dropped = rows.removeHeld?.(clientId)
      if (dropped !== undefined) void dropped.catch(() => {})
      notifyChange()
    },
    /** Items the device refused to store: the page says held, not saved, while these exist. */
    held(): HeldCapture[] {
      return [...held.values()]
    },
    /** Resolves once the held rows kept from an earlier page are loaded. */
    whenHeldReady: hydrate,
    /** Told when the held list changes, including when the kept rows arrive after a reload. */
    onHeldChange(listener: () => void): () => void {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    /**
     * Told when anything in the store changes: a row queued, sent, removed or held, including a
     * write another surface made. Returns the unsubscribe.
     */
    onChange(listener: () => void): () => void {
      changeListeners.add(listener)
      return () => {
        changeListeners.delete(listener)
      }
    },
    isHeld(clientId: string): boolean {
      return held.has(clientId)
    },
    /** Bytes of offline cache cleared to make this row fit, 0 when none was. */
    freedFor(clientId: string): number {
      return freed.get(clientId) ?? 0
    },
    retryHeld,
    /** The automatic retry: every held row whose device is above the floor. Returns rows stored. */
    async retryAllHeld(): Promise<number> {
      // A row kept from an earlier page is retried in this pass too, not only the ones held now.
      await hydrate()
      let n = 0
      for (const id of [...held.keys()]) if (await retryHeld(id)) n += 1
      return n
    },
  }
}

/** The same public store as before over a whole-array synchronous backend (tests, a plain object). */
export function createOutboxStore(backend: OutboxBackend, env?: StorageEnv) {
  return createHeldStore(rowsOver(backend), env)
}

/** A store over a row backend: IndexedDB on the device, any fake in a test. */
export function createDurableOutboxStore(rows: OutboxRowBackend, env?: StorageEnv) {
  return createHeldStore(rows, env)
}

/** The outbox store backed by this browser's IndexedDB (localStorage only when there is none). */
export const localOutboxStore = createDurableOutboxStore(createIdbRowBackend())

/** Captures this device refused to store. The page says held, not saved, while these exist. */
/**
 * Why a row's last send failed, keyed by client id, so the row can say it in plain words: `too_large`
 * when the server refused the size, `rejected` for any other 4xx the retry cannot fix. Cleared as
 * soon as a send gets past that point.
 */
const failureReasons = new Map<string, string>()

/**
 * A row the server accepted onto its own queue (CAP-8). The local copy stays on the device, because the
 * server row only points at it (`device:<clientId>`), but the drain no longer sends it: the server line
 * owns its retries now, and the console shows it as server-held. A person's Retry clears the mark.
 */
export type HandedOffItem = StoredOutboxItem & { serverQueued?: boolean }

/** The `bodyRef` a server row carries for a capture whose body is still on the device. */
function deviceBodyRef(clientId: string): string {
  return `device:${clientId}`
}

/**
 * Client ids whose last send failed in a way the server saw: a 5xx. Offline and a 4xx the retry cannot
 * fix are not here, so a capture that never reached the server never becomes a server row.
 */
const serverSaw = new Set<string>()

/** The attachment route (CAP-11): it answers 409 until the capture it belongs to is stored. */
const ATTACHMENT_ROUTE = '/api/capture/attachments'

/** Client ids whose last send got that 409: the row waits and the attempt does not count. */
const waitingOnCapture = new Set<string>()

/** Puts one outbox row on the server queue. True only when the server accepted it. Never throws. */
async function handOffToServer(item: OutboxItem): Promise<boolean> {
  try {
    await apiSend('/api/capture/queue', 'POST', {
      clientId: item.clientId,
      path: item.path,
      bodyRef: deviceBodyRef(item.clientId),
    })
    return true
  } catch {
    return false
  }
}

/** Sends one queued capture. A 4xx the retry cannot fix is `failed`; offline and 5xx retry. */
async function sendOne(item: OutboxItem): Promise<SendOutcome> {
  try {
    await apiSend(item.path, 'POST', { ...(item.body as object), clientId: item.clientId })
    failureReasons.delete(item.clientId)
    serverSaw.delete(item.clientId)
    waitingOnCapture.delete(item.clientId)
    retryAfterDue.delete(item.clientId)
    return 'sent'
  } catch (e) {
    if (item.path === ATTACHMENT_ROUTE && e instanceof HubApiError && e.status === 409) {
      // Its capture is not stored yet: a wait, not a failure.
      waitingOnCapture.add(item.clientId)
      return 'retry'
    }
    if (e instanceof HubApiError && (e.status === 429 || e.status === 503)) {
      // A Retry-After sets the next attempt time instead of the fixed backoff.
      noteRetryAfter(item.clientId, e.retryAfterMs, Date.now())
    }
    if (
      e instanceof HubApiError &&
      e.status >= 400 &&
      e.status < 500 &&
      e.status !== 408 &&
      e.status !== 429
    ) {
      failureReasons.set(item.clientId, e.status === 413 ? 'too_large' : 'rejected')
      serverSaw.delete(item.clientId)
      return 'failed'
    }
    failureReasons.delete(item.clientId)
    if (e instanceof HubApiError && e.status >= 500) serverSaw.add(item.clientId)
    else serverSaw.delete(item.clientId)
    return 'retry'
  }
}

/**
 * A row the drain gave up on, reported so the surface can say it once (CAP-24). `failed` is a 4xx the
 * retry cannot fix; `parked` is the fifth failed try. The reason is the same word the row carries.
 */
export interface DrainOutcomeEvent {
  item: OutboxItem
  outcome: 'failed' | 'parked'
  reason: string
}

/** Options for one drain: the CAP-8 hand-off and the CAP-12 retry wait. */
export interface DrainOptions {
  /** Client ids a person asked to retry now; they skip the share retry wait. */
  force?: ReadonlySet<string>
  /** When a row's next automatic attempt is due (ms), or null. Defaults to the share retry schedule. */
  dueAt?: (clientId: string) => number | null
  now?: () => number
  /** Puts a row on the server queue; true when the server accepted it. */
  handOff?: (item: OutboxItem) => Promise<boolean>
  /** When this page went hidden, or null while visible. Hidden over a minute pauses the drain. */
  hiddenSince?: number | null
  /**
   * Told once per row the drain gave up on. Fire-and-forget: a notice is not worth slowing a drain
   * for, and a notifier that throws must not change what the drain reports.
   */
  onOutcome?: (event: DrainOutcomeEvent) => void | Promise<void>
}

/**
 * Drains an outbox once, in `nextItem` order (spec 17.06 rule 2): the oldest first, and an item
 * that needs no network ahead of one that does. A `retry` goes through `recordDurableFailure`: the
 * row waits again with one more try, and at the fifth it is parked as `failed` with its reason
 * until the person retries it. A 4xx the retry cannot fix parks at once. A row left `sending` by a
 * crash is sent again with the same client id, so the server stores it once. Rows of another
 * account are left alone. Each row is visited once per drain.
 *
 * Three rules from CAP-8 and CAP-12. A row the server already holds (`serverQueued`) is not sent from
 * here. A row whose share retry is not due yet (`dueAt`, read from the schedule) waits for its turn, so
 * no drain goes faster than the 2, 8 and 30 second budget; a row in `force` is a person's Retry and goes
 * now. And when a send fails in a way the server saw, `handOff` puts the row on the server queue and,
 * once the server accepted it, the row is marked and stops retrying locally.
 */
/** Reports one given-up row without letting the notifier change the drain. */
function reportOutcome(opts: DrainOptions, event: DrainOutcomeEvent): void {
  if (opts.onOutcome === undefined) return
  try {
    void Promise.resolve(opts.onOutcome(event)).catch(() => {})
  } catch {
    // A notifier that throws synchronously is still not the drain's problem.
  }
}

export async function drainOutboxDurably(
  store: Pick<OutboxStore, 'list' | 'put' | 'remove'>,
  accountId: string,
  send: (item: OutboxItem) => Promise<SendOutcome>,
  opts: DrainOptions = {},
): Promise<DrainResult> {
  const dueAt = opts.dueAt ?? ((id: string) => retryAfterDue.get(id) ?? shareRetryDueAt(id))
  const clock = opts.now ?? Date.now
  const result: DrainResult = { sent: 0, retry: 0, failed: 0, skippedOtherAccount: 0 }
  // A page hidden for more than a minute pauses the drain; nothing is sent and nothing is marked.
  if (drainPausedWhileHidden(opts.hiddenSince ?? null, clock())) return result
  const all = (await store.list()) as StoredOutboxItem[]
  const mine = all.filter((i) => i.accountId === accountId)
  result.skippedOtherAccount = all.length - mine.length
  const ready = mine.filter((i) => (i as HandedOffItem).serverQueued !== true)
  const stillHere = new Set(all.map((i) => i.clientId))
  for (const item of outboxDrainOrder(ready)) {
    // An attachment waits while its capture's own row is still in the outbox (CAP-11).
    if (item.path === ATTACHMENT_ROUTE) {
      const parent = (item.body as { captureClientId?: unknown } | null)?.captureClientId
      if (typeof parent === 'string' && stillHere.has(parent)) continue
    }
    if (opts.force?.has(item.clientId) !== true) {
      const due = dueAt(item.clientId)
      if (due !== null && due > clock()) continue
    }
    await store.put({ ...item, state: 'sending' })
    let outcome: SendOutcome
    try {
      outcome = await send(item)
    } catch {
      outcome = 'retry'
    }
    if (outcome === 'sent') {
      await store.remove(item.clientId)
      // The row is gone, so an attachment queued behind it may go in this same pass.
      stillHere.delete(item.clientId)
      result.sent += 1
    } else if (outcome === 'failed') {
      const reason = failureReasons.get(item.clientId) ?? 'rejected'
      await store.put({
        ...item,
        state: 'failed',
        tries: item.tries + 1,
        lastReason: reason,
      } as OutboxItem)
      reportOutcome(opts, { item, outcome: 'failed', reason })
      result.failed += 1
    } else if (waitingOnCapture.delete(item.clientId)) {
      // A 409 from the attachments route: keep the row waiting with its tries as they were.
      await store.put({ ...item, state: 'waiting' } as OutboxItem)
    } else {
      const { item: next, parked } = outboxAfterFailure(item, 'offline_or_server_error')
      await store.put(next)
      if (serverSaw.has(item.clientId) && opts.handOff !== undefined) {
        serverSaw.delete(item.clientId)
        if (await opts.handOff(next)) {
          await store.put({ ...next, serverQueued: true } as OutboxItem)
        }
      }
      if (parked) {
        result.failed += 1
        reportOutcome(opts, {
          item: next,
          outcome: 'parked',
          reason: (next as { lastReason?: string }).lastReason ?? 'offline_or_server_error',
        })
      } else result.retry += 1
    }
  }
  return result
}

/**
 * Announces one failed capture through `capture-notify`, which applies the rules (once per item, never
 * on success) and the notification centre's gate. A dynamic import keeps this module and the notifier
 * out of a static cycle: the notifier's payload builder imports this module for the outbox account.
 */
async function announceFailedCapture(event: DrainOutcomeEvent): Promise<void> {
  const { notifyCaptureOutcome } = await import('@/lib/capture-notify')
  await notifyCaptureOutcome({
    kind: 'failure',
    itemId: event.item.clientId,
    reason: event.reason,
  })
}

let draining: Promise<DrainResult> | null = null

/**
 * Drains the device outbox once for one account, the signed-in one by default. Rows of any other
 * account are left alone, so a drain on sign-in sends only the new account's queue. Safe to call
 * from focus, online and timer events.
 */
export function drainLocalOutbox(
  accountId: string = currentOutboxAccount(),
  opts: { force?: ReadonlySet<string>; onOutcome?: DrainOptions['onOutcome'] } = {},
): Promise<DrainResult> {
  // One drain at a time: a focus event and the timer firing together would send a row twice.
  if (draining) return draining
  // A held row goes back to the device first when there is room again, so it is sent this round.
  draining = localOutboxStore
    .retryAllHeld()
    .catch(() => 0)
    .then(() =>
      drainOutboxDurably(localOutboxStore, accountId, sendOne, {
        force: opts.force,
        handOff: handOffToServer,
        hiddenSince: pageHiddenSince,
        // A row the drain gave up on is announced once (CAP-24). Imported inside the function rather
        // than at the top because the notifier's payload builder reads this module back.
        onOutcome: opts.onOutcome ?? announceFailedCapture,
      }),
    )
    .finally(() => {
      draining = null
    })
  return draining
}

/** One message to the active service worker; its reply, or null when there is none in 4 s. */
async function askWorker(type: string): Promise<{ bytes?: number } | null> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null
  const reg = await navigator.serviceWorker.getRegistration()
  const worker = reg?.active
  if (!worker) return null
  return new Promise((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = (e: MessageEvent) => resolve((e.data ?? {}) as { bytes?: number })
    worker.postMessage({ type }, [channel.port2])
    setTimeout(() => resolve(null), 4000)
  })
}

/**
 * Asks the service worker to delete the caches it owns. Resolves the bytes freed (0 when the caches
 * were empty or the worker is an older one that does not report a size), or null when there is no
 * worker to ask.
 */
export async function clearOfflineCaches(): Promise<number | null> {
  const reply = await askWorker('lh-clear-caches')
  return reply === null ? null : Math.max(0, reply.bytes ?? 0)
}

/**
 * The localStorage capture keys a sign-out removes (CAP-007): the legacy outbox value and the
 * clipper's three. `clearOriginStorage()` would take the whole origin; sign-out takes exactly
 * these plus the account's outbox rows.
 */
export const CAPTURE_SIGNOUT_KEYS: readonly string[] = [
  LEGACY_OUTBOX_KEY,
  'lh.clip.queue.v1',
  'lh.clip.uploads.v1',
  'lh.clip.saved.v1',
]

/**
 * The scan history key for one account (CAP-15). The format has to match `scanHistoryKey` in
 * `scan-history.ts`; it is written here because that module imports this one, so importing it back
 * would be a cycle.
 */
function scanHistoryKeyFor(accountId: string): string {
  return `lh.capture.scan-history.v1:${accountId}`
}

/** What a sign-out removed from the capture stores, named so the screen can say it. */
export interface CaptureSignOutRemoval {
  /** The localStorage keys removed, one name each. */
  keys: string[]
  /** The outbox rows removed: the account's own and every guest-marked row. */
  rows: ScopedOutboxItem[]
}

/** The slice of the outbox store a sign-out needs. */
export interface OutboxSignOutStore {
  list(): Promise<OutboxItem[]>
  remove(clientId: string): Promise<void>
}

/**
 * Sign-out for the capture stores (CAP-007): deletes the four capture keys and removes the signing
 * out account's outbox rows plus every guest-marked row, whoever queued it. Another account's rows
 * stay on the device untouched. A blocked localStorage removal is skipped, not thrown; what was
 * removed is what the report names.
 */
export async function removeAccountCaptures(
  store: OutboxSignOutStore = localOutboxStore,
  accountId: string = currentOutboxAccount(),
): Promise<CaptureSignOutRemoval> {
  const keys: string[] = []
  if (typeof window !== 'undefined') {
    for (const key of [...CAPTURE_SIGNOUT_KEYS, scanHistoryKeyFor(accountId)]) {
      try {
        if (window.localStorage.getItem(key) !== null) {
          window.localStorage.removeItem(key)
          keys.push(key)
        }
      } catch {
        // Storage refused this key: what was removed is what is reported.
      }
    }
  }
  const rows = (await store.list()) as ScopedOutboxItem[]
  const removed: ScopedOutboxItem[] = []
  for (const row of rows) {
    if (row.accountId === accountId || row.sessionMark === 'guest') {
      await store.remove(row.clientId)
      removed.push(row)
    }
  }
  return { keys, rows: removed }
}
