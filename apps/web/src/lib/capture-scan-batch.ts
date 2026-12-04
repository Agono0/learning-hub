/**
 * A scan batch through the capture outbox (CAP-16, spec 17.05 OCR-001, CRL-001).
 *
 * Each page is queued as its own outbox item before anything is sent, with a key made from the scan
 * session and the page, and its image as a second item that follows it. Then the outbox drains. A
 * failure leaves the pages that did not go in the outbox, in order, and the same batch queued again
 * adds nothing: the keys are the same, so the outbox and the server both answer with what is there.
 */
import {
  enqueueCapture,
  type OutboxItem,
  type OutboxStore,
  type SendOutcome,
} from '@learning-hub/core/capture'
import {
  batchLine,
  scanClientId,
  scanImageClientId,
  type ScanPageState,
} from '@learning-hub/core/capture/camera-scan'
import { drainOutboxDurably, OUTBOX_ACCOUNT } from '@/lib/capture-outbox-store'
import { apiSend, HubApiError } from '@/lib/transport'

export const CAPTURE_PATH = '/api/hud/capture'
export const ATTACHMENT_PATH = '/api/capture/attachments'

export interface ScanBatchPage {
  id: string
  text: string
  /** The photo, as base64 with its type. Absent when the page has none to keep. */
  image?: { mimeType: string; dataBase64: string }
}

type Store = Pick<OutboxStore, 'list' | 'put' | 'remove'>
type Post = (path: string, body: object) => Promise<unknown>

const defaultPost: Post = (path, body) => apiSend(path, 'POST', body)

/** Queues every page, capture first and its image after it. Items already queued are kept as they are. */
export async function queueScanBatch(
  store: Store,
  sessionId: string,
  pages: ScanBatchPage[],
  now = Date.now(),
): Promise<{ ok: true } | { ok: false; reason: 'full' }> {
  let tick = 0
  for (const page of pages) {
    const clientId = scanClientId(sessionId, page.id)
    const queued = await enqueueCapture(store as OutboxStore, {
      clientId,
      accountId: OUTBOX_ACCOUNT,
      path: CAPTURE_PATH,
      body: { text: page.text, kind: 'scan', surface: 'scan' },
      now: now + tick++,
    })
    if (!queued.ok) return queued
    if (page.image) {
      const image = await enqueueCapture(store as OutboxStore, {
        clientId: scanImageClientId(sessionId, page.id),
        accountId: OUTBOX_ACCOUNT,
        path: ATTACHMENT_PATH,
        body: {
          captureClientId: clientId,
          mimeType: page.image.mimeType,
          dataBase64: page.image.dataBase64,
        },
        now: now + tick++,
      })
      if (!image.ok) return image
    }
  }
  return { ok: true }
}

/**
 * Sends the queue once. An image waits while its capture is still queued (it retries, it is not
 * refused); a 4xx the retry cannot fix parks the item, and offline or a 5xx leaves it waiting.
 */
export async function drainScanBatch(store: Store, post: Post = defaultPost) {
  return drainOutboxDurably(
    store,
    OUTBOX_ACCOUNT,
    async (item: OutboxItem): Promise<SendOutcome> => {
      const body = item.body as { captureClientId?: string }
      if (item.path === ATTACHMENT_PATH && body.captureClientId) {
        const waiting = (await store.list()).some((i) => i.clientId === body.captureClientId)
        if (waiting) return 'retry'
      }
      try {
        await post(item.path, { ...(item.body as object), clientId: item.clientId })
        return 'sent'
      } catch (e) {
        if (
          e instanceof HubApiError &&
          e.status >= 400 &&
          e.status < 500 &&
          e.status !== 408 &&
          e.status !== 429
        )
          return 'failed'
        return 'retry'
      }
    },
  )
}

/** Each page's state from what is left in the outbox: gone is saved, parked is failed, else queued. */
export async function scanBatchStates(
  store: Store,
  sessionId: string,
  pages: ScanBatchPage[],
): Promise<ScanPageState[]> {
  const left = await store.list()
  return pages.map((page) => {
    const item = left.find((i) => i.clientId === scanClientId(sessionId, page.id))
    if (!item) return 'saved'
    return item.state === 'failed' ? 'failed' : 'queued'
  })
}

/** Queue, drain and report in one call: the batch line and the page states. */
export async function sendScanBatch(
  store: Store,
  sessionId: string,
  pages: ScanBatchPage[],
  post: Post = defaultPost,
  now = Date.now(),
) {
  const queued = await queueScanBatch(store, sessionId, pages, now)
  if (!queued.ok) return { ok: false as const, reason: queued.reason }
  await drainScanBatch(store, post)
  const states = await scanBatchStates(store, sessionId, pages)
  return { ok: true as const, states, line: batchLine(states) }
}
