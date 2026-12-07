/**
 * GET /api/cards?ids= — the named-id read (spec 10.17 CDK-101, and the palace builder's attached
 * cards are the screen that uses it).
 *
 * A caller that names ids is asking for exactly those cards. The read pulled `limit + offset` rows
 * (200 by default) and then sliced, so a list of more than 200 ids answered with the newest 200 of
 * them and said nothing about the rest: a silent wrong answer, which is why the first test below
 * asks for 210 and counts what came back. Revert the handler to `limit + offset` and it fails.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-ids-read-')), 'test.db')

let owner: TestOwner
let db: typeof import('@learning-hub/db')
let route: typeof import('../src/server/handlers/cards/route')

beforeAll(async () => {
  owner = await makeTestOwner()
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/cards/route')
})

let deckSeq = 0
/** Cards in a fresh deck, by id, so a test can name real rows and ids that never existed. */
function deckWithCards(count: number): number[] {
  const deck = db.findOrCreateDeck({ workspaceId: null }, `Named read deck ${++deckSeq}`)
  const ids: number[] = []
  db.db.transaction((tx) => {
    for (let i = 0; i < count; i++) {
      const [row] = tx
        .insert(db.cards)
        .values({
          deckId: deck.id,
          type: 'basic',
          content: { basic: { front: `front ${i}`, back: `back ${i}` } },
          tags: [],
          due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
        })
        .returning({ id: db.cards.id })
        .all()
      ids.push(row!.id)
    }
  })
  return ids
}

type ReadBody = {
  cards: { id: number }[]
  total: number
  truncated: boolean
}

const read = (ids: number[], extra = '') =>
  route.GET(owner.request(`/api/cards?ids=${ids.join(',')}${extra}`))

describe('GET /api/cards?ids=', () => {
  it('returns every id it was asked for, not the newest page of them', async () => {
    const ids = deckWithCards(210)
    const res = await read(ids)
    expect(res.status).toBe(200)
    const body = (await res.json()) as ReadBody
    expect(body.cards).toHaveLength(210)
    expect(new Set(body.cards.map((card) => card.id))).toEqual(new Set(ids))
    expect(body.total).toBe(210)
  })

  it('ignores limit and offset when the caller names ids', async () => {
    const ids = deckWithCards(3)
    const res = await read(ids, '&limit=1&offset=1')
    expect(res.status).toBe(200)
    const body = (await res.json()) as ReadBody
    expect(body.cards).toHaveLength(3)
  })

  it('returns the ids that exist and leaves out the ones that do not', async () => {
    const ids = deckWithCards(2)
    const res = await read([...ids, 987654321])
    expect(res.status).toBe(200)
    const body = (await res.json()) as ReadBody
    expect(body.cards.map((card) => card.id).sort((a, b) => a - b)).toEqual(
      [...ids].sort((a, b) => a - b),
    )
    expect(body.total).toBe(2)
  })

  it('still pages the ordinary filtered list, which is what limit is for', async () => {
    const deck = db.findOrCreateDeck({ workspaceId: null }, `Paged deck ${++deckSeq}`)
    db.db
      .insert(db.cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        content: { basic: { front: 'paged', back: 'paged' } },
        tags: [],
        due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
      })
      .run()
    const res = await route.GET(owner.request(`/api/cards?deckId=${deck.id}&limit=1`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as ReadBody
    expect(body.cards).toHaveLength(1)
  })
})
