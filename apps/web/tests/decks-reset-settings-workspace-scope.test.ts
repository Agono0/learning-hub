/**
 * Reset settings on a deck addressed by id is refused to a key pinned to another workspace.
 *
 * The path names the deck and nothing in the request names a workspace, so the key pin has nothing
 * to compare, and the route read the deck by id alone. Measured on main with a key pinned to
 * workspace B against a deck in workspace A: the POST answered 200.
 *
 * The admitted half is the same key pinned to the deck's own workspace, and the owner's session,
 * which holds a seat everywhere.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-reset-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const DECK_WS = 'ws-deck-own'
const KEY_WS = 'ws-key-other'

type Route = Record<string, (req: Request, ctx: unknown) => Promise<Response>>

let owner: TestOwner
let elsewhere: RestrictedKey
let atHome: RestrictedKey
let deckInOwn: number
let deckInInstall: number

const call = (deckId: number, headers: Record<string, string>) =>
  new Request(new URL(`/api/decks/${deckId}/reset-settings`, ORIGIN), {
    method: 'POST',
    headers: { host: 'localhost:3000', origin: ORIGIN, 'content-type': 'application/json', ...headers },
    body: JSON.stringify({}),
  })
const ctx = (deckId: number) => ({ params: Promise.resolve({ id: String(deckId) }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  for (const [id, name, slug] of [
    [DECK_WS, 'Deck workspace', 'deck-own'],
    [KEY_WS, 'Key workspace', 'key-other'],
  ] as const) {
    db.getDb()
      .insert(db.workspaces)
      .values({ id, name, slug, createdBy: owner.actorId, createdWith: {}, createdAt: new Date().toISOString() })
      .run()
  }
  deckInOwn = (
    db
      .getDb()
      .insert(db.decks)
      .values({ name: 'Deck in its workspace', workspaceId: DECK_WS } as never)
      .returning()
      .all()[0] as { id: number }
  ).id
  deckInInstall = (
    db.getDb().insert(db.decks).values({ name: 'Deck in the install' }).returning().all()[0] as {
      id: number
    }
  ).id
  elsewhere = mintRestrictedKey(owner, { workspaceId: KEY_WS, label: 'pinned elsewhere' })
  atHome = mintRestrictedKey(owner, { workspaceId: DECK_WS, label: 'pinned at home' })
})

describe('a deck in another workspace', () => {
  it('cannot have its settings reset by a key pinned elsewhere', async () => {
    const route = (await import('@/server/handlers/decks/[id]/reset-settings/route')) as unknown as Route
    const res = await route.POST!(call(deckInOwn, elsewhere.headers), ctx(deckInOwn))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })
})

describe('the same deck, to callers who hold the seat', () => {
  it('is reset by a key pinned to the deck workspace', async () => {
    const route = (await import('@/server/handlers/decks/[id]/reset-settings/route')) as unknown as Route
    const res = await route.POST!(call(deckInOwn, atHome.headers), ctx(deckInOwn))
    expect(res.status).toBe(200)
  })

  it("is reset by the owner's session", async () => {
    // The owner's session belongs to the install, not to a named workspace, so the deck it may
    // reset is the install's own. A deck labelled with a named workspace is refused to it with
    // `deck_not_in_workspace`, which is the same contract `tests/deck-scope-api.test.ts` pins for
    // every route in the deck family.
    const route = (await import('@/server/handlers/decks/[id]/reset-settings/route')) as unknown as Route
    const req = await owner.request(`/api/decks/${deckInInstall}/reset-settings`, {
      method: 'POST',
      json: {},
    })
    const res = await route.POST!(req, ctx(deckInInstall))
    expect(res.status).toBe(200)
  })
})
