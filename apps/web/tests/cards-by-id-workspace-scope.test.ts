/**
 * A card addressed by its own id is refused to a key pinned to another workspace.
 *
 * The card's workspace is its deck's, and no field in the request names it: the path carries the
 * card id, the body carries content. `holdKeyToItsWorkspace` (lib/api.ts) holds a key to its pin
 * against a workspace id in the query or body, and there is none here, so nothing compared the pin
 * to the card before this. Measured on main with a key pinned to workspace B against a card in a
 * deck in workspace A: PATCH answered 200 and rewrote the card's content. That is the failure these
 * cases are written against - each one was red before the guard and is green after it.
 *
 * The guard is the seat on the deck's workspace (`requireCardInCallerWorkspace`), not the pin, so
 * the admitted half is a key pinned to the deck's own workspace and the owner's session, which
 * holds a seat everywhere.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-scope-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const DECK_WS = 'ws-deck-a'
const KEY_WS = 'ws-key-b'

type Route = Record<string, (req: Request, ctx: unknown) => Promise<Response>>

let owner: TestOwner
let elsewhere: RestrictedKey
let atHome: RestrictedKey
let cardInDeckA: number

const call = (
  method: 'GET' | 'PATCH',
  cardId: number,
  headers: Record<string, string>,
  body?: unknown,
) =>
  new Request(new URL(`/api/cards/${cardId}`, ORIGIN), {
    method,
    headers: { host: 'localhost:3000', origin: ORIGIN, ...headers, ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  for (const [id, name, slug] of [
    [DECK_WS, 'Deck workspace', 'deck-ws'],
    [KEY_WS, 'Key workspace', 'key-ws'],
  ] as const) {
    db.getDb()
      .insert(db.workspaces)
      .values({
        id,
        name,
        slug,
        createdBy: owner.actorId,
        createdWith: {},
        createdAt: new Date().toISOString(),
      })
      .run()
  }
  const deck = db
    .getDb()
    .insert(db.decks)
    .values({ name: 'Deck in A', workspaceId: DECK_WS } as never)
    .returning()
    .all()[0] as { id: number }
  cardInDeckA = (
    db
      .getDb()
      .insert(db.cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        stability: 12.5,
        difficulty: 4.25,
        content: { basic: { front: 'front', back: 'back' } } as never,
      })
      .returning()
      .all()[0] as { id: number }
  ).id
  elsewhere = mintRestrictedKey(owner, { workspaceId: KEY_WS, label: 'pinned to B' })
  atHome = mintRestrictedKey(owner, { workspaceId: DECK_WS, label: 'pinned to A' })
})

const patch = { content: { basic: { front: 'edited from elsewhere', back: 'back' } } }
const ctx = (cardId: number) => ({ params: Promise.resolve({ id: String(cardId) }) })

describe('a card in another workspace', () => {
  it('is not readable by a key pinned elsewhere', async () => {
    const route = (await import('@/server/handlers/cards/[id]/route')) as unknown as Route
    const res = await route.GET!(call('GET', cardInDeckA, elsewhere.headers), ctx(cardInDeckA))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'wrong_workspace' })
  })

  it('is not rewritten by a key pinned elsewhere', async () => {
    const route = (await import('@/server/handlers/cards/[id]/route')) as unknown as Route
    const res = await route.PATCH!(
      call('PATCH', cardInDeckA, elsewhere.headers, patch),
      ctx(cardInDeckA),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'wrong_workspace' })
  })
})

describe('the same card, to callers who hold the seat', () => {
  it('is readable and rewritable by a key pinned to the deck workspace', async () => {
    const route = (await import('@/server/handlers/cards/[id]/route')) as unknown as Route
    const read = await route.GET!(call('GET', cardInDeckA, atHome.headers), ctx(cardInDeckA))
    expect(read.status).toBe(200)
    const write = await route.PATCH!(call('PATCH', cardInDeckA, atHome.headers, patch), ctx(cardInDeckA))
    expect(write.status).toBe(200)
  })

  it("is readable and rewritable by the owner's session", async () => {
    const route = (await import('@/server/handlers/cards/[id]/route')) as unknown as Route
    const req = owner.request(`/api/cards/${cardInDeckA}`)
    const read = await route.GET!(await req, ctx(cardInDeckA))
    expect(read.status).toBe(200)
    const write = await route.PATCH!(
      await owner.request(`/api/cards/${cardInDeckA}`, { method: 'PATCH', json: patch }),
      ctx(cardInDeckA),
    )
    expect(write.status).toBe(200)
  })
})
