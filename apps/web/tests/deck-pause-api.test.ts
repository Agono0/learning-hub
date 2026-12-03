/**
 * Pausing a deck until a date (spec 10.35 CFD-001 to CFD-003). A pause is a filter: no card row is
 * touched, the due queue leaves the deck out for the span, and the deck is back on the day it named.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, dueQueue, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-pause-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const day = (offsetDays = 0) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10)

const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

let H: typeof import('@/server/handlers/decks/[id]/pause/route')
let owner: TestOwner
let paused: number
let open: number

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  H = await import('@/server/handlers/decks/[id]/pause/route')
  const db = getDb()
  const deck = (name: string) => db.insert(decks).values({ name }).returning().all()[0]!.id
  paused = deck('Arabic verbs')
  open = deck('Biology')
  for (const deckId of [paused, open]) {
    db.insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        content: { basic: { front: 'q', back: 'a' } } as never,
      })
      .run()
  }
})

const pause = (id: number, body: unknown) =>
  H.POST(owner.request(`/api/decks/${id}/pause`, { method: 'POST', json: body }), segment(id))

describe('who may pause', () => {
  it('refuses a pause and an end without a session', async () => {
    const bare = (method: string) =>
      new Request(`${ORIGIN}/api/decks/${paused}/pause`, {
        method,
        headers: { host: new URL(ORIGIN).host },
      })
    expect((await H.POST(bare('POST'), segment(paused))).status).toBe(401)
    expect((await H.DELETE(bare('DELETE'), segment(paused))).status).toBe(401)
  })
})

describe('taking the pause', () => {
  it('needs a date, because an open-ended break is a suspend', async () => {
    const res = await pause(paused, { until: '', today: day() })
    expect(res.status).toBe(422)
    expect(((await res.json()) as { code: string }).code).toBe('date_required')
  })

  it('refuses a day that has already gone', async () => {
    const res = await pause(paused, { until: day(-2), today: day() })
    expect(res.status).toBe(422)
    expect(((await res.json()) as { code: string }).code).toBe('date_already_past')
  })

  it('refuses a deck that does not exist', async () => {
    const res = await pause(999_999, { until: day(7), today: day() })
    expect(res.status).toBe(404)
  })
})

describe('what a pause does', () => {
  it('writes nothing to a card, so unpausing restores exactly what was there', async () => {
    const before = getDb().select().from(cards).all()
    const res = await pause(paused, { until: day(14), today: day() })
    expect(res.status).toBe(200)
    expect(getDb().select().from(cards).all()).toEqual(before)
  })

  it('leaves the paused deck out of the queue and keeps the other', () => {
    const queue = dueQueue({ limit: 50 })
    const deckIds = queue.map((c) => c.deckId)
    expect(deckIds).not.toContain(paused)
    expect(deckIds).toContain(open)
  })

  it('lets due dates pass while paused, so the card is still due when it comes back', () => {
    const row = getDb()
      .select()
      .from(cards)
      .all()
      .find((c) => c.deckId === paused)
    expect(row?.due).toBe('2020-01-01T00:00:00.000Z')
  })

  it('brings the deck back on the day it named, with no write at all', () => {
    const back = dueQueue({ limit: 50, now: new Date(`${day(14)}T12:00:00.000Z`) })
    expect(back.map((c) => c.deckId)).toContain(paused)
  })

  it('takes a new end date over the old one', async () => {
    const res = await pause(paused, { until: day(3), today: day() })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { pausedUntil: string; days: number }
    expect(body.pausedUntil).toBe(day(3))
    expect(body.days).toBe(3)
  })
})

describe('ending the pause early', () => {
  it('puts the deck back today and reports that the rest was discarded', async () => {
    const res = await H.DELETE(
      owner.request(`/api/decks/${paused}/pause`, { method: 'DELETE' }),
      segment(paused),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { backOn: string; wasPaused: boolean }
    expect(body.wasPaused).toBe(true)
    expect(body.backOn).toBe(day())
    expect(dueQueue({ limit: 50 }).map((c) => c.deckId)).toContain(paused)
  })

  it('is a no-op on a deck that was not paused', async () => {
    const res = await H.DELETE(
      owner.request(`/api/decks/${open}/pause`, { method: 'DELETE' }),
      segment(open),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { wasPaused: boolean }).wasPaused).toBe(false)
  })
})
