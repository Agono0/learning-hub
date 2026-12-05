/**
 * An undo record is a client-supplied document. `before` is what the caller says the card looked
 * like, and `at` is what the caller says the action happened at, so neither can be taken as fact.
 *
 * Two guards keep the undo path from being a general card writer:
 *
 * - the record may only restore the field its action owns (a move-deck undo cannot un-suspend a
 *   card, a suspend undo cannot move it), and
 * - the record's time may not be in the future, because the reviewed-since guard is the only thing
 *   standing between a stale record and a review that would be discarded, and comparing against a
 *   future timestamp makes it never fire.
 */
import { describe, expect, it } from 'vitest'
import {
  planBulk,
  planUndo,
  undoRecordOf,
  type CardBulkRequest,
  type BulkCardRow,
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

describe('an undo restores only the field its action owns', () => {
  it('skips a move-deck record that also claims to un-suspend the card', () => {
    const record = {
      action: 'move-deck' as const,
      at: NOW.toISOString(),
      cards: [
        {
          id: 1,
          // The card is in deck 4 and not suspended. The caller says the move also cleared
          // `suspended`, which move-deck cannot do, so this is not a record of a move.
          before: { deckId: 2, tags: [], suspended: true, buryUntil: null },
          after: { deckId: 4, tags: [], suspended: false, buryUntil: null },
        },
      ],
    }
    const undo = planUndo(record, [card(1, { deckId: 4 })])
    expect(undo.refused).toBeNull()
    expect(undo.restore).toEqual([])
    expect(undo.skipped).toEqual([{ id: 1, reason: 'illegal-delta' }])
  })

  it('skips a suspend record that also claims to move the card to another deck', () => {
    const record = {
      action: 'suspend' as const,
      at: NOW.toISOString(),
      cards: [
        {
          id: 1,
          before: { deckId: 9, tags: [], suspended: false, buryUntil: null },
          after: { deckId: 1, tags: [], suspended: true, buryUntil: null },
        },
      ],
    }
    const undo = planUndo(record, [card(1, { suspended: true })])
    expect(undo.restore).toEqual([])
    expect(undo.skipped).toEqual([{ id: 1, reason: 'illegal-delta' }])
  })

  it('still restores a real move-deck record, which changes only the deck', () => {
    const plan = planBulk({ action: 'move-deck', deckId: 4 }, [card(1, { deckId: 2 })], NOW)
    const undo = planUndo(undoRecordOf(plan, NOW), [card(1, { deckId: 4 })])
    expect(undo.refused).toBeNull()
    expect(undo.skipped).toEqual([])
    expect(undo.restore.map((change) => change.id)).toEqual([1])
    expect(undo.restore[0]!.after.deckId).toBe(2)
  })

  it('still restores a real tag record, which changes only the tags', () => {
    const plan = planBulk({ action: 'add-tags', tags: ['Biology'] }, [card(1)], NOW)
    const undo = planUndo(undoRecordOf(plan, NOW), [card(1, { tags: ['Biology'] })])
    expect(undo.restore.map((change) => change.id)).toEqual([1])
    expect(undo.restore[0]!.after.tags).toEqual([])
  })
})

describe('an undo record cannot move its own clock', () => {
  it('refuses a record whose time is in the future, which would switch reviewed-since off', () => {
    const plan = planBulk({ action: 'suspend' }, [card(1)], NOW)
    const record = undoRecordOf(plan, new Date('2027-12-03T09:00:00.000Z'))
    const undo = planUndo(record, [
      card(1, { suspended: true, lastReview: '2026-12-03T09:30:00.000Z' }),
    ])
    expect(undo.refused).toBe('invalid-time')
    expect(undo.restore).toEqual([])
  })

  it('refuses a record whose time cannot be read at all', () => {
    const plan = planBulk({ action: 'suspend' }, [card(1)], NOW)
    const record = { ...undoRecordOf(plan, NOW), at: 'not a time' }
    const undo = planUndo(record, [card(1, { suspended: true })])
    expect(undo.refused).toBe('invalid-time')
  })

  it('still refuses a card that was reviewed after the action', () => {
    const plan = planBulk({ action: 'suspend' }, [card(1)], NOW)
    const undo = planUndo(undoRecordOf(plan, NOW), [
      card(1, { suspended: true, lastReview: '2026-12-03T09:30:00.000Z' }),
    ])
    expect(undo.refused).toBe('reviewed-since')
    expect(undo.reviewedSince).toEqual([1])
  })
})

describe('the record the app itself mints is always a legal one', () => {
  // undoRecordOf (:378) builds the record from plan.changed, and planBulk builds every change as a
  // spread of the before state with one field replaced. So the guard above must never reject a
  // record the app produced - if this case ever fails, the guard is wrong, not the client.
  const cases: { request: CardBulkRequest; before: BulkCardRow; after: BulkCardRow }[] = [
    { request: { action: 'suspend' }, before: card(1), after: card(1, { suspended: true }) },
    {
      request: { action: 'unsuspend' },
      before: card(1, { suspended: true }),
      after: card(1),
    },
    {
      request: { action: 'bury', until: '2026-12-04T09:00:00.000Z' },
      before: card(1),
      after: card(1, { buryUntil: '2026-12-04T09:00:00.000Z' }),
    },
    {
      request: { action: 'move-deck', deckId: 4 },
      before: card(1),
      after: card(1, { deckId: 4 }),
    },
    {
      request: { action: 'add-tags', tags: ['Biology'] },
      before: card(1),
      after: card(1, { tags: ['Biology'] }),
    },
    {
      request: { action: 'remove-tags', tags: ['Biology'] },
      before: card(1, { tags: ['Biology'] }),
      after: card(1),
    },
  ]

  it('accepts every record undoRecordOf builds from a real plan', () => {
    for (const { request, before, after } of cases) {
      const plan = planBulk(request, [before], NOW)
      expect(plan.changed, `${request.action} should change the card`).toHaveLength(1)
      const undo = planUndo(undoRecordOf(plan, NOW), [after], new Date('2026-12-03T10:00:00.000Z'))
      expect(undo.refused, request.action).toBeNull()
      expect(undo.skipped, request.action).toEqual([])
      expect(
        undo.restore.map((change) => change.id),
        request.action,
      ).toEqual([1])
    }
  })
})
