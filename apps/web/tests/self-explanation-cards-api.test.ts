/**
 * The self-explanation export files cards, once (#2245).
 *
 * The studio builds FSRS cards from the learner's own explanations and the page passed no
 * `onExportCards`, so its export button said the cards had gone to the review engine and nothing was
 * filed. This suite is about the sink that replaced that: the first export files the cards in the
 * "Self Explanation" deck, a second export of the same problem adds nothing, and a key without
 * `content.edit` is refused rather than answered.
 *
 * The owner's session carries `*`, so it proves the filing and not the gate; the refusal is a real
 * API key minted through `createApiKey`, sent as a bearer token, and read by the real
 * `requirePrincipal`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-selfexp-')), 'test.db')

const ORIGIN = 'http://localhost'
const URL_PATH = '/api/self-explanation/cards'

let route: typeof import('../src/server/handlers/self-explanation/cards/route')
let decksTable: typeof import('@learning-hub/db/schema/01-content')['decks']
let cardsTable: typeof import('@learning-hub/db/schema/01-content')['cards']
let getDb: typeof import('@learning-hub/db')['getDb']
let owner: TestOwner
let key: RestrictedKey
let writer: RestrictedKey

const payload = {
  cards: [
    {
      id: 'derivation-7-step-2',
      front: 'Why does the second step follow from the first?',
      back: 'Because the derivative of a sum is the sum of the derivatives.',
      tags: ['derivation'],
    },
  ],
}

beforeAll(async () => {
  route = await import('../src/server/handlers/self-explanation/cards/route')
  decksTable = (await import('@learning-hub/db/schema/01-content')).decks
  cardsTable = (await import('@learning-hub/db/schema/01-content')).cards
  getDb = (await import('@learning-hub/db')).getDb
  owner = await makeTestOwner({ origin: ORIGIN })
  key = mintRestrictedKey(owner, { scopes: ['deck:read'], origin: ORIGIN })
  // The same gate, from the other side: a key that does hold content.edit files the cards, so the
  // refusal below is about the capability and not about being a key at all.
  writer = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
})

describe('POST /api/self-explanation/cards', () => {
  it('files the cards in their own deck, and skips the same problem on a second export', async () => {
    const first = await route.POST(
      owner.request(URL_PATH, { method: 'POST', json: payload }),
    )
    expect(first.status).toBe(201)
    const firstBody = await first.json()
    expect(firstBody).toMatchObject({ ok: true, created: 1, skipped: 0 })

    // The row stores the id, not a sentence: the name a person reads comes from the catalog, so the
    // deck is not written in English into the learner's own data.
    const row = getDb()
      .select()
      .from(decksTable)
      .all()
      .find((d) => d.id === firstBody.deckId)
    expect(row?.name).toBe('self-explanation')

    const second = await route.POST(
      owner.request(URL_PATH, { method: 'POST', json: payload }),
    )
    expect(second.status).toBe(201)
    // Same sourceKey, so the second export files nothing and says so rather than duplicating.
    expect(await second.json()).toMatchObject({ ok: true, created: 0, skipped: 1 })
  })

  it('sets the retest due from the depth the studio measured (#2245)', async () => {
    const filed = await route.POST(
      owner.request(URL_PATH, {
        method: 'POST',
        json: {
          cards: [
            { id: 'depth-high', front: 'Why?', back: 'The sum rule holds.', tags: [], depth: 90 },
            { id: 'depth-low', front: 'Why?', back: 'The sum rule holds.', tags: [], depth: 10 },
            { id: 'depth-none', front: 'Why?', back: 'The sum rule holds.', tags: [] },
          ],
        },
      }),
    )
    expect(filed.status).toBe(201)

    const rows = getDb().select().from(cardsTable).all()
    const dueIn = (id: string) => {
      const row = rows.find((r) => r.sourceKey === `selfexplanation:${id}`)
      expect(row).toBeTruthy()
      return Date.parse(row!.due) - Date.now()
    }

    // 85 and above is a day; under 30 is ten minutes. Both are the free-recall schedule, not a
    // number this route invents.
    expect(dueIn('depth-high')).toBeGreaterThan(23 * 60 * 60 * 1000)
    expect(dueIn('depth-low')).toBeGreaterThan(8 * 60 * 1000)
    expect(dueIn('depth-low')).toBeLessThanOrEqual(11 * 60 * 1000)
    // No depth is the old behaviour: the card is due now, not silently a day out.
    expect(dueIn('depth-none')).toBeLessThanOrEqual(60 * 1000)
  })

  it('refuses a key that does not hold content.edit', async () => {
    const refused = await route.POST(
      new Request(new URL(URL_PATH, ORIGIN), {
        method: 'POST',
        headers: { ...key.headers, 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    )
    expect(refused.status).toBe(403)
  })

  it('files them for a key that holds content.edit', async () => {
    const accepted = await route.POST(
      new Request(new URL(URL_PATH, ORIGIN), {
        method: 'POST',
        headers: { ...writer.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ cards: [{ ...payload.cards[0], id: 'keyed-step-1' }] }),
      }),
    )
    expect(accepted.status).toBe(201)
    expect(await accepted.json()).toMatchObject({ created: 1 })
  })

  it('rejects a body with no cards', async () => {
    const empty = await route.POST(owner.request(URL_PATH, { method: 'POST', json: { cards: [] } }))
    expect(empty.status).toBe(400)
  })
})
