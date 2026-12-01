/**
 * A personal note on a card (spec 10.47, PNT-001 to PNT-003). The note rides `cards.note`, is stored
 * and cleared through /api/cards/:id/note, is capped instead of cut, and touches nothing else: no
 * revlog row, no scheduling column, no content.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb, revlog } from '@learning-hub/db'
import { NOTE_MAX_LENGTH } from '@learning-hub/core/cards/note'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-note-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

let H: typeof import('@/server/handlers/cards/[id]/note/route')
let owner: TestOwner
let cardId: number

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  H = await import('@/server/handlers/cards/[id]/note/route')
  const db = getDb()
  const deck = db.insert(decks).values({ name: 'Arabic verbs' }).returning().all()[0]!.id
  cardId = db
    .insert(cards)
    .values({
      deckId: deck,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front: 'كتب', back: 'he wrote' } } as never,
    })
    .returning()
    .all()[0]!.id
})

const put = (id: number, body: unknown) =>
  H.PUT(owner.request(`/api/cards/${id}/note`, { method: 'PUT', json: body }), segment(id))
const get = (id: number) => H.GET(owner.request(`/api/cards/${id}/note`), segment(id))

describe('the note is stored, read back and cleared', () => {
  it('saves a plain-text note and answers it', async () => {
    const res = await put(cardId, { note: '  read this after chapter 4  ' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { note: string | null; cleared: boolean }
    expect(body.note).toBe('read this after chapter 4')
    expect(body.cleared).toBe(false)

    const read = (await (await get(cardId)).json()) as { note: string | null; max: number }
    expect(read.note).toBe('read this after chapter 4')
    expect(read.max).toBe(NOTE_MAX_LENGTH)
  })

  it('a blank note clears the margin', async () => {
    const res = await put(cardId, { note: '   ' })
    const body = (await res.json()) as { note: string | null; cleared: boolean }
    expect(body.note).toBeNull()
    expect(body.cleared).toBe(true)
  })

  it('refuses a note over the cap instead of cutting it', async () => {
    const res = await put(cardId, { note: 'x'.repeat(NOTE_MAX_LENGTH + 1) })
    expect(res.status).toBe(422)
    const stored = (await (await get(cardId)).json()) as { note: string | null }
    expect(stored.note).toBeNull()
  })

  it('answers 404 for a card that does not exist', async () => {
    expect((await put(999_999, { note: 'x' })).status).toBe(404)
    expect((await get(999_999)).status).toBe(404)
  })
})

describe('a note is a margin, not a review', () => {
  it('writes no revlog row and leaves every scheduling column alone', async () => {
    const db = getDb()
    const before = db
      .select()
      .from(cards)
      .all()
      .find((c) => c.id === cardId)!
    const revlogBefore = db.select().from(revlog).all().length

    expect((await put(cardId, { note: 'a private remark' })).status).toBe(200)

    const after = db
      .select()
      .from(cards)
      .all()
      .find((c) => c.id === cardId)!
    expect(db.select().from(revlog).all().length).toBe(revlogBefore)
    expect(after.due).toBe(before.due)
    expect(after.stability).toBe(before.stability)
    expect(after.difficulty).toBe(before.difficulty)
    expect(after.reps).toBe(before.reps)
    expect(after.lapses).toBe(before.lapses)
    expect(after.state).toBe(before.state)
    expect(after.lastReview).toBe(before.lastReview)
    // The note is not content: the card body is untouched.
    expect(after.content).toEqual(before.content)
  })
})

describe('access', () => {
  it('refuses a request without the owner session', async () => {
    const res = await H.PUT(
      new Request(`${ORIGIN}/api/cards/${cardId}/note`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ note: 'nope' }),
      }),
      segment(cardId),
    )
    expect(res.ok).toBe(false)
    expect([401, 403]).toContain(res.status)
  })
})
