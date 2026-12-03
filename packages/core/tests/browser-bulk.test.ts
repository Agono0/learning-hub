import { describe, expect, it } from 'vitest'
import {
  CONFIRM_WORDS,
  cleanBulkTags,
  confirmMatches,
  isUndoable,
  planBulk,
  planUndo,
  previewFingerprint,
  previewOf,
  requestProblem,
  undoRecordOf,
  withMissing,
  type BulkCardRow,
  type BulkUndoRecord,
} from '../src/browser/bulk'

const NOW = new Date('2026-12-03T09:00:00.000Z')

const card = (id: number, extra: Partial<BulkCardRow> = {}): BulkCardRow => ({
  id,
  deckId: 1,
  tags: [],
  suspended: false,
  buryUntil: null,
  lastReview: null,
  ...extra,
})

describe('the count a bulk action shows is the count it changes (CBR-003 rule 2)', () => {
  it('subtracts a card that is already suspended from the change count', () => {
    const rows = [card(1), card(2, { suspended: true }), card(3)]
    const plan = planBulk({ action: 'suspend' }, rows, NOW)
    expect(plan.changed.map((c) => c.id)).toEqual([1, 3])
    expect(plan.unchanged).toEqual([2])
    const preview = previewOf(plan, { total: rows.length })
    expect(preview.total).toBe(3)
    expect(preview.willChange).toBe(2)
    expect(preview.unchanged).toBe(1)
  })

  it('does not count a card that is already in the target deck', () => {
    const plan = planBulk(
      { action: 'move-deck', deckId: 4 },
      [card(1), card(2, { deckId: 4 })],
      NOW,
    )
    expect(plan.changed.map((c) => c.id)).toEqual([1])
    expect(plan.unchanged).toEqual([2])
  })

  it('does not count a tag that is already there, and does not store it twice', () => {
    const plan = planBulk(
      { action: 'add-tags', tags: ['Biology'] },
      [card(1, { tags: ['biology'] }), card(2, { tags: ['Chemistry'] })],
      NOW,
    )
    expect(plan.changed.map((c) => c.id)).toEqual([2])
    expect(plan.changed[0]!.after.tags).toEqual(['Chemistry', 'Biology'])
  })

  it('reports ids the read did not return instead of dropping them', () => {
    const plan = withMissing(planBulk({ action: 'suspend' }, [card(1)], NOW), [1, 2, 3])
    expect(plan.missing).toEqual([2, 3])
    expect(previewOf(plan, { total: 3 }).missing).toBe(2)
  })

  it('carries a floor marker through, so a truncated read is never shown as a total', () => {
    const plan = planBulk({ action: 'suspend' }, [card(1)], NOW)
    expect(previewOf(plan, { total: 10_000, totalIsFloor: true }).totalIsFloor).toBe(true)
  })
})

describe('a delete counts every row it was given as a change', () => {
  it('never reports a deleted row as unchanged, because the row will not exist', () => {
    const plan = planBulk({ action: 'delete' }, [card(1), card(2, { suspended: true })], NOW)
    expect(plan.changed.map((c) => c.id)).toEqual([1, 2])
    expect(plan.unchanged).toEqual([])
    expect(plan.changed[0]!.before.suspended).toBe(false)
  })
})

describe('bury and tag actions refuse what cannot be done rather than doing half', () => {
  it('skips a bury date in the past', () => {
    const plan = planBulk({ action: 'bury', until: '2026-12-01T00:00:00.000Z' }, [card(1)], NOW)
    expect(plan.changed).toEqual([])
    expect(plan.skipped).toEqual([{ id: 1, reason: 'past-date' }])
  })

  it('treats a bury that ends before the current one as no change', () => {
    const plan = planBulk(
      { action: 'bury', until: '2026-12-05T00:00:00.000Z' },
      [card(1, { buryUntil: '2026-12-20T00:00:00.000Z' })],
      NOW,
    )
    expect(plan.changed).toEqual([])
    expect(plan.unchanged).toEqual([1])
  })

  it('skips every row when one tag in the request is unusable', () => {
    const plan = planBulk({ action: 'add-tags', tags: ['ok', ''] }, [card(1), card(2)], NOW)
    expect(plan.changed).toEqual([])
    expect(plan.skipped.map((s) => s.reason)).toEqual(['invalid-tag', 'invalid-tag'])
  })

  it('names the problem in the request before any row is read', () => {
    expect(requestProblem({ action: 'bury', until: '2020-01-01T00:00:00.000Z' }, NOW)).toBe(
      'bury date is in the past',
    )
    expect(requestProblem({ action: 'move-deck', deckId: 0 }, NOW)).toBe('deck')
    expect(requestProblem({ action: 'add-tags', tags: ['  '] }, NOW)).toBe('tag')
    expect(requestProblem({ action: 'suspend' }, NOW)).toBeNull()
  })

  it('trims a leading hash and drops a repeated tag', () => {
    const cleaned = cleanBulkTags(['#Biology', ' biology ', 'Biology'])
    expect(cleaned.tags).toEqual(['Biology'])
    expect(cleaned.rejected).toEqual([])
  })

  it('refuses a tag past the length cap instead of storing a truncated one', () => {
    const long = 'x'.repeat(41)
    expect(cleanBulkTags([long]).rejected).toEqual([long])
  })
})

