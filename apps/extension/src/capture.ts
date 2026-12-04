/**
 * Context-menu capture — pure request builders + a transport-agnostic sender.
 *
 * Kept free of `chrome.*` so it can be unit-tested in Node. The service worker
 * supplies `fetch` and the candidate base URLs (native loopback bridge first,
 * then the local web dev server).
 */
import { selectionFront } from '@learning-hub/core/capture/selection'

import { normalizeCaptureUrl, pickClipUrl } from '@learning-hub/core/capture'
import { drainBudget, orderedQueue, recordFailure } from '@learning-hub/core/capture/queue-order'
import { staleQueuePrompt } from '@learning-hub/core/capture/reconcile'
import { markPrivate, syncPrivateItem } from '@learning-hub/core/capture/access/private-context'

/** Max characters of a selection we turn into a card front (avoid giant cards). */
export const MAX_CARD_FRONT = 1000

export interface CaptureRequest {
  path: string
  body: unknown
}

/** Candidate backends, in priority order: native loopback, then web dev server. */
export function captureEndpoints(
  loopbackPort: number,
  appOrigin: string = 'http://localhost:3000',
): string[] {
  return [`http://127.0.0.1:${loopbackPort}`, appOrigin]
}

/**
 * Builds the `/api/reading/ingest` request for "Save to Reader".
 * Returns null for non-http(s) targets (chrome://, file://…), which the
 * ingest handler would reject anyway.
 */
export function buildReaderIngest(
  targetUrl: string | undefined,
  title: string | undefined,
): CaptureRequest | null {
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) return null
  const cleanTitle = title?.trim().slice(0, 300)
  return {
    path: '/api/reading/ingest',
    body: { mode: 'url', url: targetUrl, ...(cleanTitle ? { title: cleanTitle } : {}) },
  }
}

/**
 * Builds the `/api/cards` request for "Create Flashcard from selection".
 * Returns null when the selection is blank.
 */
export function buildCardCreate(
  selection: string | undefined,
  deckId: number,
  sourceUrl: string | undefined,
  selectionHtml?: string | null,
): CaptureRequest | null {
  // A table or a code block is built from the selected HTML, so the card front keeps its lines and
  // columns; everything else takes the collapsed, 1000-character plain-text path.
  const { front, hasStructure } = selectionFront(selection, selectionHtml)
  if (!front) return null
  const source = sourceUrl ?? null
  return {
    path: '/api/cards',
    body: {
      deckId,
      type: 'basic',
      content: { basic: { front, back: source ? `Source: ${source}` : 'Captured from the web' } },
      tags: ['browser-captured'],
      source,
      // TXD-002 rule 9: the capture says whether the front came from structure. The column that
      // stores it is a later migration; the request carries it from today.
      ...(hasStructure ? { has_structure: true } : {}),
    },
  }
}

/** Picks the deck for captured cards: the first deck the backend lists. */
export function pickDeckId(payload: unknown): number | null {
  const decks = (payload as { decks?: Array<{ id?: unknown }> } | null)?.decks
  if (!Array.isArray(decks)) return null
  for (const d of decks) {
    if (typeof d?.id === 'number' && d.id > 0) return d.id
  }
  return null
}

type FetchLike = (url: string, init?: RequestInit) => Promise<Response>

/**
 * The header that names this extension's version on every request (spec 17.8 CRL-003 rule 1).
 *
 * The server accepts the previous two minor versions and answers 426 with the minimum for anything
 * older, so the version has to travel with the request rather than be guessed from the payload.
 */
export function versionHeaders(version: string): Record<string, string> {
  return { 'x-extension-version': version }
}

/**
 * Tries each base URL until one answers 2xx. Returns the base that succeeded
 * (so follow-up calls hit the same backend) or null if none did.
 */
