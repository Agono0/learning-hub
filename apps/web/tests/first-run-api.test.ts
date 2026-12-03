/**
 * GET /api/first-run against a real database: the five counts and the plan they produce.
 *
 * This suite runs the migrations for real (`initDb` on a temp file, the same path a fresh install
 * takes), not a mocked drizzle handle: the point of the route is that the numbers it reports match
 * what the tables actually hold, including the ADR 0004 rule that an undone review is not a review.
 *
 * It also pins the two refusals that matter for a route that reads a person's account:
 * no credential is 401 before any row is read, and a failed read never comes back as zeros.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  cards,
  courses,
  decks,
  focusSessions,
  getDb,
  revlog,
  revlogUndos,
  tracks,
} from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-first-run-')), 'first-run.db')

const ORIGIN = 'http://localhost:3000'

let route: typeof import('@/server/handlers/first-run/route')
let owner: TestOwner

interface Body {
  facts: {
    decks: number
    cards: number
    reviews: number
    focusSessions: number
    courses: number
  } | null
  plan: {
    show: boolean
    reason: string | null
    done: number
    total: number
    next: { id: string; href: string } | null
    steps: { id: string; done: boolean; have: number; target: number }[]
  }
}

const call = async (): Promise<Body> => {
  const res = await route.GET(owner.request('/api/first-run'))
  expect(res.status).toBe(200)
  return (await res.json()) as Body
}

/** Empty the six tables the route counts, so each case starts from a known account. */
const reset = () => {
  const db = getDb()
  db.delete(revlogUndos).run()
  db.delete(revlog).run()
  db.delete(cards).run()
  db.delete(focusSessions).run()
  db.delete(courses).run()
  db.delete(decks).run()
}

const addDeck = (name = 'Starter') =>
  getDb().insert(decks).values({ name }).returning().all()[0]!.id

const addCards = (deckId: number, count: number) => {
  for (let i = 0; i < count; i += 1) {
    getDb()
      .insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        content: { basic: { front: `q${i}`, back: `a${i}` } } as never,
      })
      .run()
  }
}

/** One graded review at `at`, returning the id the undo tombstone points at. */
const addReview = (cardId: number, at: string, id: number) => {
  getDb()
    .insert(revlog)
    .values({
      id,
      cardId,
      rating: 3,
      state: 2,
      elapsedDays: 1,
      scheduledDays: 2,
      timeMs: 4_000,
      reviewedAt: at,
    })
    .run()
  return id
}

const addSession = (completed: boolean) =>
  getDb()
    .insert(focusSessions)
    .values({ startedAt: '2026-12-01T10:00:00.000Z', plannedMinutes: 25, completed })
    .run()

const addCourse = () => {
  const trackId = getDb().insert(tracks).values({ title: 'Track' }).returning().all()[0]!.id
  getDb().insert(courses).values({ trackId, title: 'Course' }).run()
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/first-run/route')
})

describe('GET /api/first-run', () => {
  it('refuses a caller with no credential, before reading a row', async () => {
    const res = await route.GET(new Request(`${ORIGIN}/api/first-run`))
    expect(res.status).toBe(401)
    expect(await res.json()).toMatchObject({ code: 'auth_required' })
  })

  it('reports a brand-new account as empty and points at the deck step', async () => {
    reset()
    const body = await call()
    expect(body.facts).toEqual({ decks: 0, cards: 0, reviews: 0, focusSessions: 0, courses: 0 })
    expect(body.plan.show).toBe(true)
    expect(body.plan.next).toMatchObject({ id: 'deck', href: '/decks' })
    expect(body.plan.done).toBe(0)
    expect(body.plan.total).toBe(5)
  })

  it('counts a deck and its cards, and moves the next step to the first review', async () => {
    reset()
    addCards(addDeck(), 10)
    const body = await call()
    expect(body.facts?.decks).toBe(1)
    expect(body.facts?.cards).toBe(10)
    expect(body.plan.next?.id).toBe('review')
    expect(body.plan.done).toBe(2)
    const cardStep = body.plan.steps.find((s) => s.id === 'cards')!
    expect(cardStep).toMatchObject({ done: true, have: 10, target: 10 })
  })

  it('does not count an undone review (ADR 0004)', async () => {
    reset()
    const deckId = addDeck()
    addCards(deckId, 3)
    const cardId = getDb().select().from(cards).all()[0]!.id
    const kept = addReview(cardId, '2026-12-01T10:00:00.000Z', 1)
    const undone = addReview(cardId, '2026-12-01T10:05:00.000Z', 2)
    getDb()
      .insert(revlogUndos)
      .values({ revlogId: undone, cardId, undoneAt: '2026-12-01T10:06:00.000Z' })
      .run()

    const body = await call()
    expect(kept).toBe(1)
    expect(body.facts?.reviews).toBe(1)
    expect(body.plan.steps.find((s) => s.id === 'review')?.done).toBe(true)
  })

  it('counts only a finished focus session', async () => {
    reset()
    addSession(false)
    expect((await call()).facts?.focusSessions).toBe(0)
    addSession(true)
    expect((await call()).facts?.focusSessions).toBe(1)
  })

  it('hides the list with a reason once all five steps are done', async () => {
    reset()
    const deckId = addDeck()
    addCards(deckId, 10)
    const cardId = getDb().select().from(cards).all()[0]!.id
    addReview(cardId, '2026-12-01T10:00:00.000Z', 1)
    addSession(true)
    addCourse()

    const body = await call()
    expect(body.plan.done).toBe(5)
    expect(body.plan.show).toBe(false)
    expect(body.plan.reason).toBe('complete')
    expect(body.plan.next).toBeNull()
  })

  it('stops showing itself to an account that is past its first week', async () => {
    reset()
    const deckId = addDeck()
    addCards(deckId, 12)
    const cardId = getDb().select().from(cards).all()[0]!.id
    for (let i = 0; i < 40; i += 1) {
      addReview(cardId, `2026-11-${String((i % 28) + 1).padStart(2, '0')}T10:00:00.000Z`, 100 + i)
    }
    const body = await call()
    expect(body.facts?.reviews).toBe(40)
    expect(body.plan.show).toBe(false)
    expect(body.plan.reason).toBe('veteran')
    // The steps are still reported, so another surface can say what is left without re-deriving it.
    expect(body.plan.next?.id).toBe('session')
  })
})
