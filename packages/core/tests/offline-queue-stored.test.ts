/**
 * The stored offline queue (PGS-351 rule 6, and the data-loss fix): a payload this build cannot read
 * is refused with its raw text intact, never replaced by an empty queue, and the stored shape carries
 * a version so a later format can be told apart from this one.
 */
import { describe, expect, it } from 'vitest'
import {
  QUEUE_FORMAT_VERSION,
  emptyQueue,
  enqueue,
  readStoredQueue,
  writeStoredQueue,
} from '../src/pages/offline-queue'

describe('stored offline queue', () => {
  it('starts empty only when nothing was stored', () => {
    expect(readStoredQueue(null)).toEqual({ ok: true, queue: emptyQueue })
    expect(readStoredQueue(undefined)).toEqual({ ok: true, queue: emptyQueue })
    expect(readStoredQueue('')).toEqual({ ok: true, queue: emptyQueue })
  })

  it('round-trips a queue with its version', () => {
    const queue = enqueue(emptyQueue, 'page-1', 'hello')
    const read = readStoredQueue(JSON.stringify(writeStoredQueue(queue)))
    expect(read.ok).toBe(true)
    if (read.ok) expect(read.queue).toEqual(queue)
  })

  it('refuses a payload that will not parse and hands the raw text back', () => {
    const raw = '{"nextSeq":3,"changes":[{"seq":1,'
    expect(readStoredQueue(raw)).toEqual({ ok: false, reason: 'unreadable', raw })
  })

  it('refuses an unknown version instead of reading it as this one', () => {
    const raw = JSON.stringify({ version: QUEUE_FORMAT_VERSION + 1, queue: emptyQueue })
    expect(readStoredQueue(raw)).toEqual({ ok: false, reason: 'unknown-version', raw })
  })

  it('refuses a payload with no version at all', () => {
    const raw = JSON.stringify(emptyQueue)
    expect(readStoredQueue(raw)).toEqual({ ok: false, reason: 'unknown-version', raw })
  })

  it('refuses a versioned payload whose queue shape is wrong', () => {
    const raw = JSON.stringify({ version: QUEUE_FORMAT_VERSION, queue: { nextSeq: 1 } })
    expect(readStoredQueue(raw)).toEqual({ ok: false, reason: 'unreadable', raw })
  })
})
