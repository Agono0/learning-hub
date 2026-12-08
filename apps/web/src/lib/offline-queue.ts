import { HubApiError } from './transport'

/**
 * A bounded, persistent queue for writes made while the server is unreachable.
 *
 * The alternative was to refuse every write offline, which loses work the user already
 * did; the other alternative was to pretend the write succeeded, which is worse. This
 * keeps the operation, says so in the UI, and replays it in order once the server
 * answers again.
 *
 * Two rules keep it honest:
 * - A 4xx is permanent. Replaying a request the server has already rejected would retry
 *   it forever, so it is dropped and reported, not retried.
 * - A network failure stops the flush. Continuing past it would send later operations
 *   before earlier ones, and order matters for edits to the same record.
 */
export interface QueuedWrite {
  id: string
  path: string
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Milliseconds since epoch, so a stale entry can be aged out rather than replayed blindly. */
  createdAt: number
  attempts: number
  /** Earliest time this entry may be retried, after a failure. Absent means "now". */
  nextAttemptAt?: number
  /** Short human label for the pending list ("saved card", "recorded trial"). */
  label?: string
}

export interface QueueStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const OFFLINE_QUEUE_KEY = 'lh.offline-queue.v1'
/**
 * Where the queue keeps a short record of what it had to drop.
 *
 * Without it a full queue loses the oldest edit and the person is still told it was queued, which
 * is the failure a local-first app cannot have: the work is gone and nothing said so (#5036). The
 * record holds what was dropped, never the body, because the body is what is gone.
 */
const OFFLINE_DROPPED_KEY = 'lh.offline-queue.dropped.v1'
/** The list is a report, not a history: the newest twenty are enough to say what went. */
export const MAX_DROPPED_KEPT = 20
/** Enough to cover a commute; small enough that a full queue is still a usable list. */
export const MAX_QUEUED_WRITES = 50
/** A write older than this is not replayed blind: the record it edits may be gone. */
export const MAX_QUEUE_AGE_MS = 7 * 24 * 60 * 60 * 1000
/**
 * Backoff for a replayed write that keeps failing.
 *
 * A flush runs whenever the app thinks the server is back, and a flapping connection can
 * make that happen every few seconds. Retrying the same head on every flush hammers a
 * server that is already struggling, so a failed entry waits before its next attempt.
 * The cap is short: this is a queue of the user's own edits, not a background job.
 */
/** A queue of user edits is small; if it is not, something is wrong and the oldest goes. */
export const MAX_QUEUE_BYTES = 512 * 1024
export const RETRY_BACKOFF_BASE_MS = 2_000
export const RETRY_BACKOFF_CAP_MS = 60_000

export function retryBackoffMs(attempts: number): number {
  const exponent = Math.max(0, Math.min(attempts, 8))
  return Math.min(RETRY_BACKOFF_CAP_MS, RETRY_BACKOFF_BASE_MS * 2 ** exponent)
}

export interface EnqueueInput {
  path: string
  method: QueuedWrite['method']
  body?: unknown
  label?: string
}

function defaultStorage(): QueueStorage | null {
  if (typeof window === 'undefined' || !window.localStorage) return null
  return window.localStorage
}

function isQueuedWrite(value: unknown): value is QueuedWrite {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    typeof v.path === 'string' &&
    typeof v.method === 'string' &&
    typeof v.createdAt === 'number' &&
    typeof v.attempts === 'number' &&
    (v.nextAttemptAt === undefined || typeof v.nextAttemptAt === 'number')
  )
}

export function loadQueue(storage: QueueStorage | null = defaultStorage()): QueuedWrite[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(OFFLINE_QUEUE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isQueuedWrite)
  } catch {
    // A corrupt queue must not take the app down with it; it is reported as empty.
    return []
  }
}

