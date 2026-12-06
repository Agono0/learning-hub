/** Feedback written offline (LMS-221): saved under a client id, sent once, flagged when old, never dropped. */
import { describe, expect, it } from 'vitest'
import {
  QUEUE_STALE_DAYS,
  applyFeedbackSendResult,
  clientIdFrom,
  editQueued,
  enqueueNote,
  flushPlan,
  isClientId,
  isQueuedNoteStale,
  restoreQueue,
  serializeQueue,
  staleQueuedCount,
  storeFeedbackOnce,
  withdrawQueued,
  type FeedbackQueuedNote,
} from '../src/courses/feedback-queue'

const id = (n: number) => clientIdFrom(Array.from({ length: 16 }, (_, i) => (n + i) % 256))
const DAY = 86_400_000

const base = (n: number, over: Partial<Parameters<typeof enqueueNote>[1]> = {}) => ({
  clientId: id(n),
  courseId: 'c1',
  unitId: 'u1',
  edition: '2026-autumn',
  kind: 'unclear',
  body: 'The second example lost me.',
  at: 1000 + n,
  ...over,
})

function queueOf(...entries: ReturnType<typeof base>[]): FeedbackQueuedNote[] {
  let q: FeedbackQueuedNote[] = []
  for (const e of entries) {
    const r = enqueueNote(q, e)
    if (!r.ok) throw new Error(r.refused)
    q = r.queue
  }
  return q
}

describe('client ids', () => {
  it('has one fixed shape, so a guessed or oversized id is refused', () => {
    expect(isClientId(id(1))).toBe(true)
    expect(isClientId('fb-short')).toBe(false)
    expect(isClientId('FB-' + 'a'.repeat(20))).toBe(false)
    expect(isClientId('fb-' + 'a'.repeat(80))).toBe(false)
    expect(isClientId(42)).toBe(false)
  })
})

describe('writing offline (rules 1, 4)', () => {
  it('saves the note under the generated id and marks it pending', () => {
    const r = enqueueNote([], base(1))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.entry.clientId).toBe(id(1))
      expect(r.entry.state).toBe('pending')
      expect(r.entry.shareName).toBe(false)
      expect(r.queue).toHaveLength(1)
    }
  })
  it('refuses the same checks as an online note, with the reason', () => {
    expect(enqueueNote([], base(1, { body: '   ' }))).toEqual({ ok: false, refused: 'empty' })
    expect(enqueueNote([], base(1, { body: 'x'.repeat(1001) }))).toEqual({
      ok: false,
      refused: 'too-long',
    })
    expect(enqueueNote([], base(1, { kind: 'rating' }))).toEqual({
      ok: false,
      refused: 'unknown-kind',
    })
  })
  it('refuses a malformed id and a repeated id', () => {
    expect(enqueueNote([], base(1, { clientId: 'nope' }))).toEqual({ ok: false, refused: 'bad-id' })
    const q = queueOf(base(1))
    expect(enqueueNote(q, base(1))).toEqual({ ok: false, refused: 'duplicate-id' })
  })
  it('does not mutate the queue it was given', () => {
    const q = queueOf(base(1))
    const before = JSON.stringify(q)
    enqueueNote(q, base(2))
    applyFeedbackSendResult(q, id(1), { kind: 'refused', reason: 'no' })
    expect(JSON.stringify(q)).toBe(before)
  })
})

describe('sending on reconnect (rules 2, 3)', () => {
  it('sends pending notes oldest first', () => {
    const q = queueOf(base(3), base(1), base(2))
    expect(flushPlan(q).map((e) => e.clientId)).toEqual([id(1), id(2), id(3)])
  })
  it('a stored note leaves the queue', () => {
    const q = queueOf(base(1), base(2))
    const after = applyFeedbackSendResult(q, id(1), { kind: 'stored' })
    expect(after.map((e) => e.clientId)).toEqual([id(2)])
  })
  it('a refused note comes back with the reason and waits to be edited, not resent', () => {
    const q = queueOf(base(1))
    const after = applyFeedbackSendResult(q, id(1), {
      kind: 'refused',
      reason: 'feedback.too-long',
    })
    expect(after[0]).toMatchObject({ state: 'refused', refusal: 'feedback.too-long', attempts: 1 })
    expect(flushPlan(after)).toEqual([])
    const fixed = editQueued(after, id(1), { body: 'Shorter.' })
    expect(fixed.ok && flushPlan(fixed.queue).map((e) => e.clientId)).toEqual([id(1)])
    expect(fixed.ok && fixed.queue[0]!.refusal).toBeUndefined()
  })
  it('an offline result keeps the note pending and only counts the attempt', () => {
    const q = queueOf(base(1))
    const after = applyFeedbackSendResult(q, id(1), { kind: 'offline' })
    expect(after[0]).toMatchObject({ state: 'pending', attempts: 1 })
  })
})

