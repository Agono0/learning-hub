/**
 * POST /api/curriculum/exam/simulator, action `create_cards_from_misses` — which
 * deck the new cards land in.
 *
 * The old behaviour took the first deck in the database whenever the client sent
 * no deck, so a learner's missed questions were written into a deck they never
 * chose and nothing said so. The route now resolves the deck from the misses
 * themselves and refuses when that is not enough:
 *
 *  - misses that all come from one deck go into that deck;
 *  - misses from several decks are refused with the split named, and nothing is
 *    written until the learner picks one;
 *  - an explicit deck is honoured even when the misses came from elsewhere;
 *  - a deck that does not exist is refused, not silently replaced;
 *  - misses that carry no card id are refused, and no deck is created as a side
 *    effect. That last one is the whole point: the endpoint is callable
 *    directly, so a client-side default cannot be the guard.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-remediation-')), 'c.db')

let route: typeof import('../app/api/curriculum/exam/simulator/route')
let owner: TestOwner
let db: typeof import('@learning-hub/db')
let decks: { a: number; b: number }
let cardsIn: { a: number; b: number }

const miss = (cardId: number | undefined, front: string) => ({
  ...(cardId === undefined ? {} : { cardId }),
  front,
  back: `answer to ${front}`,
})

beforeAll(async () => {
  owner = await makeTestOwner()
  route = await import('../app/api/curriculum/exam/simulator/route')
  db = await import('@learning-hub/db')
  const deckA = db.db.insert(db.decks).values({ name: 'Biology' }).returning().all()[0]!.id
  const deckB = db.db.insert(db.decks).values({ name: 'Physics' }).returning().all()[0]!.id
  const add = (deckId: number, front: string): number =>
    db.db
      .insert(db.cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        content: { basic: { front, back: 'x' } },
      })
      .returning()
      .all()[0]!.id
  decks = { a: deckA, b: deckB }
  cardsIn = { a: add(deckA, 'Cell wall?'), b: add(deckB, 'Ohm law?') }
})

const post = (body: Record<string, unknown>) =>
  route.POST(
    owner.request('/api/curriculum/exam/simulator', { method: 'POST', json: body }),
  )

/** Cards per deck, counted in JS: the test database holds a handful of rows. */
const countCards = (deckId: number) =>
  db.db
    .select({ id: db.cards.id, deckId: db.cards.deckId })
    .from(db.cards)
    .all()
    .filter((row) => row.deckId === deckId).length

const countDecks = () => db.db.select({ id: db.decks.id }).from(db.decks).all().length

describe('create cards from misses: which deck', () => {
  it('uses the deck the misses all came from, and says which deck it used', async () => {
    const before = countCards(decks.a)
    const res = await post({
      action: 'create_cards_from_misses',
      misses: [miss(cardsIn.a, 'Cell membrane?')],
    })
    expect(res.status).toBe(200)
    const out = (await res.json()) as { createdCount: number; deckId: number; deckName: string }
    expect(out).toMatchObject({ createdCount: 1, deckId: decks.a, deckName: 'Biology' })
    expect(countCards(decks.a)).toBe(before + 1)
  })

  it('refuses misses from several decks, names the split, and writes nothing', async () => {
    const beforeA = countCards(decks.a)
    const beforeB = countCards(decks.b)
    const res = await post({
      action: 'create_cards_from_misses',
      misses: [miss(cardsIn.a, 'Mitochondria?'), miss(cardsIn.b, 'Voltage?')],
    })
    expect(res.status).toBe(409)
    const out = (await res.json()) as {
      error: string
      code: string
      detail: { decks: Array<{ id: number; name: string; count: number }> }
    }
    expect(out.code).toBe('deck_ambiguous')
    expect(out.detail.decks.map((d) => ({ id: d.id, count: d.count }))).toEqual([
      { id: decks.a, count: 1 },
      { id: decks.b, count: 1 },
    ])
    expect(countCards(decks.a)).toBe(beforeA)
    expect(countCards(decks.b)).toBe(beforeB)
  })

  it('honours an explicit deck even when the misses came from another one', async () => {
    const beforeB = countCards(decks.b)
    const res = await post({
      action: 'create_cards_from_misses',
      deckId: decks.b,
      misses: [miss(cardsIn.a, 'Ribosome?')],
    })
    expect(res.status).toBe(200)
    expect(((await res.json()) as { deckId: number }).deckId).toBe(decks.b)
    expect(countCards(decks.b)).toBe(beforeB + 1)
  })

  it('refuses a deck that no longer exists instead of falling back to one', async () => {
    const res = await post({
      action: 'create_cards_from_misses',
      deckId: 999_999,
      misses: [miss(cardsIn.a, 'Nucleus?')],
    })
    expect(res.status).toBe(400)
    expect(((await res.json()) as { code: string }).code).toBe('deck_unknown')
  })

  it('refuses misses with no card id, and creates no deck as a side effect', async () => {
    const decksBefore = countDecks()
    const res = await post({
      action: 'create_cards_from_misses',
      misses: [miss(undefined, 'Anything?')],
    })
    expect(res.status).toBe(400)
    const out = (await res.json()) as { code: string; error: string }
    expect(out.code).toBe('deck_required')
    expect(out.error).toBe('deck_required')
    expect(countDecks()).toBe(decksBefore)
  })
})
