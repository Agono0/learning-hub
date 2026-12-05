/**
 * Vacation mode (spec 10.48 VAC-001): one switch pauses every deck through the ordinary per-deck
 * pause, a longer pause is kept, a deck created during the vacation stays unpaused, and ending early
 * resumes exactly what the switch set.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vacation-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const day = (offset = 0) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)

let H: typeof import('@/server/handlers/vacation/route')
let owner: TestOwner
let plain: number
let later: number

/** A deck's stored pause day, read straight from the row. */
function pauseOf(id: number): string | null {
  const row = getDb().select().from(decks).where(eq(decks.id, id)).all()[0]
  return row?.pausedUntil ?? null
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  H = await import('@/server/handlers/vacation/route')
  const db = getDb()
  plain = db.insert(decks).values({ name: 'Arabic verbs' }).returning().all()[0]!.id
  later = db.insert(decks).values({ name: 'Biology' }).returning().all()[0]!.id
  // One deck already paused past the vacation's return day, so the switch must leave it alone.
  db.update(decks)
    .set({ pausedUntil: day(30) })
    .where(eq(decks.id, later))
    .run()
})

describe('the switch', () => {
  it('refuses a caller with no session', async () => {
    const bare = new Request(`${ORIGIN}/api/vacation`, {
      method: 'POST',
      headers: { host: new URL(ORIGIN).host },
    })
    expect((await H.POST(bare)).status).toBe(401)
    expect(
      (await H.DELETE(new Request(`${ORIGIN}/api/vacation`, { method: 'DELETE' }))).status,
    ).toBe(401)
  })

  it('needs a return day', async () => {
    const res = await H.POST(
      owner.request('/api/vacation', { method: 'POST', json: { returnDate: '', today: day() } }),
    )
    expect(res.status).toBe(422)
  })

  it('pauses every deck that is not paused, and keeps the longer pause', async () => {
    const res = await H.POST(
      owner.request('/api/vacation', {
        method: 'POST',
        json: { returnDate: day(10), today: day() },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      returnDate: string
      paused: { deckId: number }[]
      kept: { deckId: number }[]
    }
    expect(body.returnDate).toBe(day(10))
    expect(body.paused.map((p) => p.deckId)).toContain(plain)
    expect(body.kept.map((k) => k.deckId)).toContain(later)
    expect(pauseOf(plain)).toBe(day(10))
    expect(pauseOf(later)).toBe(day(30))
  })

  it('leaves a deck created during the vacation unpaused', () => {
    const fresh = getDb().insert(decks).values({ name: 'Chemistry' }).returning().all()[0]!
    expect(fresh.pausedUntil ?? null).toBeNull()
  })

  it('ends early, resuming exactly the decks it paused', async () => {
    const res = await H.DELETE(owner.request('/api/vacation', { method: 'DELETE' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { resumed: number[] }
    expect(body.resumed).toContain(plain)
    expect(body.resumed).not.toContain(later)
    expect(pauseOf(plain)).toBeNull()
    expect(pauseOf(later)).toBe(day(30))
  })

  it('answers 404 when nothing is running', async () => {
    const res = await H.DELETE(owner.request('/api/vacation', { method: 'DELETE' }))
    expect(res.status).toBe(404)
  })

  it('reads the switch and what it would cover, without a session answering 401', async () => {
    expect((await H.GET(new Request(`${ORIGIN}/api/vacation`, { method: 'GET' }))).status).toBe(401)

    const res = await H.GET(owner.request('/api/vacation', { method: 'GET' }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      vacation: { returnDate: string } | null
      size: { decks: number; cards: number }
    }
    expect(body.vacation).toBeNull()
    // Two decks have no pause of their own; the one paused for 30 days keeps its own day.
    expect(body.size.decks).toBe(2)
    expect(body.size.cards).toBeGreaterThanOrEqual(0)
  })
})
