/**
 * A deck id from a request body is checked against the caller's workspace before any card is written.
 *
 * The card writers take a card's workspace from its deck, so an unchecked id would file the card in
 * another workspace's deck and label the card with that workspace. Each route that accepts a deck id
 * from the caller is exercised twice: a deck outside the workspace is refused with its own code, and
 * a deck inside it still works.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, createNote, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER = 'ws-somebody-else'

let owner: TestOwner
let ownDeck: number
let otherDeck: number
let noteId: number
let cardId: number

const refusal = async (res: Response) => {
  const body = (await res.json()) as { code?: string; error?: string }
  return { status: res.status, code: body.code }
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = getDb()
  // The install's own workspace: a deck with no workspace label belongs to it.
  ownDeck = db.insert(decks).values({ name: 'Mine' }).returning().all()[0]!.id
  otherDeck = db.insert(decks).values({ name: 'Theirs', workspaceId: OTHER }).returning().all()[0]!.id
  noteId = createNote(
    { workspaceId: null },
    { title: 'Photosynthesis', content: '- Chlorophyll absorbs light' },
    { db },
  ).note.id
  cardId = db
    .insert(cards)
    .values({
      deckId: ownDeck,
      type: 'basic',
      due: '2020-01-01T00:00:00.000Z',
      content: { basic: { front: 'a', back: 'b' } } as never,
    })
    .returning()
    .all()[0]!.id
})

const segment = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

describe('POST /api/cards/from-note', () => {
  it('refuses a deck from another workspace with its own code', async () => {
    const H = await import('@/server/handlers/cards/from-note/route')
    const res = await H.POST(
      owner.request('/api/cards/from-note', { method: 'POST', json: { noteId, deckId: otherDeck } }),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('still writes the card when the deck is in the caller workspace', async () => {
    const H = await import('@/server/handlers/cards/from-note/route')
    const res = await H.POST(
      owner.request('/api/cards/from-note', { method: 'POST', json: { noteId, deckId: ownDeck } }),
    )
    expect(res.status).toBe(200)
  })
})

describe('POST /api/cards/occlusion', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/cards/occlusion/route')
    const res = await H.POST(
      owner.request('/api/cards/occlusion', {
        method: 'POST',
        json: {
          deckId: otherDeck,
          imageId: 1,
          rects: [{ id: 'r1', x: 0, y: 0, w: 0.5, h: 0.5 }],
        },
      }),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })
})

describe('PATCH /api/cards/:id', () => {
  it('refuses moving a card into another workspace deck', async () => {
    const H = await import('@/server/handlers/cards/[id]/route')
    const res = await H.PATCH(
      owner.request(`/api/cards/${cardId}`, { method: 'PATCH', json: { deckId: otherDeck } }),
      segment(cardId),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })

  it('still moves the card within the caller workspace', async () => {
    const db = getDb()
    const second = db.insert(decks).values({ name: 'Second' }).returning().all()[0]!.id
    const H = await import('@/server/handlers/cards/[id]/route')
    const res = await H.PATCH(
      owner.request(`/api/cards/${cardId}`, { method: 'PATCH', json: { deckId: second } }),
      segment(cardId),
    )
    expect(res.status).toBe(200)
  })
})

describe('POST /api/cards/bulk move-deck', () => {
  it('refuses a deck from another workspace', async () => {
    const H = await import('@/server/handlers/cards/bulk/route')
    const res = await H.POST(
      owner.request('/api/cards/bulk', {
        method: 'POST',
        json: { mode: 'apply', ids: [cardId], action: { action: 'move-deck', deckId: otherDeck } },
      }),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })
})

describe('POST /api/capture/items/:id/accept', () => {
  it('refuses a card destination in another workspace deck', async () => {
    const H = await import('@/server/handlers/capture/items/[id]/accept/route')
    const res = await H.POST(
      owner.request('/api/capture/items/1/accept', {
        method: 'POST',
        json: { destination: 'card', deckId: otherDeck, front: 'f', back: 'b' },
      }),
      segment(1),
    )
    expect(await refusal(res)).toEqual({ status: 403, code: 'deck_not_in_workspace' })
  })
})
