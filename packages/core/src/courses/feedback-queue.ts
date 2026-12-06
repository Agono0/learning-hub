/**
 * Feedback written offline (spec 20.22 LMS-221).
 *
 * A learner can write a note with no connection. It is saved to a local queue under a client id the
 * learner's device generates, and it is sent with that id when the connection returns. The id is
 * what makes a retry safe: the server stores a note once per id, so a send that timed out and is
 * sent again does not create a second note. A note the server refuses comes back to the learner
 * with the reason and stays in the queue to be edited. A queued note can be edited or withdrawn
 * before it sends, survives a restart (the queue serialises to text), and is never dropped for
 * being old: after 30 days it is flagged, nothing more.
 *
 * Pure: the caller owns the storage and the clock.
 */
import {
  checkFeedbackNote,
  createFeedbackNote,
  type FeedbackNoteRefusal,
  type Note,
  type NoteKind,
} from './feedback'

/** A queued note older than this is flagged as old, never removed. */
export const QUEUE_STALE_DAYS = 30
const DAY_MS = 86_400_000

/** The shape a client id must have, so the server can refuse a guessed or oversized one. */
const CLIENT_ID = /^fb-[a-z0-9]{12,48}$/

export function isClientId(value: unknown): value is string {
  return typeof value === 'string' && CLIENT_ID.test(value)
}

/** A client id from random bytes the caller supplies, so this module stays pure and testable. */
export function clientIdFrom(bytes: readonly number[]): string {
  const hex = bytes.map((b) => (b & 0xff).toString(16).padStart(2, '0')).join('')
  return `fb-${hex.slice(0, 32).padEnd(12, '0')}`
}

export type FeedbackQueuedState = 'pending' | 'refused'

export interface FeedbackQueuedNote {
  clientId: string
  courseId: string
  unitId: string
  edition: string
  kind: NoteKind
  body: string
  shareName: boolean
  queuedAt: number
  state: FeedbackQueuedState
  /** Set when the server or the local check refused the note: why it came back. */
  refusal?: string
  attempts: number
}

export type FeedbackQueue = readonly FeedbackQueuedNote[]

export type EnqueueNoteResult =
  | { ok: true; queue: FeedbackQueuedNote[]; entry: FeedbackQueuedNote }
  | { ok: false; refused: FeedbackNoteRefusal | 'duplicate-id' | 'bad-id' }

export function enqueueNote(
  queue: FeedbackQueue,
  input: {
    clientId: string
    courseId: string
    unitId: string
    edition: string
    kind: string
    body: string
    shareName?: boolean
    at: number
  },
): EnqueueNoteResult {
  if (!isClientId(input.clientId)) return { ok: false, refused: 'bad-id' }
  if (queue.some((q) => q.clientId === input.clientId)) {
    return { ok: false, refused: 'duplicate-id' }
  }
  const refused = checkFeedbackNote({ kind: input.kind, body: input.body })
  if (refused) return { ok: false, refused }
  const entry: FeedbackQueuedNote = {
    clientId: input.clientId,
    courseId: input.courseId,
    unitId: input.unitId,
    edition: input.edition,
    kind: input.kind as NoteKind,
    body: input.body,
    shareName: input.shareName ?? false,
    queuedAt: input.at,
    state: 'pending',
    attempts: 0,
  }
  return { ok: true, queue: [...queue, entry], entry }
}

/** Editing is allowed while the note is still local, and a refused note is edited to be sent again. */
export function editQueued(
  queue: FeedbackQueue,
  clientId: string,
  patch: { body?: string; kind?: string; shareName?: boolean },
):
  | { ok: true; queue: FeedbackQueuedNote[] }
  | { ok: false; refused: FeedbackNoteRefusal | 'not-queued' } {
  const found = queue.find((q) => q.clientId === clientId)
  if (!found) return { ok: false, refused: 'not-queued' }
  const body = patch.body ?? found.body
  const kind = patch.kind ?? found.kind
  const refused = checkFeedbackNote({ kind, body })
  if (refused) return { ok: false, refused }
  return {
    ok: true,
    queue: queue.map((q) =>
      q.clientId === clientId
        ? {
            ...q,
            body,
            kind: kind as NoteKind,
            shareName: patch.shareName ?? q.shareName,
            state: 'pending' as const,
            refusal: undefined,
          }
        : { ...q },
    ),
  }
}

/** Withdrawing a note that has not been sent just removes it; nothing reached the author. */
export function withdrawQueued(queue: FeedbackQueue, clientId: string): FeedbackQueuedNote[] {
  return queue.filter((q) => q.clientId !== clientId).map((q) => ({ ...q }))
}

