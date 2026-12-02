/**
 * The ahead-session offer (spec 10.61 SAH-001): offered only on an empty due queue, a stated and
 * bounded window, learning-step cards excluded, and read-only - asking for the offer writes nothing.
 * Runs against an isolated temp database that runs the migrations for real.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { cards, decks, getDb, revlog } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-ahead-')), 't.db')

const DAY = 86_400_000

let ahead: typeof import('@/server/handlers/review/ahead/route')
let owner: TestOwner
let deckId: number

const get = (query = '') => ahead.GET(owner.request(`/api/review/ahead${query}`))

async function body(res: Response): Promise<Record<string, unknown>> {
  return (await res.json()) as Record<string, unknown>
}

function seedCard(
  offsetDays: number,
  extra: { learningStep?: number; suspended?: boolean; buryUntil?: string | null } = {},
): number {
  const due = new Date(Date.now() + offsetDays * DAY).toISOString()
  return getDb()
    .insert(cards)
    .values({
      deckId,
      type: 'basic',
      content: { basic: { front: `front ${offsetDays}`, back: 'back' } } as never,
      tags: [],
      suspended: extra.suspended ?? false,
      buryUntil: extra.buryUntil ?? null,
      due,
      stability: 10,
      difficulty: 5,
      elapsedDays: 5,
      scheduledDays: 10,
      reps: 4,
      lapses: 0,
      state: 2,
      lastReview: new Date(Date.now() - 5 * DAY).toISOString(),
      learningStep: extra.learningStep ?? 0,
    })
    .returning()
    .all()[0]!.id
}

beforeAll(async () => {
  owner = await makeTestOwner()
  ahead = await import('@/server/handlers/review/ahead/route')
  deckId = getDb()
    .insert(decks)
    .values({
      name: 'ahead',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    } as never)
    .returning()
    .all()[0]!.id
})

beforeEach(() => {
  getDb().delete(cards).run()
})

describe('the offer exists only on an empty due queue', () => {
  it('refuses while a card is due, and says how many', async () => {
    seedCard(-1)
    seedCard(1)
    const res = await get('?days=3')
    expect(res.status).toBe(200)
    const json = await body(res)
    expect(json.ok).toBe(false)
    expect(json.reason).toBe('queue_not_empty')
    expect(json.dueCount).toBe(1)
  })

  it('offers when nothing is due today', async () => {
    seedCard(1)
    seedCard(2)
    const json = await body(await get('?days=3'))
    expect(json.ok).toBe(true)
    expect(json.dueCount).toBe(0)
    expect(json.windowDays).toBe(3)
    expect((json.days as { day: string; count: number }[]).length).toBe(2)
    expect((json.cards as unknown[]).length).toBe(2)
  })
})

describe('the window is stated and bounded', () => {
  it('refuses 0 and 30 days instead of clamping', async () => {
    seedCard(1)
    expect((await body(await get('?days=0'))).reason).toBe('bad_window')
    expect((await body(await get('?days=30'))).reason).toBe('bad_window')
    expect((await body(await get('?days=2.5'))).reason).toBe('bad_window')
  })

  it('takes only the cards inside the window', async () => {
    seedCard(1)
    seedCard(2)
    seedCard(5)
    const json = await body(await get('?days=2'))
    expect((json.cards as unknown[]).length).toBe(2)
    expect(json.windowDays).toBe(2)
  })

  it('refuses a window that holds nothing', async () => {
    seedCard(20)
    expect((await body(await get('?days=3'))).reason).toBe('nothing_ahead')
  })

  it('defaults to three days when no window is given', async () => {
    seedCard(1)
    const json = await body(await get())
    expect(json.windowDays).toBe(3)
  })
})

describe('cards that must never join', () => {
  it('excludes a card mid-learning', async () => {
    seedCard(1)
    seedCard(1, { learningStep: 2 })
    const json = await body(await get('?days=3'))
    expect((json.cards as unknown[]).length).toBe(1)
  })

  it('excludes suspended and buried cards', async () => {
    seedCard(1)
    seedCard(1, { suspended: true })
    seedCard(1, { buryUntil: new Date(Date.now() + DAY).toISOString() })
    const json = await body(await get('?days=3'))
    expect((json.cards as unknown[]).length).toBe(1)
  })
})

describe('asking for the offer writes nothing', () => {
  it('leaves the card dates and the review log alone', async () => {
    const id = seedCard(1)
    const before = getDb().select().from(cards).where(eq(cards.id, id)).all()[0]!
    const logBefore = getDb().select().from(revlog).all().length
    await get('?days=3')
    const after = getDb().select().from(cards).where(eq(cards.id, id)).all()[0]!
    expect(after.due).toBe(before.due)
    expect(after.reps).toBe(before.reps)
    expect(getDb().select().from(revlog).all().length).toBe(logBefore)
  })
})

describe('the URL exists, not just the handler', () => {
  it('the app/api shim re-exports GET, so the route is reachable in the running app', async () => {
    const shim = await import('../app/api/review/ahead/route')
    expect(typeof shim.GET).toBe('function')
    expect(shim.runtime).toBe('nodejs')
  })
})

describe('access', () => {
  it('refuses a request with no session', async () => {
    const bare = new Request('http://localhost:3000/api/review/ahead?days=3', {
      headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
    })
    const res = await ahead.GET(bare)
    expect(res.status).toBe(401)
  })
})