export function saveQueue(
  entries: QueuedWrite[],
  storage: QueueStorage | null = defaultStorage(),
): void {
  if (!storage) return
  try {
    storage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(entries))
  } catch {
    // Quota or private mode: the queue stays in memory for this session only.
  }
}

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `q-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/** Rough size of one entry as it will be stored, for the byte cap. */
export function entryBytes(entry: QueuedWrite): number {
  try {
    return JSON.stringify(entry).length
  } catch {
    return 0
  }
}

function queueBytes(entries: QueuedWrite[]): number {
  return entries.reduce((total, entry) => total + entryBytes(entry), 0)
}

export type DroppedReason = 'writes' | 'bytes' | 'expired'

/** A write the queue could not keep. The body is not stored: this says what was lost. */
export interface DroppedWrite {
  id: string
  path: string
  method: QueuedWrite['method']
  label?: string
  createdAt: number
  droppedAt: number
  reason: DroppedReason
}

function isDroppedWrite(value: unknown): value is DroppedWrite {
  if (!value || typeof value !== 'object') return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    typeof v.path === 'string' &&
    typeof v.method === 'string' &&
    typeof v.createdAt === 'number' &&
    typeof v.droppedAt === 'number' &&
    (v.reason === 'writes' || v.reason === 'bytes' || v.reason === 'expired')
  )
}

/** What the queue had to drop, newest last. Empty when nothing has been lost. */
export function loadDropped(storage: QueueStorage | null = defaultStorage()): DroppedWrite[] {
  if (!storage) return []
  try {
    const raw = storage.getItem(OFFLINE_DROPPED_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(isDroppedWrite)
  } catch {
    return []
  }
}

function saveDropped(
  entries: DroppedWrite[],
  storage: QueueStorage | null = defaultStorage(),
): void {
  if (!storage) return
  try {
    storage.setItem(OFFLINE_DROPPED_KEY, JSON.stringify(entries))
  } catch {
    /* quota or private mode: the queue's own cap already limited the loss */
  }
}

/**
 * Records what the queue had to drop, and announces it the way any other queue change is announced
 * so a settings list reading `loadDropped()` re-reads instead of showing yesterday's answer.
 */
export function recordDropped(
  entries: QueuedWrite[],
  reason: DroppedReason,
  storage: QueueStorage | null = defaultStorage(),
  now: number = Date.now(),
): void {
  if (entries.length === 0) return
  const recorded: DroppedWrite[] = entries.map((entry) => ({
    id: entry.id,
    path: entry.path,
    method: entry.method,
    label: entry.label,
    createdAt: entry.createdAt,
    droppedAt: now,
    reason,
  }))
  saveDropped([...loadDropped(storage), ...recorded].slice(-MAX_DROPPED_KEPT), storage)
  announceQueueChange()
}

/** Clears the report. The dropped work is already gone; this only forgets the list. */
export function clearDropped(storage: QueueStorage | null = defaultStorage()): void {
  if (!storage) return
  try {
    storage.removeItem(OFFLINE_DROPPED_KEY)
  } catch {
    /* nothing to clear */
  }
  announceQueueChange()
}

/**
 * Two entries are the same write when the method, path and body are identical. Sending it
 * twice would produce the same result twice, which is harmless for a PUT and wrong for a
 * POST that appends; either way the user did the thing once.
 */
function sameWrite(a: QueuedWrite, b: EnqueueInput): boolean {
  if (a.method !== b.method || a.path !== b.path) return false
  try {
    return JSON.stringify(a.body ?? null) === JSON.stringify(b.body ?? null)
  } catch {
    return false
  }
}

/**
 * Adds a write. When the queue is full the OLDEST entry is dropped, because the newest
 * work is the work the user just did and is the most likely to still matter. An identical
 * write already queued is not added twice, and the byte cap does the same job as the entry
 * cap for a few large bodies: drop from the front until it fits.
 */
export function enqueueWrite(
  input: EnqueueInput,
  storage: QueueStorage | null = defaultStorage(),
  now: number = Date.now(),
): { entries: QueuedWrite[]; dropped: QueuedWrite[] } {
  const existing = loadQueue(storage)
  const duplicate = existing.find((entry) => sameWrite(entry, input))
  if (duplicate) return { entries: existing, dropped: [] }

  const entry: QueuedWrite = {
    id: newId(),
    path: input.path,
    method: input.method,
    body: input.body,
    createdAt: now,
    attempts: 0,
    label: input.label,
  }
  const next = [...existing, entry]
  const dropped: QueuedWrite[] = []
  const overWrites: QueuedWrite[] = []
  const overBytes: QueuedWrite[] = []
  while (next.length > MAX_QUEUED_WRITES) {
    const oldest = next.shift()
    if (oldest) {
      dropped.push(oldest)
      overWrites.push(oldest)
    }
  }
  while (next.length > 1 && queueBytes(next) > MAX_QUEUE_BYTES) {
    const oldest = next.shift()
    if (oldest) {
      dropped.push(oldest)
      overBytes.push(oldest)
    }
  }
  saveQueue(next, storage)
  // The drop is recorded before the caller is told, so the notice and the settings list agree on
  // what was lost (#5036).
  recordDropped(overWrites, 'writes', storage, now)
  recordDropped(overBytes, 'bytes', storage, now)
  return { entries: next, dropped }
}

export function removeWrite(
  id: string,
  storage: QueueStorage | null = defaultStorage(),
): QueuedWrite[] {
  const next = loadQueue(storage).filter((entry) => entry.id !== id)
  saveQueue(next, storage)
  // A discard is a queue change like any other: without this the settings list keeps
  // rendering the row the person just removed, which reads as a discard that did nothing.
  announceQueueChange()
  return next
}

export function clearQueue(storage: QueueStorage | null = defaultStorage()): void {
  if (!storage) return
  try {
    storage.removeItem(OFFLINE_QUEUE_KEY)
  } catch {
    /* nothing to do: an unremovable key is still a bounded queue */
  }
  announceQueueChange()
}

/** Drops entries too old to replay safely. Returns the surviving list. */
export function pruneQueue(
  storage: QueueStorage | null = defaultStorage(),
  now: number = Date.now(),
): QueuedWrite[] {
  const all = loadQueue(storage)
  const kept = all.filter((entry) => now - entry.createdAt <= MAX_QUEUE_AGE_MS)
  recordDropped(
    all.filter((entry) => now - entry.createdAt > MAX_QUEUE_AGE_MS),
    'expired',
    storage,
    now,
  )
  saveQueue(kept, storage)
  return kept
}

export type SingleFlushOutcome = 'sent' | 'rejected' | 'waiting'

/**
 * Sends one entry out of order, for a user who asked for exactly that one.
 *
 * The bulk flush never reorders, but a person pointing at a row is a different instruction:
 * they want that change sent now. Success and a 4xx remove it; a network failure keeps it
 * and applies the same backoff as the bulk path.
 */
export async function flushOne(
  id: string,
  send: (entry: QueuedWrite) => Promise<unknown>,
  storage: QueueStorage | null = defaultStorage(),
  now: number = Date.now(),
): Promise<SingleFlushOutcome> {
  const entries = loadQueue(storage)
  const entry = entries.find((candidate) => candidate.id === id)
  if (!entry) return 'sent'
  try {
    await send(entry)
    saveQueue(
      entries.filter((candidate) => candidate.id !== id),
      storage,
    )
    return 'sent'
  } catch (err) {
    if (err instanceof HubApiError && err.status >= 400 && err.status < 500) {
      saveQueue(
        entries.filter((candidate) => candidate.id !== id),
        storage,
      )
      return 'rejected'
    }
    saveQueue(
      entries.map((candidate) =>
        candidate.id === id
          ? {
              ...candidate,
              attempts: candidate.attempts + 1,
              nextAttemptAt: now + retryBackoffMs(candidate.attempts),
            }
          : candidate,
      ),
      storage,
    )
    return 'waiting'
  }
}

export interface FlushResult {
  sent: number
  /** Still queued: the server could not be reached. */
  remaining: number
  /** Permanently refused by the server, so no longer queued. */
  rejected: QueuedWrite[]
  /** Too old to replay, so no longer queued. */
  expired: QueuedWrite[]
}

/**
 * Replays the queue in order through `send`.
 *
 * `send` is injected so this can be tested without a network, and so the caller decides
 * which transport a replayed write goes through. A 4xx rejects that one entry and the
 * flush continues; anything else stops it and leaves the rest queued.
 */
export async function flushQueue(
  send: (entry: QueuedWrite) => Promise<unknown>,
  storage: QueueStorage | null = defaultStorage(),
  now: number = Date.now(),
): Promise<FlushResult> {
  const all = loadQueue(storage)
  const expired = all.filter((entry) => now - entry.createdAt > MAX_QUEUE_AGE_MS)
  recordDropped(expired, 'expired', storage, now)
  let pending = all.filter((entry) => now - entry.createdAt <= MAX_QUEUE_AGE_MS)
  const rejected: QueuedWrite[] = []
  let sent = 0

  while (pending.length > 0) {
    const [head, ...rest] = pending
    if (!head) break
    // Order is the contract, so an entry that is not due yet stops the flush rather than
    // letting later writes overtake it.
    if (head.nextAttemptAt !== undefined && head.nextAttemptAt > now) break
    try {
      await send(head)
      sent++
      pending = rest
      saveQueue(pending, storage)
    } catch (err) {
      if (err instanceof HubApiError && err.status >= 400 && err.status < 500) {
        rejected.push(head)
        pending = rest
        saveQueue(pending, storage)
        continue
      }
      // Unreachable again: keep this entry and everything after it, in order, and give
      // the head a short rest before the next attempt.
      const attempts = head.attempts + 1
      pending = [{ ...head, attempts, nextAttemptAt: now + retryBackoffMs(head.attempts) }, ...rest]
      saveQueue(pending, storage)
      break
    }
  }

  saveQueue(pending, storage)
  return { sent, remaining: pending.length, rejected, expired }
}

/**
 * What a queue change carries besides the queue itself.
 *
 * `expired` is what `flushQueue` dropped because it was too old to replay. It rides the change
 * notification because that is the one moment every surface already listens for, and a person whose
 * week-old edit was dropped has to be told rather than left to notice it missing (#5036).
 */
export interface QueueChangeReport {
  expired?: QueuedWrite[]
}

/** Notifies listeners whenever the queue changes, for a pending-count badge. */
export function subscribeQueue(
  listener: (entries: QueuedWrite[], report: QueueChangeReport) => void,
): () => void {
  if (typeof window === 'undefined') return () => {}
  const handler = (event: Event) => {
    listener(loadQueue(), (event as CustomEvent<QueueChangeReport>).detail ?? {})
  }
  window.addEventListener(QUEUE_CHANGED_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(QUEUE_CHANGED_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}

export const QUEUE_CHANGED_EVENT = 'lh:offline-queue-changed'

/** Call after any mutation of the queue so subscribers see it, with what else the change did. */
export function announceQueueChange(report: QueueChangeReport = {}): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(QUEUE_CHANGED_EVENT, { detail: report }))
}

/**
 * The age of a queued write as a unit and a count, so a screen can translate the unit
 * (and pluralise the count) instead of printing the English sentence below.
 */
export type QueueAge = { unit: 'now' } | { unit: 'min' | 'hour' | 'day'; count: number }

export function queueAge(createdAt: number, now: number = Date.now()): QueueAge {
  const seconds = Math.max(0, Math.round((now - createdAt) / 1000))
  if (seconds < 60) return { unit: 'now' }
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return { unit: 'min', count: minutes }
  const hours = Math.round(minutes / 60)
  if (hours < 24) return { unit: 'hour', count: hours }
  return { unit: 'day', count: Math.round(hours / 24) }
}

/** Human age of a queued write, for the settings list (English; the list translates `queueAge`). */
export function describeAge(createdAt: number, now: number = Date.now()): string {
  const age = queueAge(createdAt, now)
  if (age.unit === 'now') return 'just now'
  if (age.unit === 'min') return `${age.count} min ago`
  if (age.unit === 'hour') return `${age.count} h ago`
  return `${age.count} d ago`
}
