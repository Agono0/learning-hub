/**
 * The offline queue as rows (spec 12.22 HIS-280, HIS-282): order, the exact count behind a capped
 * list, the states a row can be in, the 24-hour stuck notice, and the two things this view must never
 * do - invent a time it never stored, or name an object the learner can no longer read.
 */
import { describe, expect, it } from 'vitest'
import {
  emptyQueue,
  enqueue,
  rejectWith,
  setRowState,
  type OfflineQueue,
} from '../src/pages/offline-queue'
import { QUEUE_STUCK_AFTER_MS, QUEUE_VIEW_LIMIT, buildQueueView } from '../src/sync/queue-view'

const NOW = 1_800_000_000_000

function queueOf(count: number, start = 0): OfflineQueue {
  let q = emptyQueue
  for (let i = 0; i < count; i++) {
    q = enqueue(q, `page-${i}`, `body ${i}`, {
      kind: 'edit',
      queuedAt: start + i,
      label: `Page ${i}`,
    })
  }
  return q
}

describe('queue rows', () => {
  it('lists rows oldest first, because the oldest one blocks the rest', () => {
    const view = buildQueueView(queueOf(3), { now: NOW })
    expect(view.rows.map((r) => r.seq)).toEqual([1, 2, 3])
    expect(view.rows[0].label).toBe('Page 0')
    expect(view.rows[0].kind).toBe('edit')
    expect(view.rows[0].state).toBe('queued')
  })

  it('counts every matching row even when the list is capped', () => {
    const view = buildQueueView(queueOf(QUEUE_VIEW_LIMIT + 50), { now: NOW })
    expect(view.rows).toHaveLength(QUEUE_VIEW_LIMIT)
    expect(view.total).toBe(QUEUE_VIEW_LIMIT + 50)
    expect(view.hidden).toBe(50)
  })

  it('keeps the per-state counts whole while a filter narrows the rows', () => {
    let q = queueOf(4)
    q = setRowState(q, 2, 'conflict')
    const filtered = buildQueueView(q, { now: NOW, filter: 'conflict' })
    expect(filtered.rows.map((r) => r.seq)).toEqual([2])
    expect(filtered.total).toBe(1)
    expect(filtered.counts.queued).toBe(3)
    expect(filtered.counts.conflict).toBe(1)
    expect(filtered.filter).toBe('conflict')
  })

  it('shows a refused row as failed, with the reason it was refused for', () => {
    const q = rejectWith(queueOf(1), 1, 'the page was deleted elsewhere')
    const view = buildQueueView(q, { now: NOW })
    const row = view.rows[0]
    expect(row.state).toBe('failed')
    expect(row.reason?.code).toBe('object-deleted')
    expect(row.action).toBe('discard')
    expect(view.counts.failed).toBe(1)
  })

  it('never invents a queued time for a row written before the field existed', () => {
    const v1 = { seq: 1, pageId: 'page-1', body: 'x', bytes: 1 }
    const view = buildQueueView({ nextSeq: 2, changes: [v1], rejected: [] }, { now: NOW })
    expect(view.rows[0].queuedAt).toBeNull()
    expect(view.rows[0].ageMs).toBeNull()
    expect(view.rows[0].stuck).toBe(false)
  })

  it('shows no name for an object the learner can no longer read', () => {
    const q = enqueue(emptyQueue, 'page-9', 'x', { kind: 'delete', queuedAt: NOW, label: null })
    const view = buildQueueView(q, { now: NOW })
    expect(view.rows[0].label).toBeNull()
    expect(view.rows[0].readable).toBe(false)
    expect(view.rows[0].kind).toBe('delete')
  })

  it('raises one notice for rows waiting more than a day, naming the oldest', () => {
    let q = queueOf(3, NOW - QUEUE_STUCK_AFTER_MS - 5_000)
    q = rejectWith(q, 1, 'the server refused this change')
    const view = buildQueueView(q, { now: NOW })
    expect(view.stuck).toBe(3)
    expect(view.stuckNotice?.count).toBe(3)
    expect(view.stuckNotice?.oldestSeq).toBe(1)
    expect(view.stuckNotice?.reason.code).toBe('server-refused')
  })

  it('does not call a row stuck while it is sending', () => {
    let q = queueOf(1, NOW - QUEUE_STUCK_AFTER_MS - 5_000)
    q = setRowState(q, 1, 'sending')
    const view = buildQueueView(q, { now: NOW })
    expect(view.rows[0].stuck).toBe(false)
    expect(view.stuckNotice).toBeNull()
  })

  it('reads an offline failure as offline even when the text says nothing useful', () => {
    const q = rejectWith(queueOf(1), 1, 'something went wrong')
    const view = buildQueueView(q, { now: NOW, online: false })
    expect(view.rows[0].reason?.code).toBe('offline')
    expect(view.rows[0].action).toBe('wait')
  })

  it('offers no action for a row that is only waiting its turn', () => {
    const view = buildQueueView(queueOf(1), { now: NOW })
    expect(view.rows[0].action).toBeNull()
  })
})
