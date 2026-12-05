/**
 * /api/cards — two refusals the route was not making (#2215).
 *
 * 1. The single-card POST trusted `deckId` because `createCardSchema` only says it is a positive
 *    integer, so a deck that does not exist was first checked by the insert's foreign key and came
 *    back as `{"error":"Internal error"}` with a 500. The bulk PUT resolves the deck before it
 *    writes; this path did not.
 * 2. The bulk PUT answered 201 with `created: 0` when every item failed validation, so a caller
 *    that reads only the status recorded a success for a write that wrote nothing.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-refusals-')), 'c.db')

let POST: typeof import('../src/server/handlers/cards/route').POST
let PUT: typeof import('../src/server/handlers/cards/route').PUT
let D: typeof import('@learning-hub/db')

beforeAll(async () => {
  D = await import('@learning-hub/db')
  ;({ POST, PUT } = await import('../src/server/handlers/cards/route'))
})

function create(deckId: number, content: unknown) {
  return new Request('http://localhost/api/cards', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ deckId, type: 'basic', content }),
  })
}

function bulk(deckId: number, items: unknown[]) {
  return new Request('http://localhost/api/cards?bulk=1', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ deckId, items }),
  })
}

describe('POST /api/cards', () => {
  it('refuses a deck that does not exist with 404 deck_not_found and writes nothing', async () => {
    const before = D.db.select().from(D.cards).all().length
    const res = await POST(create(987654, { front: 'q', back: 'a' }))
    expect(res.status).toBe(404)
    expect(await res.json()).toMatchObject({ code: 'deck_not_found' })
    expect(D.db.select().from(D.cards).all().length).toBe(before)
  })

  it('still creates the card when the deck exists', async () => {
    const [deck] = D.db.insert(D.decks).values({ name: 'Single Card Deck Test' }).returning().all()
    const res = await POST(create(deck!.id, { front: 'q', back: 'a' }))
    expect(res.status).toBe(201)
    const body = (await res.json()) as { ok: boolean; card: { id: number; deckId: number } }
    expect(body.ok).toBe(true)
    expect(body.card.deckId).toBe(deck!.id)
  })
})

describe('PUT /api/cards?bulk=1', () => {
  it('answers 400, not 201, when every item was rejected', async () => {
    const [deck] = D.db.insert(D.decks).values({ name: 'Empty Bulk Deck Test' }).returning().all()
    const before = D.db.select().from(D.cards).all().length
    const res = await PUT(bulk(deck!.id, [{ type: 'basic', content: { front: '', back: '' } }]))
    expect(res.status).toBe(400)
    const body = (await res.json()) as { created: number; rejected: { index: number }[] }
    expect(body.created).toBe(0)
    expect(body.rejected).toHaveLength(1)
    expect(D.db.select().from(D.cards).all().length).toBe(before)
  })

  it('still answers 201 when at least one card landed', async () => {
    const [deck] = D.db.insert(D.decks).values({ name: 'Mixed Bulk Deck Test' }).returning().all()
    const res = await PUT(
      bulk(deck!.id, [
        { type: 'basic', content: { front: 'q', back: 'a' } },
        { type: 'basic', content: { front: '', back: '' } },
      ]),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { created: number; rejected: unknown[] }
    expect(body.created).toBe(1)
    expect(body.rejected).toHaveLength(1)
  })
})
