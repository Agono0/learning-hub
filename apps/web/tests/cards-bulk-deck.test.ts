/**
 * PUT /api/cards?bulk=1 — a deck id that does not exist is refused with a code, never a 500.
 *
 * Before #2215 the deck was first checked by the insert's foreign key inside the transaction, so a
 * missing deck threw out of it and the route answered `{"error":"Internal error"}` with a 500 and
 * wrote nothing. The page that hit it ("Save All Gap Cards" on /feynman) showed the person nothing.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-bulk-')), 'c.db')

let PUT: typeof import('../src/server/handlers/cards/route').PUT
let bulkPost: typeof import('../src/server/handlers/cards/bulk/route').POST
let createPost: typeof import('../src/server/handlers/cards/route').POST
let deckRefusal: typeof import('../src/server/handlers/cards/route').deckRefusal
let D: typeof import('@learning-hub/db')

beforeAll(async () => {
  D = await import('@learning-hub/db')
  ;({ PUT, deckRefusal } = await import('../src/server/handlers/cards/route'))
  ;({ POST: bulkPost } = await import('../src/server/handlers/cards/bulk/route'))
  ;({ POST: createPost } = await import('../src/server/handlers/cards/route'))
})

function bulk(deckId: number) {
  return new Request('http://localhost/api/cards?bulk=1', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      deckId,
      items: [{ type: 'basic', content: { front: 'q', back: 'a' } }],
    }),
  })
}

describe('PUT /api/cards?bulk=1', () => {
  it('refuses a deck that does not exist with 404 deck_not_found and writes nothing', async () => {
    const before = D.db.select().from(D.cards).all().length
    const res = await PUT(bulk(987654))
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'deck_not_found' })
    expect(D.db.select().from(D.cards).all().length).toBe(before)
  })

  it('creates the cards when the deck exists, and they are readable afterwards', async () => {
    const [deck] = D.db.insert(D.decks).values({ name: 'Bulk Deck Test' }).returning().all()
    const res = await PUT(bulk(deck!.id))
    expect(res.status).toBe(201)
    const body = (await res.json()) as { created: number; cardIds: number[] }
    expect(body.created).toBe(1)
    const stored = D.db.select().from(D.cards).all()
    expect(stored.some((c) => c.id === body.cardIds[0])).toBe(true)
  })

  it('maps a foreign-key refusal to the same 404 instead of letting it become a 500', () => {
    const refusal = deckRefusal({ code: 'SQLITE_CONSTRAINT_FOREIGNKEY' })
    expect(refusal?.status).toBe(404)
    expect(deckRefusal(new Error('boom'))).toBeNull()
  })

  it('refuses a move-deck to a deck that does not exist with 404 deck_not_found', async () => {
    const [deck] = D.db.insert(D.decks).values({ name: 'Move Deck Test' }).returning().all()
    const [card] = D.db
      .insert(D.cards)
      .values({
        deckId: deck!.id,
        type: 'basic',
        content: { basic: { front: 'q', back: 'a' } },
        due: '2026-01-01T00:00:00.000Z',
      })
      .returning()
      .all()
    const res = await bulkPost(
      new Request('http://localhost/api/cards/bulk', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          mode: 'apply',
          ids: [card!.id],
          action: { action: 'move-deck', deckId: 987654 },
        }),
      }),
    )
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'deck_not_found' })
    const stored = D.db
      .select()
      .from(D.cards)
      .all()
      .find((c) => c.id === card!.id)
    expect(stored?.deckId).toBe(deck!.id)
  })
})

/**
 * The single create had the same hole: an unknown deck id was refused by the insert's foreign key
 * (schema.ts:258-260), and `withRoute` turned that refusal into `{"error":"Internal error"}` with
 * a 500 (lib/api.ts:263), so the caller could not tell a refusal from a crash. The check now answers
 * the same coded 404 as the bulk path.
 */
describe('POST /api/cards (single create)', () => {
  it('refuses a deck that does not exist with 404 deck_not_found and writes nothing', async () => {
    const before = D.db.select().from(D.cards).all().length
    const res = await createPost(
      new Request('http://localhost/api/cards', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          deckId: 999999,
          type: 'basic',
          content: { front: 'q', back: 'a' },
        }),
      }),
    )
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'deck_not_found' })
    expect(D.db.select().from(D.cards).all().length).toBe(before)
  })

  it('creates the card when the deck exists, so the check cannot refuse every create', async () => {
    const [deck] = D.db.insert(D.decks).values({ name: 'Single Create Deck' }).returning().all()
    const res = await createPost(
      new Request('http://localhost/api/cards', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          deckId: deck!.id,
          type: 'basic',
          content: { front: 'q', back: 'a' },
        }),
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { card: { id: number; deckId: number } }
    expect(body.card.deckId).toBe(deck!.id)
  })
})