describe('editing and withdrawing before it sends (rule 5)', () => {
  it('edits with the same checks and keeps the id', () => {
    const q = queueOf(base(1))
    const ok = editQueued(q, id(1), { body: 'Better words.', kind: 'suggestion', shareName: true })
    expect(ok.ok && ok.queue[0]).toMatchObject({
      clientId: id(1),
      body: 'Better words.',
      kind: 'suggestion',
      shareName: true,
    })
    expect(editQueued(q, id(1), { body: '' })).toEqual({ ok: false, refused: 'empty' })
    expect(editQueued(q, id(9), { body: 'x' })).toEqual({ ok: false, refused: 'not-queued' })
  })
  it('withdrawing removes the note, so nothing reaches the author', () => {
    const q = queueOf(base(1), base(2))
    expect(withdrawQueued(q, id(1)).map((e) => e.clientId)).toEqual([id(2)])
  })
})

describe('surviving a restart (rule 6)', () => {
  it('round-trips through text', () => {
    const q = applyFeedbackSendResult(queueOf(base(1), base(2)), id(2), {
      kind: 'refused',
      reason: 'x',
    })
    const back = restoreQueue(serializeQueue(q))
    expect(back.skipped).toBe(0)
    expect(back.queue).toEqual(q)
  })
  it('skips a damaged entry and a repeated id, and counts them, without throwing', () => {
    const good = queueOf(base(1))[0]!
    const text = JSON.stringify({
      v: 1,
      notes: [good, good, { clientId: 'bad' }, null, { ...good, clientId: id(2), body: '' }],
    })
    const back = restoreQueue(text)
    expect(back.queue.map((e) => e.clientId)).toEqual([id(1)])
    expect(back.skipped).toBe(4)
  })
  it('reads nothing, a damaged file and a missing list as an empty queue', () => {
    expect(restoreQueue(null)).toEqual({ queue: [], skipped: 0 })
    expect(restoreQueue('{')).toEqual({ queue: [], skipped: 1 })
    expect(restoreQueue('{"v":1}')).toEqual({ queue: [], skipped: 1 })
  })
})

describe('age (rule 7)', () => {
  it('flags a note older than 30 days and keeps it in the plan', () => {
    const q = queueOf(base(1, { at: 0 }), base(2, { at: 31 * DAY }))
    const now = 32 * DAY
    expect(QUEUE_STALE_DAYS).toBe(30)
    expect(isQueuedNoteStale(q[0]!, now)).toBe(true)
    expect(isQueuedNoteStale(q[1]!, now)).toBe(false)
    expect(staleQueuedCount(q, now)).toBe(1)
    expect(flushPlan(q)).toHaveLength(2)
  })
  it('exactly 30 days is not yet old', () => {
    const q = queueOf(base(1, { at: 0 }))
    expect(isQueuedNoteStale(q[0]!, 30 * DAY)).toBe(false)
    expect(isQueuedNoteStale(q[0]!, 30 * DAY + 1)).toBe(true)
  })
})

describe('storing the same queued note twice (rule 2, 8)', () => {
  const incoming = {
    clientId: id(1),
    unitId: 'u1',
    edition: '2026-autumn',
    learnerId: 'l1',
    kind: 'unclear' as const,
    body: 'The second example lost me.',
    at: 5,
  }
  it('creates once and returns the same note the second time', () => {
    const first = storeFeedbackOnce(null, incoming)
    expect(first.action).toBe('create')
    if (first.action !== 'create') return
    expect(first.note).toMatchObject({ id: id(1), state: 'pending', edition: '2026-autumn' })
    const second = storeFeedbackOnce(first.note, { ...incoming, body: 'different text on a retry' })
    expect(second).toEqual({ action: 'duplicate', note: first.note })
  })
  it('keeps a note the author has already read as read', () => {
    const created = storeFeedbackOnce(null, incoming)
    if (created.action !== 'create') throw new Error('expected create')
    const read = { ...created.note, state: 'read' as const }
    const again = storeFeedbackOnce(read, incoming)
    expect(again.action === 'duplicate' && again.note.state).toBe('read')
  })
  it('refuses the same id from a different learner', () => {
    const first = storeFeedbackOnce(null, incoming)
    if (first.action !== 'create') throw new Error('expected create')
    expect(storeFeedbackOnce(first.note, { ...incoming, learnerId: 'l2' })).toEqual({
      action: 'conflict',
    })
  })
})
