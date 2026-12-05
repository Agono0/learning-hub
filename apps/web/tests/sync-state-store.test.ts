/**
 * The browser side of sync (PGS-350, PGS-351): queued edits, acknowledgements, retries and the
 * refused list, checked through the same snapshot the indicator renders.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import {
  acknowledgeEdit,
  dismissRejected,
  networkCheck,
  queueEdit,
  rejectEdit,
  resetSyncStore,
  retryNow,
  saveFailed,
  syncSnapshot,
} from '../src/lib/sync-state'

const now = Date.UTC(2027, 2, 1, 9, 0, 0)

beforeEach(() => resetSyncStore())

describe('sync store', () => {
  it('counts a queued edit as pending until it is acknowledged', () => {
    const seq = queueEdit('page-1', 'hello', now)
    expect(syncSnapshot(now).pending).toBe(1)
    acknowledgeEdit(seq, now + 10)
    const after = syncSnapshot(now + 10)
    expect(after.pending).toBe(0)
    expect(after.lastSavedAt).toBe(now + 10)
  })

  it('shows saving only after the 800 ms grace', () => {
    queueEdit('page-1', 'hello', now)
    expect(syncSnapshot(now + 500).indicator).toBe('saved')
    expect(syncSnapshot(now + 900).indicator).toBe('saving')
  })

  it('goes offline after two failed checks inside five seconds', () => {
    networkCheck(false, now)
    expect(syncSnapshot(now).indicator).not.toBe('offline')
    networkCheck(false, now + 1000)
    expect(syncSnapshot(now + 1000).indicator).toBe('offline')
    networkCheck(true, now + 2000)
    expect(syncSnapshot(now + 2000).indicator).toBe('saved')
  })

  it('turns an error after three failed saves and recovers on retry', () => {
    queueEdit('page-1', 'hello', now)
    for (let i = 0; i < 3; i += 1) saveFailed(now + i)
    expect(syncSnapshot(now + 3).indicator).toBe('error')
    retryNow(now + 4000)
    expect(syncSnapshot(now + 4000).indicator).not.toBe('error')
  })

  it('keeps a refused change with its reason and can dismiss the list', () => {
    const seq = queueEdit('page-1', 'hello', now)
    rejectEdit(seq, 'page is locked', now)
    const snap = syncSnapshot(now)
    expect(snap.pending).toBe(0)
    expect(snap.rejected).toEqual([
      expect.objectContaining({ pageId: 'page-1', reason: 'page is locked' }),
    ])
    dismissRejected()
    expect(syncSnapshot(now).rejected).toEqual([])
  })

  it('warns when the queue is over its byte limit and reports the unsent count', () => {
    queueEdit('page-1', 'x'.repeat(21 * 1024 * 1024), now)
    const snap = syncSnapshot(now)
    expect(snap.warning).toBe('over-limit')
    expect(snap.unsent).toBe(1)
  })
})
