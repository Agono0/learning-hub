import { describe, expect, it } from 'vitest'
import {
  LARGEST_ITEMS_BOUND,
  STORAGE_KINDS,
  STORAGE_MEMBER_DATA_NOTE,
  largestItems,
  storageBreakdown,
  type StoredItem,
} from '../src/admin/storage-breakdown'

const items: StoredItem[] = [
  { id: 'i1', kind: 'images', bytes: 900, owningArea: 'deck A', ageDays: 3, vault: false },
  { id: 'i2', kind: 'audio', bytes: 400, owningArea: 'deck B', ageDays: 10, vault: false },
  { id: 'i3', kind: 'files', bytes: 100, owningArea: 'site C', ageDays: 1, vault: false },
  { id: 'i4', kind: 'files', bytes: 5000, owningArea: 'private vault', ageDays: 2, vault: true },
]

describe('a workspace storage breakdown (SBD-001 and SBD-002)', () => {
  it('sums the kinds to the metered total with no remainder', () => {
    const view = storageBreakdown({
      totals: [
        { kind: 'pages', bytes: 1000 },
        { kind: 'images', bytes: 900 },
        { kind: 'backups', bytes: 300, retentionNote: 'kept 30 days' },
        { kind: 'export_archives', bytes: 200, deletionDates: ['2026-06-20'] },
      ],
      meteredTotalBytes: 2400,
      computedAt: '2026-06-10T09:00:00Z',
    })
    expect(view.sumBytes).toBe(2400)
    expect(view.matchesMetered).toBe(true)
    expect(view.remainderBytes).toBe(0)
    expect(view.computedNote).toContain('Computed at 2026-06-10T09:00:00Z')
    expect(view.rows.map((r) => r.kind)).toEqual(['pages', 'images', 'backups', 'export_archives'])
  })

  it('says so when a kind total does not add up to the metered number', () => {
    const view = storageBreakdown({
      totals: [{ kind: 'pages', bytes: 1000 }],
      meteredTotalBytes: 1050,
      computedAt: '2026-06-10T09:00:00Z',
    })
    expect(view.matchesMetered).toBe(false)
    expect(view.remainderBytes).toBe(50)
  })

  it('labels the leaving kinds with their dates and retention', () => {
    const view = storageBreakdown({
      totals: [
        { kind: 'export_archives', bytes: 200, deletionDates: ['2026-06-20', '2026-06-27'] },
        { kind: 'backups', bytes: 300, retentionNote: 'kept 30 days' },
      ],
      meteredTotalBytes: 500,
      computedAt: '2026-06-10T09:00:00Z',
    })
    expect(view.rows[0]?.note).toContain('leaves on 2026-06-20, 2026-06-27')
    expect(view.rows[1]?.note).toContain('kept 30 days')
  })

  it('bounds the largest items, sorts by size and offers no delete action', () => {
    const list = largestItems(items)
    expect(list.bound).toBe(LARGEST_ITEMS_BOUND)
    expect(list.rows.map((r) => r.owningArea)).toEqual(['deck A', 'deck B', 'site C'])
    expect(list.total).toBe(3)
    expect(list.hasDeleteAction).toBe(false)
    expect(list.rows[0]?.action).toBe('open deck A')
    const bounded = largestItems(items, 2)
    expect(bounded.rows).toHaveLength(2)
    expect(bounded.total).toBe(3)
  })

  it('keeps private vault content out of the item list', () => {
    const list = largestItems(items)
    expect(list.hiddenVaultItems).toBe(1)
    expect(list.rows.some((r) => r.owningArea === 'private vault')).toBe(false)
  })

  it('names the closed kind set and the member-data boundary', () => {
    expect(STORAGE_KINDS).toContain('export_archives')
    expect(STORAGE_KINDS).toHaveLength(6)
    expect(STORAGE_MEMBER_DATA_NOTE).toContain('Member data requests')
  })
})
