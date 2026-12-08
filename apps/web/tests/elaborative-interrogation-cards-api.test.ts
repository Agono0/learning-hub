/**
 * An EI bank reaches the review engine, and answering a fact again moves it (#2245).
 *
 * The studio graded every answer and kept the consequence on the device: `updateState` turns a grade
 * into `intervalDays` and `dueDay`. Nothing filed a card, so a learner could work the whole bank and
 * the next session behaved as if the bank did not exist. This suite is about the sink: one card per
 * fact, due on the day the fact's own state says, and a second filing that moves that due date
 * instead of adding a second card.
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

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ei-cards-')), 'test.db')

const ORIGIN = 'http://localhost'
const URL_PATH = '/api/elaborative-interrogation/cards'
const DAY_MS = 86_400_000
const TODAY = Math.floor(Date.now() / DAY_MS)

const facts = [
  {
    id: 'ei-derivative',
    statement: 'A derivative is linear because the limit of a sum is the sum of the limits.',
    keyTerms: ['limit', 'sum'],
    priorKnowledge: 0.5,
  },
  {
    id: 'ei-boiling',
    statement: 'Water boils later at altitude because pressure lowers the boiling point.',
    keyTerms: [],
    priorKnowledge: 0.5,
  },
]

let route: typeof import('../src/server/handlers/elaborative-interrogation/cards/route')
let cardsTable: typeof import('@learning-hub/db/schema/01-content')['cards']
let decksTable: typeof import('@learning-hub/db/schema/01-content')['decks']
let getDb: typeof import('@learning-hub/db')['getDb']
let owner: TestOwner
let reader: RestrictedKey

beforeAll(async () => {
  route = await import('../src/server/handlers/elaborative-interrogation/cards/route')
  cardsTable = (await import('@learning-hub/db/schema/01-content')).cards
  decksTable = (await import('@learning-hub/db/schema/01-content')).decks
  getDb = (await import('@learning-hub/db')).getDb
  owner = await makeTestOwner({ origin: ORIGIN })
  reader = mintRestrictedKey(owner, { scopes: ['deck:read'], origin: ORIGIN })
})

const cardFor = (factId: string) =>
  getDb()
    .select()
    .from(cardsTable)
    .all()
    .filter((c) => c.sourceKey === `elaborative:${factId}`)

describe('POST /api/elaborative-interrogation/cards', () => {
  it('files one card per fact, due on the day the fact state says', async () => {
    const filed = await route.POST(
      owner.request(URL_PATH, {
        method: 'POST',
        json: { facts, states: [{ factId: 'ei-derivative', dueDay: TODAY + 3 }] },
      }),
    )
    expect(filed.status).toBe(201)
    expect(await filed.json()).toMatchObject({ ok: true, created: 2, updated: 0 })

    const deck = getDb()
      .select()
      .from(decksTable)
      .all()
      .find((d) => d.name === 'elaborative-interrogation')
    // The row stores the id, not a sentence: the name a reader sees comes from the catalog.
    expect(deck).toBeTruthy()

    const scheduled = cardFor('ei-derivative')
    expect(scheduled).toHaveLength(1)
    // Three days from today, exactly, in the same day-number arithmetic the studio uses.
    expect(scheduled[0].due).toBe(new Date((TODAY + 3) * DAY_MS).toISOString())

    const unscheduled = cardFor('ei-boiling')
    expect(unscheduled).toHaveLength(1)
    // A fact that was never answered has no due day, so it is due now rather than never.
    expect(Math.abs(Date.parse(unscheduled[0].due) - Date.now())).toBeLessThan(60_000)
  })

  it('moves the card when the same fact is answered again, instead of filing a second one', async () => {
    const again = await route.POST(
      owner.request(URL_PATH, {
        method: 'POST',
        json: { facts, states: [{ factId: 'ei-derivative', dueDay: TODAY + 10 }] },
      }),
    )
    expect(again.status).toBe(201)
    expect(await again.json()).toMatchObject({ ok: true, created: 0, updated: 2 })

    const rows = cardFor('ei-derivative')
    expect(rows).toHaveLength(1)
    expect(rows[0].due).toBe(new Date((TODAY + 10) * DAY_MS).toISOString())
  })

  it('refuses a key that does not hold content.edit', async () => {
    const refused = await route.POST(
      new Request(new URL(URL_PATH, ORIGIN), {
        method: 'POST',
        headers: { ...reader.headers, 'content-type': 'application/json' },
        body: JSON.stringify({ facts }),
      }),
    )
    expect(refused.status).toBe(403)
  })

  it('rejects a body with no facts', async () => {
    const empty = await route.POST(
      owner.request(URL_PATH, { method: 'POST', json: { facts: [] } }),
    )
    expect(empty.status).toBe(400)
  })
})
