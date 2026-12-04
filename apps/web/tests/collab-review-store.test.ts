/**
 * The review store the panel reads: newest first and capped, one page's facts never another's, a
 * partial publish leaving the other list alone, and the session's teardown clearing it.
 */
import { describe, expect, it } from 'vitest'
import type { ConflictEntry, UndoEntry } from '@learning-hub/core/collaborative'
import {
  REVIEW_LIMIT,
  clearCollabReview,
  keepNewest,
  publishCollabReview,
  readCollabReview,
} from '../src/components/collab/collab-review-store'
import { pageStatusKey } from '../src/components/collab/collab-status-store'

const undo = (id: string, at: number, blockId = 'b1'): UndoEntry => ({
  id,
  blockId,
  before: '',
  after: id,
  at,
})
const conflict = (rowId: string, at: number): ConflictEntry => ({
  rowId,
  field: 'title',
  losingValue: 'old',
  winningValue: 'new',
  authorId: 'a',
  at,
})

describe('keepNewest', () => {
  it('keeps the newest first and drops the rest at the cap', () => {
    const entries = Array.from({ length: REVIEW_LIMIT + 5 }, (_, i) => undo(String(i), i))
    const kept = keepNewest(entries)
    expect(kept).toHaveLength(REVIEW_LIMIT)
    expect(kept[0]?.id).toBe(String(REVIEW_LIMIT + 4))
    expect(kept.at(-1)?.id).toBe('5')
  })
})

describe('publishCollabReview', () => {
  it('keeps one page\u2019s facts away from another\u2019s', () => {
    const a = pageStatusKey('w1', 'p1')
    const b = pageStatusKey('w1', 'p2')
    publishCollabReview(a, { undo: [undo('1', 1)] })
    publishCollabReview(b, { undo: [undo('2', 2)] })
    expect(readCollabReview(a).undo.map((e) => e.id)).toEqual(['1'])
    expect(readCollabReview(b).undo.map((e) => e.id)).toEqual(['2'])
  })

  it('leaves the conflicts alone when only undo is published', () => {
    const key = pageStatusKey('w2', 'p1')
    publishCollabReview(key, { conflicts: [conflict('r1', 5)] })
    publishCollabReview(key, { undo: [undo('9', 9)] })
    expect(readCollabReview(key).conflicts.map((c) => c.rowId)).toEqual(['r1'])
    expect(readCollabReview(key).undo.map((e) => e.id)).toEqual(['9'])
  })

  it('files nothing for a page that has not published', () => {
    expect(readCollabReview(pageStatusKey('w3', 'p1'))).toEqual({ conflicts: [], undo: [] })
  })

  it('clears a page when its session goes away', () => {
    const key = pageStatusKey('w4', 'p1')
    publishCollabReview(key, { undo: [undo('1', 1)] })
    clearCollabReview(key)
    expect(readCollabReview(key)).toEqual({ conflicts: [], undo: [] })
  })
})
