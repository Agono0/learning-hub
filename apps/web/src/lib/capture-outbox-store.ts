/**
 * Device storage for the offline capture outbox (spec 17.65 SWK-002).
 *
 * A localStorage-backed `OutboxStore` for the pure rules in `@learning-hub/core/capture`. Items are
 * written before any request is made, so a crash or an offline moment keeps them. Items are tagged
 * with the account they were made under; this app has one local account per device, so the id is the
 * fixed `local` until accounts are scoped per sign-in. Reading a broken or foreign value gives an
 * empty queue and never throws.
 */
import {
  blockedState,
  drainOutbox,
  type OutboxItem,
  type OutboxStore,
  type SendOutcome,
} from '@learning-hub/core/capture'
import { apiSend, HubApiError } from '@/lib/transport'
import { writeDeviceStorage } from '@/lib/device-storage'

const KEY = 'lh.capture.outbox.v1'

/** The account id items are tagged with on this device. */
export const OUTBOX_ACCOUNT = 'local'

function read(): OutboxItem[] {
  if (typeof window === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(parsed)
      ? (parsed as OutboxItem[]).filter(
          (i) => typeof i?.clientId === 'string' && typeof i?.path === 'string',
        )
      : []
  } catch {
    return []
  }
}

function write(items: OutboxItem[]): boolean {
  return writeDeviceStorage(KEY, JSON.stringify(items))
}

/** Where an outbox store reads and writes. Injected so a failed write can be tested. */
export interface OutboxBackend {
  read(): OutboxItem[]
  write(items: OutboxItem[]): boolean
}

/**
 * An outbox store over one backend. A write that does not land is not silent (CRL-005, spec 17.08):
 * the device can be full or its storage blocked, `writeDeviceStorage` returns false rather than
 * throwing, and before this the item was simply gone while the screen said "saved". The item is now
 * held in memory for the life of the page and reported as `blocked_storage`, so the surface can say
 * it is held and not saved. It does not survive a reload: the copy on screen is the only copy, and
 * the notice says so.
 */
export interface HeldCapture {
  item: OutboxItem
  state: 'blocked_storage'
  textKept: true
}

export function createOutboxStore(backend: OutboxBackend) {
  const held = new Map<string, HeldCapture>()
  return {
    async list() {
      return backend.read().sort((a, b) => a.queuedAt - b.queuedAt)
    },
    async put(item: OutboxItem) {
      const rest = backend.read().filter((i) => i.clientId !== item.clientId)
      const written = backend.write([...rest, item])
      const landed = written && backend.read().some((i) => i.clientId === item.clientId)
      if (landed) {
        held.delete(item.clientId)
        return
      }
      held.set(item.clientId, { item, ...blockedState() })
    },
    async remove(clientId: string) {
      backend.write(backend.read().filter((i) => i.clientId !== clientId))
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

/** The outbox store backed by this browser's localStorage. */
export const localOutboxStore = createOutboxStore({ read, write })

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

/** Drains the device outbox once. Safe to call from focus, online and timer events. */
export function drainLocalOutbox() {
  return drainOutbox(localOutboxStore, OUTBOX_ACCOUNT, sendOne)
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
