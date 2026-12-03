/**
 * PLN-325 storage: one saved plan per exam, replaced on recompute, and a discard that removes the
 * blocks an accepted plan created and states how many.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const dbPath = join(mkdtempSync(join(tmpdir(), 'lh-saved-plans-')), 's.db')

let dbm: typeof import('../src/index')

beforeAll(async () => {
  process.env.LEARNING_HUB_DB = dbPath
  dbm = await import('../src/index')
  await dbm.initDb({ path: dbPath })
})

describe('saved exam plans', () => {
  it('saves a plan and replaces it on recompute instead of adding a second', () => {
    const first = dbm.saveExamPlan({
      examId: 11,
      computedAt: '2026-12-01T09:00:00.000Z',
      assumptions: { plannedReviews: 120 },
    })
    expect(first.examId).toBe(11)
    const second = dbm.saveExamPlan({
      examId: 11,
      computedAt: '2026-12-02T09:00:00.000Z',
      assumptions: { plannedReviews: 90 },
    })
    expect(second.id).toBe(first.id)
    expect(dbm.listSavedExamPlans()).toHaveLength(1)
    expect(dbm.getSavedExamPlan(11)?.computedAt).toBe('2026-12-02T09:00:00.000Z')
  })

  it('discards an accepted plan, removes its blocks and states how many', () => {
    dbm.acceptExamPlan({
      examId: 12,
      examTitle: 'Biology final',
      acceptedAt: '2026-12-01T09:00:00.000Z',
      plannedReviews: 60,
      blocks: [
        {
          date: '2026-12-02',
          startMinute: 540,
          endMinute: 570,
          minutes: 30,
          label: 'Biology final',
        },
        {
          date: '2026-12-03',
          startMinute: 540,
          endMinute: 555,
          minutes: 15,
          label: 'Biology final',
        },
      ],
    })
    dbm.saveExamPlan({
      examId: 12,
      computedAt: '2026-12-01T09:00:00.000Z',
      assumptions: { plannedReviews: 60 },
      acceptedAt: '2026-12-01T09:00:00.000Z',
    })
    const result = dbm.discardSavedPlan(12)
    expect(result).toEqual({ discarded: true, blocksRemoved: 2 })
    expect(dbm.getSavedExamPlan(12)).toBeNull()
    expect(dbm.getPlanAcceptance(12)).toBeNull()
    expect(dbm.listPlannedBlocks({ from: '2026-12-02', to: '2026-12-03' })).toHaveLength(0)
  })

  it('reports nothing discarded for an exam with no saved plan', () => {
    expect(dbm.discardSavedPlan(999)).toEqual({ discarded: false, blocksRemoved: 0 })
  })

  it('counts the cards reviewed and added since a timestamp', () => {
    const db = dbm.getDb()
    const deck = db.insert(dbm.decks).values({ name: 'D' }).returning().get()
    db.insert(dbm.cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        content: { front: 'f', back: 'b' } as never,
        due: '2026-12-01T00:00:00.000Z',
        lastReview: '2026-12-05T10:00:00.000Z',
        createdAt: '2026-12-05T10:00:00.000Z',
      })
      .run()
    expect(dbm.countCardsReviewedSince('2026-12-04T00:00:00.000Z')).toBe(1)
    expect(dbm.countCardsReviewedSince('2026-12-06T00:00:00.000Z')).toBe(0)
    expect(dbm.countCardsAddedSince('2026-12-04T00:00:00.000Z')).toBe(1)
  })
})