describe('undo is offered only where it can be honest (CBR-003 rules 6 and 7)', () => {
  const suspendAll = (): BulkUndoRecord => {
    const plan = planBulk({ action: 'suspend' }, [card(1), card(2)], NOW)
    return undoRecordOf(plan, NOW)
  }

  it('refuses a delete outright, because the review history leaves with the cards', () => {
    expect(isUndoable('delete')).toBe(false)
    const record: BulkUndoRecord = {
      action: 'delete',
      at: NOW.toISOString(),
      cards: [
        {
          id: 1,
          before: { deckId: 1, tags: [], suspended: false, buryUntil: null },
          after: { deckId: 1, tags: [], suspended: false, buryUntil: null },
        },
      ],
    }
    expect(planUndo(record, [card(1)]).refused).toBe('not-undoable')
  })

  it('restores the before state when nothing has moved since', () => {
    const record = suspendAll()
    const current = [card(1, { suspended: true }), card(2, { suspended: true })]
    const undo = planUndo(record, current)
    expect(undo.refused).toBeNull()
    expect(undo.restore.map((c) => c.id)).toEqual([1, 2])
    expect(undo.restore[0]!.after.suspended).toBe(false)
  })

  it('refuses the whole undo once an affected card has been reviewed, and names it', () => {
    const record = suspendAll()
    const current = [
      card(1, { suspended: true, lastReview: '2026-12-03T10:00:00.000Z' }),
      card(2, { suspended: true }),
    ]
    const undo = planUndo(record, current)
    expect(undo.refused).toBe('reviewed-since')
    expect(undo.reviewedSince).toEqual([1])
    expect(undo.restore).toEqual([])
  })

  it('accepts a card reviewed before the action', () => {
    const record = suspendAll()
    const current = [
      card(1, { suspended: true, lastReview: '2026-12-02T10:00:00.000Z' }),
      card(2, { suspended: true }),
    ]
    expect(planUndo(record, current).refused).toBeNull()
  })

  it('skips a card that changed in another way instead of clobbering it', () => {
    const record = suspendAll()
    const current = [
      card(1, { suspended: true, tags: ['edited-elsewhere'] }),
      card(2, { suspended: true }),
    ]
    const undo = planUndo(record, current)
    expect(undo.skipped).toEqual([{ id: 1, reason: 'changed-since' }])
    expect(undo.restore.map((c) => c.id)).toEqual([2])
  })

  it('reports a card that no longer exists rather than failing the batch', () => {
    const record = suspendAll()
    const undo = planUndo(record, [card(2, { suspended: true })])
    expect(undo.skipped).toEqual([{ id: 1, reason: 'missing' }])
    expect(undo.restore.map((c) => c.id)).toEqual([2])
  })

  it('has nothing to undo when the action changed nothing', () => {
    const record = undoRecordOf(
      planBulk({ action: 'suspend' }, [card(1, { suspended: true })], NOW),
      NOW,
    )
    expect(planUndo(record, [card(1, { suspended: true })]).refused).toBe('nothing-to-undo')
  })
})

describe('a preview can prove the rows have not moved since it counted them', () => {
  it('is stable for the same plan and changes when a row does', () => {
    const plan = planBulk({ action: 'suspend' }, [card(1), card(2)], NOW)
    const same = planBulk({ action: 'suspend' }, [card(2), card(1)], NOW)
    expect(previewFingerprint(plan, 'deck=1')).toBe(previewFingerprint(same, 'deck=1'))
    const moved = planBulk({ action: 'suspend' }, [card(1, { suspended: true }), card(2)], NOW)
    expect(previewFingerprint(moved, 'deck=1')).not.toBe(previewFingerprint(plan, 'deck=1'))
  })

  it('changes with the query, so a different filter is a different promise', () => {
    const plan = planBulk({ action: 'suspend' }, [card(1)], NOW)
    expect(previewFingerprint(plan, 'deck=1')).not.toBe(previewFingerprint(plan, 'deck=2'))
  })
})

describe('the typed delete confirmation is the action word in the reader language (CBR-003 rule 4)', () => {
  it('accepts the word in English regardless of case and spacing', () => {
    expect(confirmMatches(' Delete ', 'en')).toBe(true)
    expect(confirmMatches('del', 'en')).toBe(false)
  })

  it('accepts the Arabic word for an Arabic reader and refuses the English one', () => {
    expect(CONFIRM_WORDS.ar).not.toBe(CONFIRM_WORDS.en)
    expect(confirmMatches(CONFIRM_WORDS.ar, 'ar')).toBe(true)
    expect(confirmMatches('delete', 'ar')).toBe(false)
  })
})
