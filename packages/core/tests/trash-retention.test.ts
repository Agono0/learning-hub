import { describe, expect, it } from 'vitest'
import {
  DAY_MS,
  TRASH_RETENTION_DAYS,
  TRASH_RETENTION_MS,
  daysLeft,
  daysLeftLabel,
  expiryOf,
  isCorruptStamp,
  isExpired,
  planPurge,
  sortByDeletedDesc,
} from '../src/trash/retention'
import { TRASH_TTL_DAYS } from '../src/tasks/trash'

const NOW = '2026-12-01T12:00:00.000Z'

describe('trash retention window', () => {
  it('is one constant for every type, and the task trash reads it', () => {
    expect(TRASH_RETENTION_DAYS).toBe(30)
    expect(TRASH_RETENTION_MS).toBe(30 * DAY_MS)
    expect(TRASH_TTL_DAYS).toBe(TRASH_RETENTION_DAYS)
  })

  it('counts days from the deletion stamp, rounded up', () => {
    expect(daysLeft('2026-12-01T11:00:00.000Z', NOW)).toBe(30)
    expect(daysLeft('2026-11-02T12:00:00.000Z', NOW)).toBe(1)
    expect(daysLeft('2026-11-30T12:00:00.000Z', NOW)).toBe(29)
    expect(daysLeft('2026-11-01T12:00:00.000Z', NOW)).toBe(0)
  })

  it('keeps the count through a daylight saving change', () => {
    // Europe moves its clocks on 2026-03-29 and 2026-10-25; the count is UTC ms.
    expect(daysLeft('2026-03-27T12:00:00.000Z', '2026-03-30T12:00:00.000Z')).toBe(27)
    expect(daysLeft('2026-10-23T12:00:00.000Z', '2026-10-26T12:00:00.000Z')).toBe(27)
    // A stamp written with an offset is the same instant as its UTC form.
    expect(daysLeft('2026-10-23T14:00:00+02:00', '2026-10-26T12:00:00.000Z')).toBe(27)
  })

  it('fails closed on a corrupt or missing stamp', () => {
    expect(isCorruptStamp(null)).toBe(true)
    expect(isCorruptStamp(undefined)).toBe(true)
    expect(isCorruptStamp('not a date')).toBe(true)
    expect(isExpired('not a date', NOW)).toBe(true)
    expect(daysLeft('not a date', NOW)).toBe(0)
    expect(expiryOf('not a date')).toBeNull()
  })

  it('expires exactly at the boundary, not before', () => {
    const deletedAt = '2026-11-01T12:00:00.000Z'
    expect(isExpired(deletedAt, '2026-12-01T11:59:59.999Z')).toBe(false)
    expect(isExpired(deletedAt, '2026-12-01T12:00:00.000Z')).toBe(true)
    expect(expiryOf(deletedAt)).toBe('2026-12-01T12:00:00.000Z')
  })

  it('sorts newest first and keeps corrupt stamps last', () => {
    const rows = [
      { id: 'old', deletedAt: '2026-11-01T00:00:00.000Z' },
      { id: 'bad', deletedAt: 'nope' },
      { id: 'new', deletedAt: '2026-11-20T00:00:00.000Z' },
    ]
    expect(sortByDeletedDesc(rows).map((r) => r.id)).toEqual(['new', 'old', 'bad'])
  })

  it('plans a purge that is idempotent and reports bytes', () => {
    const rows = [
      { id: 'gone', deletedAt: '2026-10-01T00:00:00.000Z', snapshotBytes: 1200 },
      { id: 'bad', deletedAt: 'nope', snapshotBytes: 300 },
      { id: 'kept', deletedAt: '2026-11-20T00:00:00.000Z', snapshotBytes: 99 },
    ]
    const first = planPurge(rows, NOW)
    expect(first.purge.map((r) => r.id)).toEqual(['gone', 'bad'])
    expect(first.keep.map((r) => r.id)).toEqual(['kept'])
    expect(first.reclaimedBytes).toBe(1500)
    const second = planPurge(first.keep, NOW)
    expect(second.purge).toEqual([])
    expect(second.reclaimedBytes).toBe(0)
  })

  it('labels the days through the caller formatter', () => {
    expect(daysLeftLabel(3, (n) => `${n} days left`)).toBe('3 days left')
  })
})
