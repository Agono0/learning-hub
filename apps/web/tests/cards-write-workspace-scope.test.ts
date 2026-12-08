/**
 * A card is written into the deck the body names only when that deck is the caller's (#2421).
 *
 * `POST /api/cards` and the bulk `PUT /api/cards?bulk=1` take a `deckId` from the body, and a card
 * takes its workspace from its deck. Before this, a caller in one workspace could name another
 * workspace's deck and the write succeeded: the card was filed in that deck and labelled with that
 * workspace, so the tenancy data agreed with the leak. #2421 fixed seven writers and the bulk path
 * here; these two were left, and they are the two the body-id ratchet names first.
 *
 * The caller here is the install owner, whose own workspace is `null`. That is what makes the case
 * sharp: the deck in `ws-somebody-else` is refused because it is another workspace's, and the deck
 * with a null workspace is admitted because it is the install's own content.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getDb } from '@learning-hub/db'
import { decks } from '@learning-hub/db/schema/01-content'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-write-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER = 'ws-somebody-else'

let owner: TestOwner
let installDeck: number
let otherDeck: number

const card = { type: 'basic', content: { basic: { front: 'q', back: 'a' } } }

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = getDb()
  const deck = (values: { name: string; workspaceId?: string | null }) =>
    db.insert(decks).values(values).returning().all()[0]!.id
  installDeck = deck({ name: 'Install content', workspaceId: null })
  otherDeck = deck({ name: 'Theirs', workspaceId: OTHER })
})

describe('POST /api/cards', () => {
  it('refuses a deck in another workspace', async () => {
    const H = await import('@/server/handlers/cards/route')
    const res = await H.POST(owner.request('/api/cards', { method: 'POST', json: { deckId: otherDeck, ...card } }))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code ?? '').toBe('deck_not_in_workspace')
  })

  it('writes into the install deck, which is the control', async () => {
    const H = await import('@/server/handlers/cards/route')
    const res = await H.POST(
      owner.request('/api/cards', { method: 'POST', json: { deckId: installDeck, ...card } }),
    )
    expect(res.status).toBe(201)
  })
})

describe('PUT /api/cards?bulk=1', () => {
  it('refuses a deck in another workspace', async () => {
    const H = await import('@/server/handlers/cards/route')
    const res = await H.PUT(
      owner.request('/api/cards?bulk=1', {
        method: 'PUT',
        json: { deckId: otherDeck, items: [card] },
      }),
    )
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code ?? '').toBe('deck_not_in_workspace')
  })

  it('writes into the install deck, which is the control', async () => {
    const H = await import('@/server/handlers/cards/route')
    const res = await H.PUT(
      owner.request('/api/cards?bulk=1', {
        method: 'PUT',
        json: { deckId: installDeck, items: [card] },
      }),
    )
    expect(res.status).toBe(201)
  })
})
