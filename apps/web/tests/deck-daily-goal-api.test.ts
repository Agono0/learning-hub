/**
 * A daily review goal per deck (spec 10.110 DGT-001): the owner header is required, a deck with no
 * goal answers none, setting one answers progress against today's real reviews, and the suggestion
 * only appears once the deck has history.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb, revlog } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-goal-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/decks/[id]/daily-goal/route')
let owner: TestOwner
let deckId: number
let cardIds: number[]

const get = (id = deckId) => R.GET(owner.request(`/api/decks/${id}/daily-goal`, { method: 'GET' }))
const put = (goal: number | null, id = deckId) =>
  R.PUT(owner.request(`/api/decks/${id}/daily-goal`, { method: 'PUT', json: { goal } }))

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/decks/[id]/daily-goal/route')
  const db = getDb()
  deckId = db.insert(decks).values({ name: 'Goal drill' }).returning().all()[0]!.id
  cardIds = []
  for (let i = 0; i < 3; i += 1) {
    cardIds.push(
      db
        .insert(cards)
        .values({
          deckId,
          type: 'basic',
          due: '2020-01-01T00:00:00.000Z',
          content: { basic: { front: `q${i}`, back: 'a' } } as never,
        })
        .returning()
        .all()[0]!.id,
    )
  }
})

describe('/api/decks/:id/daily-goal', () => {
  it('requires the owner header', async () => {
    const res = await R.GET(
      new Request(`http://localhost:3000/api/decks/${deckId}/daily-goal`, { method: 'GET' }),
    )
    expect(res.status).toBe(401)
  })

  it('answers no goal and no suggestion for a fresh deck (DGT-001.5, DGT-002.2)', async () => {
    const body = (await (await get()).json()) as {
      goal: number | null
      done: number
      progress: { mode: string }
      suggestion: unknown
    }
    expect(body.goal).toBeNull()
    expect(body.done).toBe(0)
    expect(body.progress.mode).toBe('none')
    expect(body.suggestion).toBeNull()
  })

  it('sets a goal and reports progress against today’s real reviews', async () => {
    const now = new Date().toISOString()
    for (const cardId of cardIds) {
      getDb()
        .insert(revlog)
        .values({
          id: Date.now() + cardId,
          cardId,
          rating: 3,
          state: 2,
          elapsedDays: 1,
          scheduledDays: 2,
          timeMs: 1200,
          reviewedAt: now,
        })
        .run()
    }
    const saved = (await (await put(30)).json()) as { goal: number | null }
    expect(saved.goal).toBe(30)

    const body = (await (await get()).json()) as {
      goal: number
      done: number
      progress: { mode: string; percent: number; met: boolean }
      suggestion: { goal: number; windowDays: number } | null
    }
    expect(body.goal).toBe(30)
    expect(body.done).toBe(3)
    expect(body.progress.mode).toBe('progress')
    expect(body.progress.percent).toBe(10)
    expect(body.progress.met).toBe(false)
    expect(body.suggestion).not.toBeNull()
    expect(body.suggestion!.windowDays).toBe(28)
  })

  it('clears the goal back to none', async () => {
    const cleared = (await (await put(null)).json()) as { goal: number | null }
    expect(cleared.goal).toBeNull()
    const body = (await (await get()).json()) as { progress: { mode: string } }
    expect(body.progress.mode).toBe('none')
  })

  it('answers 404 for a deck that does not exist', async () => {
    const res = await get(999_999)
    expect(res.status).toBe(404)
  })
})
