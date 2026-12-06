/**
 * The queue format version 2 (spec 12.22 HIS-280): a stored version 1 payload still reads, with the
 * fields it never had left absent, and a payload from a later build is still refused rather than
 * guessed at. This is the data-loss rule the stored queue already had, kept while the shape grew.
 */
import { describe, expect, it } from 'vitest'
import {
  QUEUE_FORMAT_VERSION,
  QUEUE_MIN_READABLE_VERSION,
  emptyQueue,
  enqueue,
  readStoredQueue,
  setRowState,
  writeStoredQueue,
} from '../src/pages/offline-queue'

const v1Payload = (): string =>
  JSON.stringify({
    version: 1,
    queue: {
      nextSeq: 3,
      changes: [
        { seq: 1, pageId: 'page-1', body: 'hello', bytes: 5 },
        { seq: 2, pageId: 'page-2', body: 'again', bytes: 5 },
      ],
      rejected: [{ seq: 3, pageId: 'page-3', body: 'nope', bytes: 4, reason: 'page is locked' }],
    },
  })

describe('queue format 2', () => {
  it('reads a version 1 payload instead of refusing it', () => {
    const read = readStoredQueue(v1Payload())
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.queue.changes).toHaveLength(2)
    // The fields version 1 never had stay absent: no invented time, no invented kind.
    expect(read.queue.changes[0].queuedAt).toBeUndefined()
    expect(read.queue.changes[0].kind).toBeUndefined()
    expect(read.queue.changes[0].state).toBeUndefined()
    // A refused row keeps the words the server used.
    expect(read.queue.rejected[0].reason).toBe('page is locked')
  })

  it('writes the current version, and reads it back with the row fields intact', () => {
    const q = setRowState(
      enqueue(emptyQueue, 'page-1', 'hello', { kind: 'create', queuedAt: 1000, label: 'Notes' }),
      1,
      'retrying',
    )
    const read = readStoredQueue(JSON.stringify(writeStoredQueue(q)))
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.queue).toEqual(q)
    expect(QUEUE_FORMAT_VERSION).toBeGreaterThan(QUEUE_MIN_READABLE_VERSION)
  })

  it('still refuses a payload from a build newer than this one', () => {
    const raw = JSON.stringify({ version: QUEUE_FORMAT_VERSION + 1, queue: emptyQueue })
    expect(readStoredQueue(raw)).toEqual({ ok: false, reason: 'unknown-version', raw })
  })

  it('still refuses a payload older than the oldest readable version', () => {
    const raw = JSON.stringify({ version: QUEUE_MIN_READABLE_VERSION - 1, queue: emptyQueue })
    expect(readStoredQueue(raw)).toEqual({ ok: false, reason: 'unknown-version', raw })
  })

  it('repairs a byte count that is missing rather than dropping the row', () => {
    const raw = JSON.stringify({
      version: 2,
      queue: { nextSeq: 2, changes: [{ seq: 1, pageId: 'p', body: 'hello' }], rejected: [] },
    })
    const read = readStoredQueue(raw)
    expect(read.ok).toBe(true)
    if (!read.ok) return
    expect(read.queue.changes[0].bytes).toBe(5)
  })
})
