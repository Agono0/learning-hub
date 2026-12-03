import { describe, expect, it } from 'vitest'
import { findDuplicates, mergeByHash, mergeSummary } from '../src/shelf/dupes'
import type { ShelfDocRow } from '../src/shelf/dupes'

const rows: ShelfDocRow[] = [
  { id: 'old', contentHash: 'h1', title: 'A', addedAt: 1, annotationIds: ['n1', 'n2'] },
  { id: 'new', contentHash: 'h1', title: 'A copy', addedAt: 2, annotationIds: ['n2', 'n3'] },
  { id: 'other', contentHash: 'h2', title: 'B', addedAt: 3, annotationIds: [] },
]

describe('duplicates (SHL-006, SHL-008)', () => {
  it('finds one group per repeated hash and counts the annotations across it', () => {
    const groups = findDuplicates(rows)
    expect(groups).toHaveLength(1)
    expect(groups[0]!.rows.map((r) => r.id)).toEqual(['old', 'new'])
    expect(groups[0]!.annotationCount).toBe(3)
  })

  it('merge_by_hash_one_row', () => {
    const [group] = findDuplicates(rows)
    expect(mergeByHash(group!, 'old').rows).toHaveLength(1)
    expect(mergeByHash(group!, 'old').removedIds).toEqual(['new'])
  })

  it('keeps every annotation from every copy', () => {
    const [group] = findDuplicates(rows)
    expect(mergeByHash(group!, 'new').annotationIds.sort()).toEqual(['n1', 'n2', 'n3'])
  })

  it('refuses a survivor that is not in the group', () => {
    const [group] = findDuplicates(rows)
    expect(() => mergeByHash(group!, 'other')).toThrow()
  })

  it('ignores rows with no hash instead of grouping them together', () => {
    const blank: ShelfDocRow[] = [
      { id: 'x', contentHash: '', title: 'X', addedAt: 1, annotationIds: [] },
      { id: 'y', contentHash: '', title: 'Y', addedAt: 2, annotationIds: [] },
    ]
    expect(findDuplicates(blank)).toEqual([])
  })

  it('says what the review screen shows', () => {
    const [group] = findDuplicates(rows)
    expect(mergeSummary(group!).params).toEqual({ count: '2', annotations: '3' })
  })
})