export async function sendToFirst(
  fetchFn: FetchLike,
  bases: string[],
  req: CaptureRequest,
  headers: Record<string, string> = {},
): Promise<{ base: string; res: Response } | null> {
  for (const base of basesForRequest(bases, req)) {
    try {
      const res = await fetchFn(`${base}${req.path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(req.body),
      })
      if (res.ok) return { base, res }
    } catch {
      // backend not reachable — try the next one
    }
  }
  return null
}

/** Finds the first reachable backend that has at least one deck. */
export async function resolveDeck(
  fetchFn: FetchLike,
  bases: string[],
): Promise<{ base: string; deckId: number } | null> {
  for (const base of bases) {
    try {
      const res = await fetchFn(`${base}/api/decks`)
      if (!res.ok) continue
      const deckId = pickDeckId(await res.json())
      if (deckId) return { base, deckId }
    } catch {
      // try next
    }
  }
  return null
}

/** Longest text a page clip keeps, in characters (matches the share intake limit). */
export const MAX_CLIP_TEXT = 20_000
/** Clips kept in the offline queue; the oldest is never dropped, the newest is refused. */
export const MAX_CLIP_QUEUE = 100

/**
 * Builds the quick capture request for "Clip to Inbox". The selection becomes the text; with no
 * selection the page title (or address) is the text so the clip is still a bookmark. The saved
 * address has tracking parameters removed and may use the page's canonical link when it is on the
 * same site. Returns null for non-web pages. `clientId` is the idempotency key for queued retries.
 */
export function buildClipCapture(input: {
  selection?: string
  pageUrl?: string
  title?: string
  canonical?: string | null
  clientId?: string
  /** CAP-27: the tab was in a private window. The payload carries the mark; the server stores it. */
  incognito?: boolean
}): (CaptureRequest & { clientId?: string }) | null {
  const url = input.pageUrl ? pickClipUrl(input.pageUrl, input.canonical) : null
  if (!url) return null
  const title = input.title?.replace(/\s+/g, ' ').trim().slice(0, 300) ?? ''
  const selection = input.selection?.trim().slice(0, MAX_CLIP_TEXT) ?? ''
  const text = selection || title || url
  const mark = markPrivate({ incognito: input.incognito === true })
  return {
    path: '/api/hud/capture',
    clientId: input.clientId,
    body: {
      text,
      sourceUrl: url,
      ...(title ? { sourceTitle: title } : {}),
      tags: selection ? ['web-clip', 'selection'] : ['web-clip'],
      ...(mark.privateContext ? { privateContext: true } : {}),
    },
  }
}

/**
 * CAP-25 and CAP-27: "Save page". A normal tab goes to the reader as before. A private window has no
 * reader item to mark, so it becomes an inbox clip that carries the private mark instead of an
 * unmarked reader save.
 */
export function buildSavePage(input: {
  url?: string
  title?: string
  incognito?: boolean
  clientId?: string
}): (CaptureRequest & { clientId?: string }) | null {
  if (input.incognito === true) {
    return buildClipCapture({
      pageUrl: input.url,
      title: input.title,
      clientId: input.clientId,
      incognito: true,
    })
  }
  return buildReaderIngest(input.url, input.title)
}

/** True for a payload the extension marked as coming from a private window. */
export function isPrivateRequest(req: CaptureRequest): boolean {
  return (req.body as { privateContext?: unknown } | null)?.privateContext === true
}

/** A base that is this machine: the native loopback bridge or the local dev server. */
export function isLoopbackBase(base: string): boolean {
  try {
    return ['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname)
  } catch {
    return false
  }
}

/**
 * CAP-27 rule 7: a private marked item is not sent past this device. Sync refuses it through
 * `syncPrivateItem`, so only a loopback base is a candidate, and a request with none of them left
 * stays queued with the message that says why.
 */
export function basesForRequest(bases: string[], req: CaptureRequest): string[] {
  if (!isPrivateRequest(req) || syncPrivateItem(true).allowed) return bases
  return bases.filter(isLoopbackBase)
}

export interface QueuedClip {
  clientId: string
  req: CaptureRequest
  queuedAt: number
  /** Failed sends that counted against this clip (CRL-007). Absent on clips queued before this. */
  attempts?: number
  /** Set at the fifth counted failure: the clip stays stored, the queue moves past it. */
  parked?: boolean
  /** The HTTP status of the last counted failure. */
  code?: string
}

/**
 * Why a send did not land. `offline` and `unavailable` say nothing about the clip, so they never
 * count toward parking; `refused` is the server answering no to this clip.
 */
export type SendOutcome =
  | { kind: 'sent'; base: string; res: Response }
  | { kind: 'refused'; status: number }
  | { kind: 'unavailable' }
  | { kind: 'offline' }

export async function sendOutcome(
  fetchFn: FetchLike,
  bases: string[],
  req: CaptureRequest,
  headers: Record<string, string> = {},
): Promise<SendOutcome> {
  let refused: number | null = null
  let answered = false
  for (const base of basesForRequest(bases, req)) {
    try {
      const res = await fetchFn(`${base}${req.path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...headers },
        body: JSON.stringify(req.body),
      })
      if (res.ok) return { kind: 'sent', base, res }
      answered = true
      // 408 and 429 ask for a later try; any other 4xx will not change on retry.
      if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
        refused = res.status
      }
    } catch {
      // backend not reachable, try the next one
    }
  }
  if (refused !== null) return { kind: 'refused', status: refused }
  return answered ? { kind: 'unavailable' } : { kind: 'offline' }
}

