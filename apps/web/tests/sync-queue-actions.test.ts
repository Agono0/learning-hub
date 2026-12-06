/**
 * The queue's row actions in the store (spec 12.22 HIS-281 rules 2, 5 and 6): a retry touches one row,
 * a discard removes one row, a refusal is classified while the status is still known, and reading the
 * snapshot sends nothing.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  discardQueuedRow,
  noteRowState,
  queueEdit,
  rejectEdit,
  resetSyncStore,
  retryQueuedRow,
  syncSnapshot,
} from '@/lib/sync-state'

const NOW = 1_800_000_000_000

beforeEach(() => {
  resetSyncStore()
})

describe('queue row actions', () => {
  it('retries one row and leaves every other row where it was', () => {
    queueEdit('page-1', 'a', NOW, { label: 'One' })
    queueEdit('page-2', 'b', NOW, { label: 'Two' })
    queueEdit('page-3', 'c', NOW, { label: 'Three' })
    noteRowState(2, 'retrying')

    retryQueuedRow(2, NOW + 10)

    const rows = syncSnapshot(NOW + 10).queue.rows
    expect(rows.map((r) => r.seq)).toEqual([1, 2, 3])
    expect(rows.map((r) => r.state)).toEqual(['queued', 'queued', 'queued'])
  })

  it('discards one row and keeps the rest', () => {
    queueEdit('page-1', 'a', NOW, { label: 'One' })
    queueEdit('page-2', 'b', NOW, { label: 'Two' })

    discardQueuedRow(1, NOW + 10)

    const snap = syncSnapshot(NOW + 10)
    expect(snap.queue.rows.map((r) => r.seq)).toEqual([2])
    expect(snap.pending).toBe(1)
  })

  it('classifies a refusal from its status, so the row offers the right action', () => {
    queueEdit('page-1', 'a', NOW, { label: 'One' })

    rejectEdit(1, 'your session ended', NOW + 5, { status: 401 })

    const row = syncSnapshot(NOW + 10).queue.rows[0]
    expect(row.state).toBe('failed')
    expect(row.reason?.code).toBe('session-expired')
    expect(row.action).toBe('sign-in')
  })

  it('reads a lost permission as a workspace problem, not a member problem', () => {
    queueEdit('page-1', 'a', NOW, { label: 'One' })

    rejectEdit(1, 'forbidden', NOW + 5, { status: 403 })

    const row = syncSnapshot(NOW + 10).queue.rows[0]
    expect(row.reason?.code).toBe('permission-lost')
    expect(row.action).toBe('ask-owner')
  })

  it('sends nothing when the list is read', () => {
    queueEdit('page-1', 'a', NOW, { label: 'One' })
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('{}'))

    syncSnapshot(NOW + 10)

    expect(fetchSpy).not.toHaveBeenCalled()
    fetchSpy.mockRestore()
  })

  it('counts a queued change as queued with the time it was made', () => {
    queueEdit('page-1', 'a', NOW, { kind: 'create', label: 'One' })

    const row = syncSnapshot(NOW + 10).queue.rows[0]
    expect(row.kind).toBe('create')
    expect(row.state).toBe('queued')
    expect(row.queuedAt).toBe(NOW)
    expect(row.label).toBe('One')
  })
})
