/** @file packages/core/tests/reconnect.test.ts — what happens when the connection comes back (OFS-007). */
import { describe, expect, it } from 'vitest'
import {
  LARGE_SYNC_BYTES,
  canSyncNow,
  reconnectOrder,
  reconnectSummary,
  shouldShowSummary,
  type QueuedWork,
} from '../src/offlineuse/reconnect'

const work: QueuedWork[] = [
  { id: 'u1', kind: 'upload', queuedAt: 1, bytes: 900_000 },
  { id: 'r1', kind: 'read', queuedAt: 2 },
  { id: 'w1', kind: 'write', queuedAt: 3 },
  { id: 'w2', kind: 'write', queuedAt: 2 },
]

describe('reconnectOrder', () => {
  it('sends writes first, then reads, then uploads, each in the order they were queued', () => {
    expect(reconnectOrder(work).map((w) => w.id)).toEqual(['w2', 'w1', 'r1', 'u1'])
  })

  it('does not mutate the queue it was given', () => {
    reconnectOrder(work)
    expect(work.map((w) => w.id)).toEqual(['u1', 'r1', 'w1', 'w2'])
  })
})

describe('canSyncNow', () => {
  it('syncs a small queue whatever the battery', () => {
    expect(canSyncNow({ batteryPercent: 5, charging: false, queuedBytes: 1000 }).allowed).toBe(true)
  })

  it('waits for a charger on a large queue below twenty percent', () => {
    expect(
      canSyncNow({ batteryPercent: 12, charging: false, queuedBytes: LARGE_SYNC_BYTES + 1 }),
    ).toEqual({ allowed: false, reasonKey: 'a16.offline.reconnect.lowBattery' })
  })

  it('syncs a large queue when charging or when the battery is fine', () => {
    expect(
      canSyncNow({ batteryPercent: 5, charging: true, queuedBytes: LARGE_SYNC_BYTES + 1 }).allowed,
    ).toBe(true)
    expect(
      canSyncNow({ batteryPercent: 80, charging: false, queuedBytes: LARGE_SYNC_BYTES + 1 })
        .allowed,
    ).toBe(true)
  })
})

describe('reconnectSummary', () => {
  it('gives one summary with the counts', () => {
    const summary = reconnectSummary({ sent: 4, failed: 1, conflicts: [] })
    expect(summary.key).toBe('a16.offline.reconnect.summary')
    expect(summary.params).toEqual({ sent: 4, failed: 1, conflicts: 0 })
    expect(shouldShowSummary(summary)).toBe(true)
  })

  it('lists conflicts and uses the sentence that mentions them', () => {
    const summary = reconnectSummary({ sent: 2, failed: 0, conflicts: ['note-7'] })
    expect(summary.key).toBe('a16.offline.reconnect.summaryConflicts')
    expect(summary.conflicts).toEqual(['note-7'])
  })

  it('shows nothing when nothing happened', () => {
    expect(shouldShowSummary(reconnectSummary({ sent: 0, failed: 0, conflicts: [] }))).toBe(false)
  })
})
