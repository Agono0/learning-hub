/**
 * Learning HUB: capture limits, drafts, the share handoff and the retry
 * budget (QCP-004, QCP-010, SHR-003, SHR-010). A limit never discards text.
 */

export const BURST_PER_MINUTE = 30
export const DAILY_LIMIT = 2000
export const DAILY_WARN_RATIO = 0.8
export const LOW_STORAGE_BYTES = 200 * 1024 * 1024

export type CaptureGate =
  | { ok: true; warn: boolean; textOnly: boolean }
  | { ok: false; reason: 'burst' | 'daily'; keepText: true }

/**
 * Burst is per device and daily is per account. The 31st item in a minute
 * waits and keeps its text. Under 200 MB free, capture allows text only.
 */
export function captureGate(input: {
  lastMinuteCount: number
  todayCount: number
  freeBytes: number
}): CaptureGate {
  if (input.todayCount >= DAILY_LIMIT) return { ok: false, reason: 'daily', keepText: true }
  if (input.lastMinuteCount >= BURST_PER_MINUTE)
    return { ok: false, reason: 'burst', keepText: true }
  return {
    ok: true,
    warn: input.todayCount + 1 >= DAILY_LIMIT * DAILY_WARN_RATIO,
    textOnly: input.freeBytes < LOW_STORAGE_BYTES,
  }
}

export const DRAFT_WRITE_MS = 500
export const DRAFT_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000

export interface Draft {
  text: string
  savedAt: number
}

/** The draft is written at most every 500 ms while typing. */
export function shouldWriteDraft(lastWriteAt: number | null, nowMs: number): boolean {
  return lastWriteAt === null || nowMs - lastWriteAt >= DRAFT_WRITE_MS
}

/** A restored draft is offered, never auto-saved. Older than 7 days it is dropped silently. */
export function restoreDraft(
  draft: Draft | null,
  nowMs: number,
): { offer: Draft | null; dropped: boolean } {
  if (!draft || draft.text.length === 0) return { offer: null, dropped: false }
  if (nowMs - draft.savedAt > DRAFT_MAX_AGE_MS) return { offer: null, dropped: true }
  return { offer: draft, dropped: false }
}

/** Only one draft per device. A restore that happens twice in a row keeps the newer text. */
export function keepNewer(a: Draft | null, b: Draft | null): Draft | null {
  if (!a) return b
  if (!b) return a
  return b.savedAt >= a.savedAt ? b : a
}

export const HANDOFF_MAX_ITEMS = 10
export const HANDOFF_MAX_BYTES = 20 * 1024 * 1024

export interface HandoffItem {
  id: string
  bytes: number
  addedAt: number
  /** A payload too large for the container is held by reference to a temp file. */
  byReference?: boolean
}

/**
 * The shared container holds at most 10 items and 20 MB. Older items are
 * dropped with a count shown on the next open. A payload larger than the
 * container is saved by reference, so it counts one item and no bytes.
 */
export function addToHandoff(
  items: readonly HandoffItem[],
  incoming: { id: string; bytes: number; addedAt: number },
): { items: HandoffItem[]; dropped: number } {
  const next: HandoffItem[] = [
    ...items,
    incoming.bytes > HANDOFF_MAX_BYTES
      ? { id: incoming.id, bytes: 0, addedAt: incoming.addedAt, byReference: true }
      : { ...incoming },
  ]
  let dropped = 0
  const total = () => next.reduce((n, i) => n + i.bytes, 0)
  while (next.length > 1 && (next.length > HANDOFF_MAX_ITEMS || total() > HANDOFF_MAX_BYTES)) {
    next.shift()
    dropped += 1
  }
  return { items: next, dropped }
}

/** The main app reads in order and clears. A failed handoff keeps the payload for one more launch. */
export function drainOnLaunch(
  items: readonly HandoffItem[],
  failedIds: ReadonlySet<string>,
  retriedBefore: ReadonlySet<string>,
): {
  process: string[]
  keep: string[]
  discard: string[]
} {
  const process = items.map((i) => i.id)
  const keep = items.filter((i) => failedIds.has(i.id) && !retriedBefore.has(i.id)).map((i) => i.id)
  const discard = items
    .filter((i) => failedIds.has(i.id) && retriedBefore.has(i.id))
    .map((i) => i.id)
  return { process, keep, discard }
}

export const RETRY_DELAYS_MS = [2_000, 8_000, 30_000] as const
export const FAILED_PAYLOAD_TTL_MS = 7 * 24 * 60 * 60 * 1000

export type RetryDecision =
  | { action: 'retry'; delayMs: number }
  | { action: 'mark-failed'; reason: string }
  | { action: 'explain-only'; reason: 'too-large' }

/** Three automatic retries, then `failed` with the reason. A size failure is explained, not retried. */
export function nextRetry(
  attempt: number,
  failure: 'network' | 'too-large' | 'other',
  reason: string,
): RetryDecision {
  if (failure === 'too-large') return { action: 'explain-only', reason: 'too-large' }
  const delay = RETRY_DELAYS_MS[attempt]
  return delay === undefined
    ? { action: 'mark-failed', reason }
    : { action: 'retry', delayMs: delay }
}

export function failedPayloadExpired(failedAt: number, nowMs: number): boolean {
  return nowMs - failedAt >= FAILED_PAYLOAD_TTL_MS
}

/** A manual retry never duplicates an item that already saved. */
export function manualRetryAllowed(alreadySaved: boolean): boolean {
  return !alreadySaved
}
