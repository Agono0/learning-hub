import { describe, expect, it } from 'vitest'
import {
  QUEUE_MAX_CHANGES,
  acknowledge,
  announcePoliteness,
  attachmentReady,
  canMarkOffline,
  cleanupPlan,
  clearDataWarning,
  emptyQueue,
  enqueue,
  indicatorFor,
  initialSyncState,
  nextRetryDelay,
  nextSendBatch,
  pendingCount,
  queueStorage,
  queueWarning,
  reduceSync,
  reject,
  shouldAskPersistent,
  storageByCategory,
  storagePressure,
  type OfflineQueue,
  type SyncEvent,
} from '../src/pages'

const run = (events: SyncEvent[]) => events.reduce(reduceSync, initialSyncState)

describe('sync indicator (PGS-350)', () => {
  it('shows saved when idle and after an ack', () => {
    expect(indicatorFor(initialSyncState, 0)).toBe('saved')
    const s = run([
      { type: 'edit', at: 0 },
      { type: 'ack', at: 100 },
    ])
    expect(indicatorFor(s, 5000)).toBe('saved')
    expect(s.lastSavedAt).toBe(100)
  })
  it('shows saving only after 800 ms', () => {
    const s = run([{ type: 'edit', at: 1000 }])
    expect(indicatorFor(s, 1800)).toBe('saved')
    expect(indicatorFor(s, 1801)).toBe('saving')
  })
  it('goes offline after two failed checks in 5 seconds, not two far apart', () => {
    const a = run([
      { type: 'network-check', at: 0, ok: false },
      { type: 'network-check', at: 4000, ok: false },
    ])
    expect(indicatorFor(a, 4000)).toBe('offline')
    const b = run([
      { type: 'network-check', at: 0, ok: false },
      { type: 'network-check', at: 6000, ok: false },
    ])
    expect(indicatorFor(b, 6000)).toBe('saved')
    const c = reduceSync(a, { type: 'network-check', at: 4500, ok: true })
    expect(indicatorFor(c, 4500)).toBe('saved')
  })
  it('errors after three failures with backoff 1, 3, 9 seconds', () => {
    expect([0, 1, 2, 3].map(nextRetryDelay)).toEqual([1000, 3000, 9000, null])
    const s = run([
      { type: 'edit', at: 0 },
      { type: 'save-failed', at: 1 },
      { type: 'save-failed', at: 2 },
      { type: 'save-failed', at: 3 },
    ])
    expect(indicatorFor(s, 10)).toBe('error')
    expect(announcePoliteness('error')).toBe('assertive')
    expect(announcePoliteness('saved')).toBe('polite')
    expect(indicatorFor(reduceSync(s, { type: 'retry', at: 20 }), 20)).toBe('saved')
  })
  it('shows conflict until resolved, below error', () => {
    const s = run([{ type: 'conflict' }])
    expect(indicatorFor(s, 0)).toBe('conflict')
    expect(indicatorFor(reduceSync(s, { type: 'conflict-resolved' }), 0)).toBe('saved')
  })
})

describe('offline queue (PGS-351)', () => {
  const build = (pages: string[]): OfflineQueue =>
    pages.reduce((q, p) => enqueue(q, p, `{"p":"${p}"}`), emptyQueue)
  it('numbers changes monotonically and keeps order', () => {
    const q = build(['a', 'b', 'a'])
    expect(q.changes.map((c) => c.seq)).toEqual([1, 2, 3])
    expect(pendingCount(q)).toBe(3)
  })
  it('never reuses a number after an acknowledge', () => {
    const q = enqueue(acknowledge(build(['a']), 1), 'a', 'x')
    expect(q.changes[0]!.seq).toBe(2)
  })
  it('sends one change per page, up to four pages', () => {
    const q = build(['a', 'a', 'b', 'c', 'd', 'e'])
    expect(nextSendBatch(q).map((c) => c.pageId)).toEqual(['a', 'b', 'c', 'd'])
    expect(nextSendBatch(q, new Set(['a'])).map((c) => c.pageId)).toEqual(['b', 'c', 'd'])
  })
  it('warns over the limits and never drops', () => {
    expect(queueWarning(emptyQueue)).toBe('none')
    const big = {
      ...emptyQueue,
      changes: Array.from({ length: QUEUE_MAX_CHANGES + 1 }, (_, i) => ({
        seq: i + 1,
        pageId: 'a',
        body: '',
        bytes: 0,
      })),
    }
    expect(queueWarning(big)).toBe('over-limit')
    expect(big.changes).toHaveLength(QUEUE_MAX_CHANGES + 1)
  })
  it('moves a rejected change with its reason and keeps later ones', () => {
    const q = reject(build(['a', 'a']), 1, 'forbidden')
    expect(q.rejected).toMatchObject([{ seq: 1, reason: 'forbidden' }])
    expect(q.changes.map((c) => c.seq)).toEqual([2])
    expect(reject(q, 99, 'x')).toBe(q)
  })
  it('holds attachments until page changes are sent', () => {
    const q = build(['a'])
    expect(attachmentReady(q, 'a')).toBe(false)
    expect(attachmentReady(q, 'b')).toBe(true)
  })
  it('warns before clearing data only when something is unsent', () => {
    expect(clearDataWarning(emptyQueue)).toBeNull()
    expect(clearDataWarning(build(['a', 'b']))).toEqual({ unsent: 2 })
  })
})

describe('storage pressure (PGS-355)', () => {
  it('maps ratios to levels', () => {
    expect(storagePressure(undefined, 10)).toBe('unknown')
    expect(storagePressure(79, 100)).toBe('ok')
    expect(storagePressure(80, 100)).toBe('warning')
    expect(storagePressure(95, 100)).toBe('error')
    expect(storagePressure(5, 0)).toBe('unknown')
  })
  it('cleans only unpinned attachments and previews', () => {
    const plan = cleanupPlan([
      { category: 'attachments', bytes: 10 },
      { category: 'previews', bytes: 5 },
      { category: 'attachments', bytes: 100, pinnedOffline: true },
      { category: 'queue', bytes: 50 },
      { category: 'pages', bytes: 70 },
    ])
    expect(plan.freedBytes).toBe(15)
    expect(plan.clear).toHaveLength(2)
  })
  it('sums by category and caps offline spaces at 200 MB', () => {
    expect(
      storageByCategory([
        { category: 'pages', bytes: 3 },
        { category: 'pages', bytes: 4 },
      ]).pages,
    ).toBe(7)
    expect(canMarkOffline(200 * 1024 * 1024)).toEqual({ ok: true })
    expect(canMarkOffline(200 * 1024 * 1024 + 5)).toEqual({ ok: false, overBy: 5 })
  })
  it('keeps the queue in memory with a warning on a full store, asks once for persistence', () => {
    expect(queueStorage('error', true)).toBe('memory-with-warning')
    expect(queueStorage('error', false)).toBe('disk')
    expect(shouldAskPersistent(false, false)).toBe(true)
    expect(shouldAskPersistent(false, true)).toBe(false)
    expect(shouldAskPersistent(true, false)).toBe(false)
  })
})