/** What to send now: pending notes, oldest first. A refused note waits for the learner to edit it. */
export function flushPlan(queue: FeedbackQueue): FeedbackQueuedNote[] {
  return queue.filter((q) => q.state === 'pending').sort((a, b) => a.queuedAt - b.queuedAt)
}

export type FeedbackSendResult =
  { kind: 'stored' } | { kind: 'refused'; reason: string } | { kind: 'offline' }

/**
 * Fold one send result back into the queue. Stored removes the entry (the server holds it now),
 * refused keeps it with the reason so the learner sees why, and offline changes nothing but the
 * attempt count: a connection that is not there is not the note's fault.
 */
export function applyFeedbackSendResult(
  queue: FeedbackQueue,
  clientId: string,
  result: FeedbackSendResult,
): FeedbackQueuedNote[] {
  const out: FeedbackQueuedNote[] = []
  for (const q of queue) {
    if (q.clientId !== clientId) {
      out.push({ ...q })
      continue
    }
    if (result.kind === 'stored') continue
    out.push(
      result.kind === 'refused'
        ? { ...q, state: 'refused', refusal: result.reason, attempts: q.attempts + 1 }
        : { ...q, attempts: q.attempts + 1 },
    )
  }
  return out
}

/** Old, not gone: a note past the window is marked so the learner can decide, and still sends. */
export function isQueuedNoteStale(entry: FeedbackQueuedNote, now: number): boolean {
  return now - entry.queuedAt > QUEUE_STALE_DAYS * DAY_MS
}

export function staleQueuedCount(queue: FeedbackQueue, now: number): number {
  return queue.filter((q) => isQueuedNoteStale(q, now)).length
}

/** The queue as text for local storage, so a restart loses nothing. */
export function serializeQueue(queue: FeedbackQueue): string {
  return JSON.stringify({ v: 1, notes: queue })
}

/** Read the queue back. A damaged entry is counted and skipped; it never throws on the learner. */
export function restoreQueue(text: string | null): {
  queue: FeedbackQueuedNote[]
  skipped: number
} {
  if (!text) return { queue: [], skipped: 0 }
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { queue: [], skipped: 1 }
  }
  const list = (raw as { notes?: unknown } | null)?.notes
  if (!Array.isArray(list)) return { queue: [], skipped: 1 }
  const queue: FeedbackQueuedNote[] = []
  let skipped = 0
  const seen = new Set<string>()
  for (const item of list) {
    const e = item as Partial<FeedbackQueuedNote> | null
    const ok =
      e !== null &&
      typeof e === 'object' &&
      isClientId(e.clientId) &&
      !seen.has(e.clientId) &&
      typeof e.body === 'string' &&
      typeof e.unitId === 'string' &&
      typeof e.courseId === 'string' &&
      typeof e.edition === 'string' &&
      typeof e.queuedAt === 'number' &&
      checkFeedbackNote({ kind: String(e.kind), body: e.body }) === null
    if (!ok) {
      skipped += 1
      continue
    }
    seen.add(e.clientId as string)
    queue.push({
      clientId: e.clientId as string,
      courseId: e.courseId as string,
      unitId: e.unitId as string,
      edition: e.edition as string,
      kind: e.kind as NoteKind,
      body: e.body as string,
      shareName: e.shareName === true,
      queuedAt: e.queuedAt as number,
      state: e.state === 'refused' ? 'refused' : 'pending',
      refusal: typeof e.refusal === 'string' ? e.refusal : undefined,
      attempts: typeof e.attempts === 'number' ? e.attempts : 0,
    })
  }
  return { queue, skipped }
}

export type FeedbackStoreDecision =
  { action: 'create'; note: Note } | { action: 'duplicate'; note: Note } | { action: 'conflict' }

/**
 * The server side of idempotency. The same client id from the same learner is the same note, so a
 * retry returns what is stored and changes nothing (a note the author has read stays read). The same
 * id from a different learner is refused: an id is never a way to overwrite someone else's note.
 */
export function storeFeedbackOnce(
  existing: Note | null,
  incoming: {
    clientId: string
    unitId: string
    edition: string
    learnerId: string
    kind: NoteKind
    body: string
    at: number
    shareName?: boolean
  },
): FeedbackStoreDecision {
  if (existing) {
    return existing.learnerId === incoming.learnerId
      ? { action: 'duplicate', note: existing }
      : { action: 'conflict' }
  }
  return {
    action: 'create',
    note: createFeedbackNote({
      id: incoming.clientId,
      unitId: incoming.unitId,
      edition: incoming.edition,
      learnerId: incoming.learnerId,
      kind: incoming.kind,
      body: incoming.body,
      at: incoming.at,
      shareName: incoming.shareName,
    }),
  }
}
