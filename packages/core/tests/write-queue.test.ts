/**
 * @file packages/core/tests/write-queue.test.ts
 * @description The offline write queue (ODN-004).
 *
 * The cases follow the rules in order: order of action, collapse to the last edit of a field, one id
 * per write so a retry cannot duplicate, a refused write kept with its reason, and the thirty day
 * report. Every case is pure, so the suite needs no clock and no network.
 */

import { describe, expect, it } from 'vitest'
import {
  discardWrite,
  enqueueWrite,
  hasWrite,
  markWriteFailed,
  pendingWrites,
  recordAttempt,
  removeWrites,
  retryWrite,
  staleWrites,
  STALE_WRITE_DAYS,
  writeCounts,
  type NewWrite,
  type QueuedWrite,
} from '../src/offline/queue'

const write = (over: Partial<NewWrite> = {}): NewWrite => ({
  id: 'w1',
  kind: 'page.rename',
  itemId: 'page-1',
  field: 'title',
  payload: { title: 'First' },
  createdAtMs: 1_000,
  idempotencyKey: 'key-1',
  ...over,
})

const add = (queue: QueuedWrite[], over: Partial<NewWrite> = {}) => enqueueWrite(queue, write(over))

describe('the queue keeps the order the reader acted in (rule 1)', () => {
  it('appends each write to the end', () => {
    let queue = add([], { id: 'w1', itemId: 'a', field: 'title' })
    queue = add(queue, { id: 'w2', itemId: 'b', field: 'title', idempotencyKey: 'key-2' })
    queue = add(queue, { id: 'w3', itemId: 'c', field: 'body', idempotencyKey: 'key-3' })
    expect(queue.map((entry) => entry.id)).toEqual(['w1', 'w2', 'w3'])
  })

  it('gives a new write no attempts and the pending state', () => {
    const [only] = add([])
    expect(only).toMatchObject({ attempts: 0, state: 'pending' })
  })
})

describe('two edits to one field collapse into the last (rule 4)', () => {
  it('replaces the payload in place and keeps the first id and key', () => {
    let queue = add([], { id: 'w1', payload: { title: 'First' } })
    queue = add(queue, { id: 'w2', payload: { title: 'Second' }, idempotencyKey: 'key-2' })
    expect(queue).toHaveLength(1)
    expect(queue[0]).toMatchObject({
      id: 'w1',
      idempotencyKey: 'key-1',
      payload: { title: 'Second' },
    })
  })

  it('keeps the earlier position, so order still follows the reader', () => {
    let queue = add([], { id: 'w1', itemId: 'a', field: 'title' })
    queue = add(queue, { id: 'w2', itemId: 'b', field: 'title', idempotencyKey: 'key-2' })
    queue = add(queue, { id: 'w3', itemId: 'a', field: 'title', idempotencyKey: 'key-3' })
    expect(queue.map((entry) => entry.itemId)).toEqual(['a', 'b'])
    expect(queue[0]!.payload).toEqual({ title: 'First' })
  })

  it('does not collapse two different fields of one item', () => {
    let queue = add([], { id: 'w1', field: 'title' })
    queue = add(queue, { id: 'w2', field: 'body', idempotencyKey: 'key-2' })
    expect(queue).toHaveLength(2)
  })

  it('does not collapse a write with no field', () => {
    let queue = add([], { id: 'w1', field: undefined })
    queue = add(queue, { id: 'w2', field: undefined, idempotencyKey: 'key-2' })
    expect(queue).toHaveLength(2)
  })

  it('does not collapse into a write that already failed', () => {
    let queue = add([], { id: 'w1' })
    queue = markWriteFailed(queue, 'w1', 'refused')
    queue = add(queue, { id: 'w2', idempotencyKey: 'key-2', payload: { title: 'Second' } })
    expect(queue).toHaveLength(2)
  })
})

describe('a retry cannot duplicate a write (rule 3)', () => {
  it('keeps the idempotency key through a failure and a retry', () => {
    let queue = add([])
    queue = markWriteFailed(queue, 'w1', 'server said no')
    queue = retryWrite(queue, 'w1')
    expect(queue[0]).toMatchObject({ state: 'pending', idempotencyKey: 'key-1' })
    expect(queue[0]!.reason).toBeUndefined()
  })

  it('knows a key it already holds', () => {
    const queue = add([])
    expect(hasWrite(queue, 'key-1')).toBe(true)
    expect(hasWrite(queue, 'key-2')).toBe(false)
  })

  it('counts an attempt without changing the write', () => {
    const queue = recordAttempt(add([]), 'w1')
    expect(queue[0]).toMatchObject({ attempts: 1, idempotencyKey: 'key-1' })
  })
})

describe('a refused write is kept with its reason (rule 5)', () => {
  it('marks it failed and keeps it out of the next flush', () => {
    const queue = markWriteFailed(add([]), 'w1', 'That page was deleted')
    expect(queue[0]).toMatchObject({ state: 'failed', reason: 'That page was deleted' })
    expect(pendingWrites(queue)).toEqual([])
  })

  it('counts pending and failed separately', () => {
    let queue = add([], { id: 'w1' })
    queue = add(queue, { id: 'w2', itemId: 'b', idempotencyKey: 'key-2' })
    queue = markWriteFailed(queue, 'w2', 'refused')
    expect(writeCounts(queue)).toEqual({ pending: 1, failed: 1 })
  })
})

describe('a write leaves the queue only when the reader or a flush says so', () => {
  it('discards one write by id', () => {
    let queue = add([], { id: 'w1' })
    queue = add(queue, { id: 'w2', itemId: 'b', idempotencyKey: 'key-2' })
    expect(discardWrite(queue, 'w1').map((entry) => entry.id)).toEqual(['w2'])
  })

  it('removes the writes a flush sent and leaves the rest', () => {
    let queue = add([], { id: 'w1' })
    queue = add(queue, { id: 'w2', itemId: 'b', idempotencyKey: 'key-2' })
    expect(removeWrites(queue, ['w1']).map((entry) => entry.id)).toEqual(['w2'])
  })
})

describe('a write older than thirty days is reported, and kept (rule 7)', () => {
  const day = 86_400_000

  it('reports nothing inside the window', () => {
    const queue = add([], { createdAtMs: 0 })
    expect(staleWrites(queue, (STALE_WRITE_DAYS - 1) * day)).toEqual([])
  })

  it('reports the write once it is past the window, without removing it', () => {
    const queue = add([], { createdAtMs: 0 })
    const stale = staleWrites(queue, (STALE_WRITE_DAYS + 1) * day)
    expect(stale.map((entry) => entry.id)).toEqual(['w1'])
    expect(queue).toHaveLength(1)
  })

  it('takes a shorter window when a caller asks for one', () => {
    const queue = add([], { createdAtMs: 0 })
    expect(staleWrites(queue, 2 * day, 1)).toHaveLength(1)
  })
})
