/**
 * PLN-124 at the data edge: cram mode reads review times from the log, refuses outside its window,
 * and keeps the per-day ceiling the normal plan used.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { initDb, setDb, type LearningHubDB } from '../src/index'
import { cards, decks, revlog, revlogUndos } from '../src/schema'
import { loadCardTiming, runExamPrep } from '../src/repos/exam-prep'

let db: LearningHubDB
const NOW = new Date('2026-11-29T09:00:00.000Z')
const dayKey = (n: number) => new Date(NOW.getTime() + n * 86_400_000).toISOString().slice(0, 10)

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-cram-')), 'c.db') })
  setDb(db)
})

beforeEach(() => {
  db.delete(revlogUndos).run()
  db.delete(revlog).run()
  db.delete(cards).run()
  db.delete(decks).run()
})

const addDeck = (name: string) => db.insert(decks).values({ name }).returning().get()

const addCard = (deckId: number, over: Partial<typeof cards.$inferInsert> = {}) =>
  db
    .insert(cards)
    .values({
      deckId,
      type: 'basic',
      content: { front: 'f', back: 'b' } as never,
      due: '2026-11-02T00:00:00.000Z',
      state: 2,
      stability: 8,
      difficulty: 5,
      reps: 4,
      lastReview: '2026-11-20T10:00:00.000Z',
      ...over,
    })
    .returning()
    .get()

let nextRevlogId = 1
const addReview = (cardId: number, timeMs: number, reviewedAt = '2026-11-25T10:00:00.000Z') => {
  const id = nextRevlogId++
  db.insert(revlog)
    .values({
      id,
      cardId,
      rating: 3,
      state: 2,
      elapsedDays: 2,
      scheduledDays: 3,
      timeMs,
      reviewedAt,
    })
    .run()
  return id
}

const query = (over: Record<string, unknown> = {}) => ({
  date: dayKey(2),
  target: 0.85,
  perDay: 5,
  minGain: 0.01,
  maxReviewsPerCard: 3,
  ...over,
})

describe('cram mode (PLN-124)', () => {
  it('reads a median answer time per card and drops unusable ones', () => {
    const d = addDeck('Biology')
    const measured = addCard(d.id)
    const unusable = addCard(d.id)
    addReview(measured.id, 10_000)
    addReview(measured.id, 20_000)
    addReview(measured.id, 30_000)
    addReview(unusable.id, 400)
    addReview(unusable.id, 400_000)
    const timing = loadCardTiming([measured.id, unusable.id])
    expect(timing).toEqual([{ cardId: measured.id, medianSeconds: 20 }])
  })

  it('leaves an undone review out of the median', () => {
    const d = addDeck('D')
    const c = addCard(d.id)
    const undone = addReview(c.id, 60_000)
    addReview(c.id, 10_000)
    db.insert(revlogUndos).values({ revlogId: undone, cardId: c.id }).run()
    expect(loadCardTiming([c.id])).toEqual([{ cardId: c.id, medianSeconds: 10 }])
  })

  it('builds a cram plan inside the window and keeps the ceiling', async () => {
    const d = addDeck('Chemistry')
    const measured = addCard(d.id)
    addCard(d.id)
    addReview(measured.id, 15_000)
    const run = await runExamPrep(query({ mode: 'cram' }), { db, now: NOW })
    expect(run.ok).toBe(true)
    if (!run.ok) return
    expect(run.value.plan.mode).toBe('cram')
    expect(run.value.plan.cram).toMatchObject({ rankedBy: 'gain-per-minute', perDay: 5 })
    expect(run.value.plan.options.perDay).toBe(5)
    // The card with no review time is ranked on the overall median and counted (rule 3).
    expect(run.value.plan.cram!.estimatedCards).toBe(1)
    for (const day of run.value.plan.days) expect(day.reviews.length).toBeLessThanOrEqual(5)
  })

  it('refuses outside the window with the sentence the screen shows', async () => {
    const d = addDeck('Physics')
    addCard(d.id)
    const run = await runExamPrep(query({ mode: 'cram', date: dayKey(30) }), { db, now: NOW })
    expect(run.ok).toBe(false)
    if (run.ok) return
    expect(run.status).toBe(422)
    expect(run.error).toContain('Cram mode opens 3 days before the exam')
  })

  it('leaves the normal plan without a cram summary', async () => {
    const d = addDeck('History')
    addCard(d.id)
    const run = await runExamPrep(query(), { db, now: NOW })
    expect(run.ok).toBe(true)
    if (!run.ok) return
    expect(run.value.plan.mode).toBeUndefined()
    expect(run.value.plan.cram).toBeUndefined()
  })
})
