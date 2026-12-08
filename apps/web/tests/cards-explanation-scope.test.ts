/**
 * A card id from the address answers inside the caller's workspace (#7089).
 *
 * `/api/cards/[id]/explanation` takes its id from the path and asks only for `content.read`, which is
 * not a workspace-scoped capability: before this, a card in another workspace answered with its own
 * schedule, its deck and its review history. A card takes its workspace from its deck, and a card
 * written before decks carried one belongs to the install, so a null card matches a null scope.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-explanation-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER = 'ws-somebody-else'

let owner: TestOwner
let ownCard: number
let otherCard: number

const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = getDb()
  const deck = (values: { name: string; workspaceId?: string }) =>
    db.insert(decks).values(values).returning().all()[0]!.id
  // The card carries its own workspace, which is where the writers take it from: the deck label
  // alone would leave the card at null and the case would pass without the predicate doing anything.
  const card = (deckId: number, workspaceId: string | null = null) =>
    db
      .insert(cards)
      .values({
        deckId,
        workspaceId,
        type: 'basic',
        content: { basic: { front: 'q', back: 'a' } },
        due: new Date().toISOString(),
      })
      .returning()
      .all()[0]!.id
  ownCard = card(deck({ name: 'Mine' }))
  otherCard = card(deck({ name: 'Theirs', workspaceId: OTHER }), OTHER)
})

describe('GET /api/cards/:id/explanation', () => {
  it('answers 404 for a card in another workspace', async () => {
    const H = await import('@/server/handlers/cards/[id]/explanation/route')
    const res = await H.GET(owner.request(`/api/cards/${otherCard}/explanation`), segment(otherCard))
    expect(res.status).toBe(404)
  })

  it('answers the explanation for a card in the caller’s own workspace', async () => {
    // The control: the case above is the scope answering, not the route failing for every card.
    const H = await import('@/server/handlers/cards/[id]/explanation/route')
    const res = await H.GET(owner.request(`/api/cards/${ownCard}/explanation`), segment(ownCard))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { card?: { id?: number } }
    expect(body.card?.id ?? ownCard).toBe(ownCard)
  })
})
