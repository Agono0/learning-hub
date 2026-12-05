/**
 * GET /api/cards/:id/explanation (spec 10.36 DBG-001): the route reads the card, its newest revlog
 * row and the deck's pause, and hands them to the core chain. Two things matter here — the route
 * refuses a caller with no principal, and the answer's numbers are the stored rows, not a recompute.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-explain-')), 'db.sqlite')

let H: {
  route: typeof import('@/server/handlers/cards/[id]/explanation/route')
  db: typeof import('@learning-hub/db')
}
const ctx = (id: string | number) => ({ params: Promise.resolve({ id: String(id) }) })

// The route decides "today" from the clock, so the fixture's due date is computed from it too:
// a hardcoded date turns this test red the day it arrives. offsetMinutes=0 keeps the day UTC.
const DAY_MS = 86_400_000
const dueAt = new Date(Date.now() + 2 * DAY_MS).toISOString()
const dueDay = dueAt.slice(0, 10)

const get = async (id: string | number, headers: Record<string, string> = ownerHeaders()) =>
  H.route.GET(
    new Request(`http://localhost/api/cards/${id}/explanation?offsetMinutes=0`, { headers }),
    ctx(id),
  )

let reviewedCardId = 0
let newCardId = 0
let suspendedCardId = 0
let pausedDeckCardId = 0

beforeAll(async () => {
  H = {
    route: await import('@/server/handlers/cards/[id]/explanation/route'),
    db: await import('@learning-hub/db'),
  }
  const { db, decks, cards, revlog } = H.db
  const [deck] = db.insert(decks).values({ name: 'Explain' }).returning().all()
  const [pausedDeck] = db
    .insert(decks)
    .values({ name: 'Paused', pausedUntil: '2999-01-01T00:00:00.000Z' })
    .returning()
    .all()

  const mkCard = (over: Record<string, unknown> = {}) => {
    const [row] = db
      .insert(cards)
      .values({
        deckId: deck!.id,
        type: 'basic',
        content: { front: 'q', back: 'a' } as never,
        due: dueAt,
        state: 2,
        reps: 3,
        lastReview: '2026-11-28T05:00:00.000Z',
        scheduledDays: 4,
        elapsedDays: 3,
        ...over,
      })
      .returning()
      .all()
    return row!.id
  }

  reviewedCardId = mkCard()
  db.insert(revlog)
    .values({
      id: Date.now(),
      cardId: reviewedCardId,
      rating: 3,
      state: 2,
      elapsedDays: 3,
      scheduledDays: 4,
      timeMs: 4200,
      reviewedAt: '2026-11-28T05:00:00.000Z',
      retrievability: 0.9,
    })
    .run()

  newCardId = mkCard({ state: 0, reps: 0, lastReview: null, scheduledDays: 0, elapsedDays: 0 })
  suspendedCardId = mkCard({ suspended: true })
  pausedDeckCardId = mkCard({ deckId: pausedDeck!.id })
})

describe('GET /api/cards/:id/explanation', () => {
  it('refuses a caller with no principal', async () => {
    const res = await get(reviewedCardId, {})
    expect(res.status).toBe(401)
  })

  it('walks a reviewed card from its stored grade to its due day', async () => {
    const res = await get(reviewedCardId)
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      verdict: string
      dueDay: string
      steps: { key: string; field: string | null; values: Record<string, unknown> }[]
    }
    expect(body.verdict).toBe('not-due')
    expect(body.dueDay).toBe(dueDay)
    const interval = body.steps.find((s) => s.field === 'revlog.scheduled_days')
    expect(interval?.values).toMatchObject({ days: 4, elapsed: 3 })
    const grade = body.steps.find((s) => s.field === 'revlog.rating')
    expect(grade?.values).toMatchObject({ rating: 3 })
  })

  it('gives a new card, a suspended card and a paused deck each their own shape', async () => {
    const asJson = async (id: number) => (await (await get(id)).json()) as { verdict: string }
    expect((await asJson(newCardId)).verdict).toBe('new')
    expect((await asJson(suspendedCardId)).verdict).toBe('suspended')
    expect((await asJson(pausedDeckCardId)).verdict).toBe('deck-paused')
  })

  it('rejects a bad id and an unknown card', async () => {
    expect((await get('abc')).status).toBe(400)
    expect((await get(999999)).status).toBe(404)
  })
})
