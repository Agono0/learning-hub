/**
 * Forget a card and set its due date by hand (spec 10.68 FGT-001/003, 10.51 RSC-001): the preview
 * writes nothing, the confirm changes only the scheduling columns, the review log is untouched, and
 * undo restores a card only while it is still as the action left it. Runs against an isolated temp
 * database that runs the migrations for real.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { cards, decks, getDb, revlog } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-schedule-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let forget: typeof import('@/server/handlers/cards/[id]/forget/route')
let setDue: typeof import('@/server/handlers/cards/[id]/set-due/route')
let undo: typeof import('@/server/handlers/cards/[id]/schedule-undo/route')
let owner: TestOwner
let deckId: number

const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })
const post = (path: string, body: unknown) => owner.request(path, { method: 'POST', json: body })
const forgetCall = (id: number, body: unknown) =>
  forget.POST(post(`/api/cards/${id}/forget`, body), ctx(id))
const setDueCall = (id: number, body: unknown) =>
  setDue.POST(post(`/api/cards/${id}/set-due`, body), ctx(id))
const undoCall = (id: number, body: unknown) =>
  undo.POST(post(`/api/cards/${id}/schedule-undo`, body), ctx(id))

const row = (id: number) => getDb().select().from(cards).where(eq(cards.id, id)).all()[0]!

/** A card with a real review history: nine reviews on the log and a mature memory state. */
function seedReviewCard(
  extra: { suspended?: boolean; buryUntil?: string | null; tags?: string[] } = {},
): number {
  const db = getDb()
  const id = db
    .insert(cards)
    .values({
      deckId,
      type: 'basic',
      content: { basic: { front: 'capital of Egypt', back: 'Cairo' } } as never,
      tags: extra.tags ?? ['geo'],
      suspended: extra.suspended ?? false,
      buryUntil: extra.buryUntil ?? null,
      due: '2099-01-09T09:00:00.000Z',
      stability: 18.46,
      difficulty: 5.2,
      elapsedDays: 12,
      scheduledDays: 18,
      reps: 9,
      lapses: 2,
      state: 2,
      lastReview: '2026-11-21T09:00:00.000Z',
      learningStep: 0,
    })
    .returning()
    .all()[0]!.id
  for (let i = 0; i < 9; i += 1) {
    db.insert(revlog)
      .values({
        id: Date.now() * 1000 + id * 10 + i,
        cardId: id,
        rating: 3,
        state: 2,
        elapsedDays: i,
        scheduledDays: i + 1,
        timeMs: 4000,
        reviewedAt: `2026-11-${10 + i}T09:00:00.000Z`,
      })
      .run()
  }
  return id
}

const logCount = (id: number) =>
  getDb().select().from(revlog).where(eq(revlog.cardId, id)).all().length

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  forget = await import('@/server/handlers/cards/[id]/forget/route')
  setDue = await import('@/server/handlers/cards/[id]/set-due/route')
  undo = await import('@/server/handlers/cards/[id]/schedule-undo/route')
  deckId = getDb().insert(decks).values({ name: 'Geography' }).returning().all()[0]!.id
})

describe('forget', () => {
  it('previews what is lost and writes nothing', async () => {
    const id = seedReviewCard()
    const before = row(id)
    const res = await forgetCall(id, {})
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ran: boolean; lost: { reps: number; lapses: number } }
    expect(body.ran).toBe(false)
    expect(body.lost).toMatchObject({ reps: 9, lapses: 2 })
    expect(row(id)).toEqual(before)
  })

  it('on confirm returns the memory to new and keeps content, tags, flags and the review log', async () => {
    const id = seedReviewCard({ suspended: true, buryUntil: '2099-02-01', tags: ['geo', 'hard'] })
    const res = await forgetCall(id, { confirm: true })
    expect(res.status).toBe(200)
    const after = row(id)
    expect(after).toMatchObject({
      state: 0,
      stability: 0,
      difficulty: 0,
      reps: 0,
      lapses: 0,
      scheduledDays: 0,
      elapsedDays: 0,
      lastReview: null,
      learningStep: 0,
    })
    expect(Date.parse(after.due)).toBeLessThan(Date.now() + 5000)
    expect(after.content).toEqual({ basic: { front: 'capital of Egypt', back: 'Cairo' } })
    expect(after.tags).toEqual(['geo', 'hard'])
    expect(after.suspended).toBe(true)
    expect(after.buryUntil).toBe('2099-02-01')
    expect(after.deckId).toBe(deckId)
    expect(logCount(id)).toBe(9)
  })

  it('refuses a card that is already new, a missing card and a bad id', async () => {
    const id = seedReviewCard()
    expect((await forgetCall(id, { confirm: true })).status).toBe(200)
    const again = await forgetCall(id, { confirm: true })
    expect(again.status).toBe(422)
    expect(((await again.json()) as { code?: string }).code).toBe('nothing_to_forget')
    expect((await forgetCall(987654, {})).status).toBe(404)
    expect((await forget.POST(post('/api/cards/x/forget', {}), ctx('x'))).status).toBe(400)
  })

  it('refuses a body with an unknown key', async () => {
    const id = seedReviewCard()
    expect((await forgetCall(id, { confirm: true, extra: 1 })).status).toBeGreaterThanOrEqual(400)
    expect(row(id).reps).toBe(9)
  })

  it('undo puts the memory back exactly, and a second undo is refused', async () => {
    const id = seedReviewCard()
    const original = row(id)
    const ran = (await (await forgetCall(id, { confirm: true })).json()) as {
      undo: { before: unknown; after: unknown }
    }
    const res = await undoCall(id, ran.undo)
    expect(res.status).toBe(200)
    expect(row(id)).toEqual(original)
    const second = await undoCall(id, ran.undo)
    expect(second.status).toBe(409)
    expect(row(id)).toEqual(original)
  })

  it('undo is refused when the card was reviewed after the forget', async () => {
    const id = seedReviewCard()
    const ran = (await (await forgetCall(id, { confirm: true })).json()) as {
      undo: { before: unknown; after: unknown }
    }
    getDb()
      .update(cards)
      .set({ state: 1, reps: 1, lastReview: '2099-01-02T08:00:00.000Z' })
      .where(eq(cards.id, id))
      .run()
    const res = await undoCall(id, ran.undo)
    expect(res.status).toBe(409)
    expect(((await res.json()) as { code?: string }).code).toBe('card_changed_since')
    expect(row(id)).toMatchObject({ state: 1, reps: 1 })
  })
})

