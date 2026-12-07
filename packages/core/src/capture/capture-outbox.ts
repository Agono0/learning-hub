/**
 * Offline capture outbox (spec 17.65 SWK-002).
 *
 * Pure queue rules over an injected store, so the web page (IndexedDB) and the tests (an in-memory
 * map) drive the same code. A capture made offline is written here first with a client id, shown as
 * waiting to send, and sent once when the page is online. The same client id is sent each try so a
 * crash mid send cannot create two captures.
 */

/**
 * Items kept at most; the next one is refused with the `full` reason and a message, never dropped
 * silently. Rows are one IndexedDB record each, so the cap is a promise about the queue's length,
 * not about a single JSON string's size.
 */
export const OUTBOX_MAX_ITEMS = 1000
/** Queue drain cadence in ms while the page is open and online. */
export const OUTBOX_DRAIN_MS = 30_000

export interface OutboxItem {
  clientId: string
  /** Account the item was made under. Items never go out under another account. */
  accountId: string
  path: string
  body: unknown
  queuedAt: number
  tries: number
  state: 'waiting' | 'sending' | 'failed'
  /**
   * Why the last attempt failed, as a code the console turns into plain words (CST-007). Null or
   * absent when nothing has failed yet, and cleared when an item goes back to waiting.
   */
  code?: string | null
}

/** The minimal storage the outbox needs. */
export interface OutboxStore {
  list(): Promise<OutboxItem[]>
  put(item: OutboxItem): Promise<void>
  remove(clientId: string): Promise<void>
}

/** In-memory store for tests and for pages without IndexedDB. */
export function memoryOutboxStore(): OutboxStore {
  const map = new Map<string, OutboxItem>()
  return {
    async list() {
      return [...map.values()].sort((a, b) => a.queuedAt - b.queuedAt)
    },
    async put(item) {
      map.set(item.clientId, { ...item })
    },
    async remove(clientId) {
      map.delete(clientId)
    },
  }
}

export type OutboxEnqueueResult = { ok: true; item: OutboxItem } | { ok: false; reason: 'full' }

/** Adds a capture. The item past `OUTBOX_MAX_ITEMS` is refused and everything already queued stays. */
export async function enqueueCapture(
  store: OutboxStore,
  input: { clientId: string; accountId: string; path: string; body: unknown; now: number },
): Promise<OutboxEnqueueResult> {
  const items = await store.list()
  if (items.some((i) => i.clientId === input.clientId)) {
    return { ok: true, item: items.find((i) => i.clientId === input.clientId) as OutboxItem }
  }
  if (items.length >= OUTBOX_MAX_ITEMS) return { ok: false, reason: 'full' }
  const item: OutboxItem = {
    clientId: input.clientId,
    accountId: input.accountId,
    path: input.path,
    body: input.body,
    queuedAt: input.now,
    tries: 0,
    state: 'waiting',
  }
  await store.put(item)
  return { ok: true, item }
}

/**
 * What a send attempt did. `failed` is a failure with no code to show; `{ failed: code }` is the
 * same outcome with the reason a row can say in plain words.
 */
export type SendOutcome = 'sent' | 'retry' | 'failed' | { failed: string }

export interface DrainResult {
  sent: number
  retry: number
  failed: number
  skippedOtherAccount: number
}

/**
 * Sends queued items oldest first for one account. `send` returns `sent` (remove it), `retry`
 * (keep it waiting) or `failed` (keep it, mark failed until the user retries). An item left in the
 * `sending` state by a crash is sent again with the same client id, so the server stores it once.
 * Items of another account are left alone.
 */
export async function drainOutbox(
  store: OutboxStore,
  accountId: string,
  send: (item: OutboxItem) => Promise<SendOutcome>,
): Promise<DrainResult> {
  const result: DrainResult = { sent: 0, retry: 0, failed: 0, skippedOtherAccount: 0 }
  for (const item of await store.list()) {
    if (item.accountId !== accountId) {
      result.skippedOtherAccount += 1
      continue
    }
    if (item.state === 'failed') continue
    await store.put({ ...item, state: 'sending', tries: item.tries + 1 })
    let outcome: SendOutcome
    try {
      outcome = await send(item)
    } catch {
      outcome = 'retry'
    }
    if (outcome === 'sent') {
      await store.remove(item.clientId)
      result.sent += 1
    } else if (outcome === 'failed' || typeof outcome === 'object') {
      const code = typeof outcome === 'object' ? outcome.failed : (item.code ?? null)
      await store.put({ ...item, state: 'failed', tries: item.tries + 1, code })
      result.failed += 1
    } else {
      await store.put({ ...item, state: 'waiting', tries: item.tries + 1, code: null })
      result.retry += 1
    }
  }
  return result
}

/** Puts every failed item of the account back to waiting (Retry all). */
export async function retryFailed(store: OutboxStore, accountId: string): Promise<number> {
  let n = 0
  for (const item of await store.list()) {
    if (item.accountId === accountId && item.state === 'failed') {
      await store.put({ ...item, state: 'waiting', tries: 0, code: null })
      n += 1
    }
  }
  return n
}
