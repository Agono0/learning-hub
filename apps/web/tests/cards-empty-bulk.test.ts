/**
 * PUT /api/cards?bulk=1 — a paste where every item failed validation answered 201 with `created: 0`
 * (#2215).
 *
 * The route answered 201 whatever `created` and `rejected` said, so a caller that reads only the
 * status recorded a success for a write that wrote nothing. It now answers 400 with the `rejected`
 * list when nothing was created and at least one item was refused, and keeps 201 when at least one
 * card landed.
 *
 * The single-create deck guard is not covered here: it lives in `fix/cards-deck-404-series`, which
 * tests it against the same route, so this branch does not carry a second test of it.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-empty-bulk-')), 'c.db')

let PUT: typeof import('../src/server/handlers/cards/route').PUT
let D: typeof import('@learning-hub/db')

beforeAll(async () => {
  D = await import('@learning-hub/db')
  ;({ PUT } = await import('../src/server/handlers/cards/route'))
})

function bulk(deckId: number, items: unknown[]) {
  return new Request('http://localhost/api/cards?bulk=1', {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ deckId, items }),
  })
}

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