describe('set the due date by hand', () => {
  const day = (offsetDays: number) =>
    new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10)

  it('previews the old and new due and writes nothing', async () => {
    const id = seedReviewCard()
    const before = row(id)
    const res = await setDueCall(id, { day: day(3), offsetMinutes: 0 })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ran: boolean; oldDue: string; newDue: string }
    expect(body.ran).toBe(false)
    expect(body.oldDue).toBe('2099-01-09T09:00:00.000Z')
    expect(body.newDue).toBe(`${day(3)}T00:00:00.000Z`)
    expect(row(id)).toEqual(before)
  })

  it('on confirm moves only the due date and keeps the memory and the log', async () => {
    const id = seedReviewCard()
    const before = row(id)
    const res = await setDueCall(id, { day: day(5), offsetMinutes: -120, confirm: true })
    expect(res.status).toBe(200)
    const after = row(id)
    expect(after.due).toBe(
      new Date(Date.parse(`${day(5)}T00:00:00.000Z`) - 120 * 60_000).toISOString(),
    )
    expect({ ...after, due: before.due }).toEqual(before)
    expect(logCount(id)).toBe(9)
  })

  it('refuses a new card, a past day, a far day and a bad date', async () => {
    const fresh = seedReviewCard()
    await forgetCall(fresh, { confirm: true })
    const code = async (res: Response) => ((await res.json()) as { code?: string }).code
    const newCard = await setDueCall(fresh, { day: day(3), offsetMinutes: 0 })
    expect(newCard.status).toBe(422)
    expect(await code(newCard)).toBe('card_is_new')
    const id = seedReviewCard()
    expect(await code(await setDueCall(id, { day: day(-5), offsetMinutes: 0 }))).toBe(
      'date_in_past',
    )
    expect(await code(await setDueCall(id, { day: '2200-01-01', offsetMinutes: 0 }))).toBe(
      'date_too_far',
    )
    expect(await code(await setDueCall(id, { day: '2026-02-30', offsetMinutes: 0 }))).toBe(
      'bad_date',
    )
    expect((await setDueCall(id, { day: day(3), offsetMinutes: 99999 })).status).toBe(400)
    expect(row(id).due).toBe('2099-01-09T09:00:00.000Z')
  })

  it('undo restores the original due date, once', async () => {
    const id = seedReviewCard()
    const ran = (await (
      await setDueCall(id, { day: day(4), offsetMinutes: 0, confirm: true })
    ).json()) as {
      undo: { before: unknown; after: unknown }
    }
    expect(row(id).due).not.toBe('2099-01-09T09:00:00.000Z')
    expect((await undoCall(id, ran.undo)).status).toBe(200)
    expect(row(id).due).toBe('2099-01-09T09:00:00.000Z')
    expect((await undoCall(id, ran.undo)).status).toBe(409)
  })

  it('rejects a malformed undo body without touching the card', async () => {
    const id = seedReviewCard()
    const before = row(id)
    expect((await undoCall(id, { before: { state: 9 }, after: {} })).status).toBe(400)
    expect(
      (await undoCall(id, { before: before, after: { ...before, reps: 1 } })).status,
    ).toBeGreaterThanOrEqual(400)
    expect(row(id)).toEqual(before)
  })
})

describe('the URLs exist, not just the handlers', () => {
  it('each app/api shim re-exports the verb its handler answers', async () => {
    const forgetShim = await import('../app/api/cards/[id]/forget/route')
    const setDueShim = await import('../app/api/cards/[id]/set-due/route')
    const undoShim = await import('../app/api/cards/[id]/schedule-undo/route')
    expect(typeof forgetShim.POST).toBe('function')
    expect(typeof setDueShim.POST).toBe('function')
    expect(typeof undoShim.POST).toBe('function')
    for (const shim of [forgetShim, setDueShim, undoShim]) expect(shim.runtime).toBe('nodejs')
  })
})

describe('access', () => {
  it('refuses a request with no session', async () => {
    const id = seedReviewCard()
    const res = await forget.POST(
      new Request(`${ORIGIN}/api/cards/${id}/forget`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: ORIGIN },
        body: JSON.stringify({ confirm: true }),
      }),
      ctx(id),
    )
    expect(res.status).toBe(401)
    expect(row(id).reps).toBe(9)
  })
})
