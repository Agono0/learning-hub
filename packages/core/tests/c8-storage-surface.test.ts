/**
 * The storage section: the breakdown the screen shows and the largest-items list under it.
 *
 * What is pinned here is that the screen cannot print a total nobody can reconcile: the parts are
 * checked against the metered total, a mismatch is reported with the remainder, and the item list is
 * bounded, hides vault content and offers no delete shortcut.
 */
import { describe, expect, it } from 'vitest'
import {
  LARGEST_ITEMS_BOUND,
  STORAGE_MEMBER_DATA_NOTE,
  largestItems,
  storageBreakdown,
  type StoredItem,
} from '../src/admin/storage-breakdown'

describe('the storage section', () => {
  it('adds up the parts and says when they agree with the metered total', () => {
    const breakdown = storageBreakdown({
      totals: [
        { kind: 'pages', bytes: 900 },
        { kind: 'backups', bytes: 100, retentionNote: 'kept until the workspace is deleted' },
      ],
      meteredTotalBytes: 1000,
      computedAt: '2026-12-03T09:00:00.000Z',
    })
    expect(breakdown.sumBytes).toBe(1000)
    expect(breakdown.matchesMetered).toBe(true)
    expect(breakdown.remainderBytes).toBe(0)
    expect(breakdown.rows.map((row) => row.kind)).toEqual(['pages', 'backups'])
    expect(breakdown.computedNote).toContain('2026-12-03T09:00:00.000Z')
  })

  it('reports the difference instead of hiding it', () => {
    const breakdown = storageBreakdown({
      totals: [{ kind: 'pages', bytes: 900 }],
      meteredTotalBytes: 1200,
      computedAt: '2026-12-03T09:00:00.000Z',
    })
    expect(breakdown.matchesMetered).toBe(false)
    expect(breakdown.remainderBytes).toBe(300)
  })

  it('bounds the item list, hides vault content, and offers no delete action', () => {
    const items: StoredItem[] = Array.from({ length: LARGEST_ITEMS_BOUND + 5 }, (_, index) => ({
      id: `page-${index}`,
      kind: 'pages' as const,
      bytes: index * 10,
      owningArea: `page: Page ${index}`,
      ageDays: index,
      vault: false,
    }))
    items.push({
      id: 'vault-1',
      kind: 'files',
      bytes: 999_999,
      owningArea: 'vault: recovery key',
      ageDays: 1,
      vault: true,
    })
    const largest = largestItems(items)
    expect(largest.rows).toHaveLength(LARGEST_ITEMS_BOUND)
    expect(largest.bound).toBe(LARGEST_ITEMS_BOUND)
    expect(largest.total).toBe(LARGEST_ITEMS_BOUND + 5)
    expect(largest.hiddenVaultItems).toBe(1)
    expect(largest.hasDeleteAction).toBe(false)
    expect(largest.rows[0].bytes).toBe((LARGEST_ITEMS_BOUND + 4) * 10)
    expect(STORAGE_MEMBER_DATA_NOTE).toContain('own path')
  })
})