/** Adds a clip to the offline queue, or refuses it when the queue is full or it is already there. */
export function enqueueClip(
  queue: QueuedClip[],
  clip: QueuedClip,
): { queue: QueuedClip[]; added: boolean; full: boolean } {
  if (queue.some((q) => q.clientId === clip.clientId)) return { queue, added: false, full: false }
  if (queue.length >= MAX_CLIP_QUEUE) return { queue, added: false, full: true }
  return { queue: [...queue, clip], added: true, full: false }
}

/**
 * Sends queued clips oldest first. A clip that reaches a backend leaves the queue; one that does
 * not stays for the next alarm. Stops at the first miss so an offline browser makes one attempt.
 */
export async function drainClipQueue(
  fetchFn: FetchLike,
  bases: string[],
  queue: QueuedClip[],
  headers: Record<string, string> = {},
  options: { now?: number; confirmStale?: boolean } = {},
): Promise<QueuedClip[]> {
  const now = options.now ?? Date.now()
  // CRL-008 rule 5: a clip queued more than 90 days ago waits for the person, it is not sent by the
  // alarm and it is not dropped.
  const isHeld = (clip: QueuedClip) =>
    options.confirmStale !== true && staleQueuePrompt(clip.queuedAt, now).asks
  // CRL-007: oldest first, a parked clip last, at most twenty sends per drain.
  const entries = queue.map((clip, position) => ({
    id: clip.clientId,
    position,
    attempts: clip.attempts ?? 0,
    parked: clip.parked === true,
    code: clip.code ?? null,
  }))
  const byId = new Map(queue.map((clip) => [clip.clientId, clip]))
  const order = orderedQueue(entries).filter(
    (entry) => !entry.parked && !isHeld(byId.get(entry.id) as QueuedClip),
  )
  const sentIds = new Set<string>()
  const failed = new Map<string, QueuedClip>()
  let budget = drainBudget(0).allowed
  for (const entry of order) {
    if (budget === 0) break
    const clip = byId.get(entry.id) as QueuedClip
    const outcome = await sendOutcome(fetchFn, bases, clip.req, headers)
    budget -= 1
    if (outcome.kind === 'sent') {
      sentIds.add(clip.clientId)
    } else if (outcome.kind === 'refused') {
      // This clip is the problem, so count it and keep going with the ones behind it.
      const next = recordFailure(entry, String(outcome.status))
      failed.set(clip.clientId, {
        ...clip,
        attempts: next.attempts,
        parked: next.parked,
        code: next.code ?? undefined,
      })
    } else {
      // No backend, or one that is down: nothing here says the clip is bad, so stop and retry later.
      break
    }
  }
  return queue
    .filter((clip) => !sentIds.has(clip.clientId))
    .map((clip) => failed.get(clip.clientId) ?? clip)
}

/** How many queued clips are waiting for the person because they are over 90 days old. */
export function staleClipCount(queue: readonly QueuedClip[], now: number): number {
  return queue.filter((clip) => staleQueuePrompt(clip.queuedAt, now).asks).length
}

/** True when the address is one a clip may be saved for. */
export function isClippable(url: string | undefined): boolean {
  return !!url && normalizeCaptureUrl(url) !== null
}
