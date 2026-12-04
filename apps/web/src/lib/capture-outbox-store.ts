/**
 * Device storage for the offline capture outbox (spec 17.65 SWK-002, 17.06 CAP-004).
 *
 * An IndexedDB-backed `OutboxStore` (see `capture-outbox-idb.ts`) for the pure rules in
 * `@learning-hub/core/capture`. Items are written before any request is made, so a crash or an
 * offline moment keeps them. Items are tagged with the account they were made under; this app has
 * one local account per device, so the id is the fixed `local` until accounts are scoped per
 * sign-in. localStorage is only the fallback for a browser with no IndexedDB. Reading a broken or
 * foreign value gives an empty queue and never throws.
 */
import {
  blockedState,
  outboxDrainOrder,
  outboxAfterFailure,
  type DrainResult,
  type OutboxItem,
  type OutboxStore,
  type SendOutcome,
} from '@learning-hub/core/capture'
import { apiSend, HubApiError } from '@/lib/transport'
import {
  createIdbRowBackend,
  type OutboxRowBackend,
  type StoredOutboxItem,
} from '@/lib/capture-outbox-idb'

/** The account id items are tagged with on this device. */
export const OUTBOX_ACCOUNT = 'local'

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
 * An outbox store over one backend. A write that does not land is not silent (CRL-005, spec 17.08):
 * the device can be full or its storage blocked, the backend reports false rather than throwing,
 * and before this the item was simply gone while the screen said "saved". The item is now held in
 * memory for the life of the page and reported as `blocked_storage`, so the surface can say it is
 * held and not saved. It does not survive a reload: the copy on screen is the only copy, and the
 * notice says so. A put is only trusted when the row reads back.
 */
export interface HeldCapture {
  item: OutboxItem
  state: 'blocked_storage'
  textKept: true
}

function createHeldStore(rows: OutboxRowBackend) {
  const held = new Map<string, HeldCapture>()
  return {
    async list(): Promise<OutboxItem[]> {
      return rows.list()
    },
    async put(item: OutboxItem) {
      const written = await rows.put(item)
      const landed = written && (await rows.list()).some((i) => i.clientId === item.clientId)
      if (landed) {
        held.delete(item.clientId)
        return
      }
      held.set(item.clientId, { item, ...blockedState() })
    },
    async remove(clientId: string) {
      await rows.remove(clientId)
      held.delete(clientId)
    },
    /** Items the device refused to store, kept so the text is not lost while the page is open. */
    held(): HeldCapture[] {
      return [...held.values()]
    },
    isHeld(clientId: string): boolean {
      return held.has(clientId)
    },
  }
}

/** The same public store as before over a whole-array synchronous backend (tests, a plain object). */
export function createOutboxStore(backend: OutboxBackend) {
  return createHeldStore(rowsOver(backend))
}

/** A store over a row backend: IndexedDB on the device, any fake in a test. */
export function createDurableOutboxStore(rows: OutboxRowBackend) {
  return createHeldStore(rows)
}

/** The outbox store backed by this browser's IndexedDB (localStorage only when there is none). */
export const localOutboxStore = createDurableOutboxStore(createIdbRowBackend())

/** Captures this device refused to store. The page says held, not saved, while these exist. */
export function heldCaptures(): HeldCapture[] {
  return localOutboxStore.held()
}

/** Sends one queued capture. A 4xx the retry cannot fix is `failed`; offline and 5xx retry. */
async function sendOne(item: OutboxItem): Promise<SendOutcome> {
  try {
    await apiSend(item.path, 'POST', { ...(item.body as object), clientId: item.clientId })
    return 'sent'
  } catch (e) {
    if (
      e instanceof HubApiError &&
      e.status >= 400 &&
      e.status < 500 &&
      e.status !== 408 &&
      e.status !== 429
    ) {
      return 'failed'
    }
    return 'retry'
  }
}

/**
 * Drains an outbox once, in `nextItem` order (spec 17.06 rule 2): the oldest first, and an item
 * that needs no network ahead of one that does. A `retry` goes through `recordDurableFailure`: the
 * row waits again with one more try, and at the fifth it is parked as `failed` with its reason
 * until the person retries it. A 4xx the retry cannot fix parks at once. A row left `sending` by a
 * crash is sent again with the same client id, so the server stores it once. Rows of another
 * account are left alone. Each row is visited once per drain.
 */
export async function drainOutboxDurably(
  store: Pick<OutboxStore, 'list' | 'put' | 'remove'>,
  accountId: string,
  send: (item: OutboxItem) => Promise<SendOutcome>,
): Promise<DrainResult> {
  const result: DrainResult = { sent: 0, retry: 0, failed: 0, skippedOtherAccount: 0 }
  const all = (await store.list()) as StoredOutboxItem[]
  const mine = all.filter((i) => i.accountId === accountId)
  result.skippedOtherAccount = all.length - mine.length
  for (const item of outboxDrainOrder(mine)) {
    await store.put({ ...item, state: 'sending' })
    let outcome: SendOutcome
    try {
      outcome = await send(item)
    } catch {
      outcome = 'retry'
    }
    if (outcome === 'sent') {
      await store.remove(item.clientId)
      result.sent += 1
    } else if (outcome === 'failed') {
      await store.put({
        ...item,
        state: 'failed',
        tries: item.tries + 1,
        lastReason: 'rejected',
      } as OutboxItem)
      result.failed += 1
    } else {
      const { item: next, parked } = outboxAfterFailure(item, 'offline_or_server_error')
      await store.put(next)
      if (parked) result.failed += 1
      else result.retry += 1
    }
  }
  return result
}

let draining: Promise<DrainResult> | null = null

/** Drains the device outbox once. Safe to call from focus, online and timer events. */
export function drainLocalOutbox(): Promise<DrainResult> {
  // One drain at a time: a focus event and the timer firing together would send a row twice.
  if (draining) return draining
  draining = drainOutboxDurably(localOutboxStore, OUTBOX_ACCOUNT, sendOne).finally(() => {
    draining = null
  })
  return draining
}

/** Asks the service worker to delete the caches it owns. Resolves false when there is no worker. */
export async function clearOfflineCaches(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false
  const reg = await navigator.serviceWorker.getRegistration()
  const worker = reg?.active
  if (!worker) return false
  return new Promise<boolean>((resolve) => {
    const channel = new MessageChannel()
    channel.port1.onmessage = () => resolve(true)
    worker.postMessage({ type: 'lh-clear-caches' }, [channel.port2])
    setTimeout(() => resolve(false), 4000)
  })
}
