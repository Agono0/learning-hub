/**
 * The leech decomposition writes into a deck the request body names, and that deck is the caller's
 * or the request is refused.
 *
 * The body may name the target two ways: `deckId` directly, or `originalCardId`, whose deck the
 * handler reads and then writes into. Neither id was checked against the caller's workspace, so a
 * request could post cards into a deck in another workspace. The card carried that deck's
 * workspace, so it landed inside the other workspace as an ordinary row, and the unscoped-insert
 * ratchet in `packages/db/tests/tenancy-decisions.test.ts` cannot see it: a row scoped to the wrong
 * workspace looks scoped.
 *
 * The admitted half is the install's own deck, which is the deck a single-device install has. The
 * contract for a deck labelled with a named workspace is the one `tests/decks-reset-settings-
 * workspace-scope.test.ts` pins for the deck family: the owner's session belongs to the install,
 * not to a named workspace, so that deck is refused with `deck_not_in_workspace`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-weakness-deck-scope-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const DECK_WS = 'ws-decomp-own'

type Route = Record<string, (req: Request) => Promise<Response>>

let owner: TestOwner
let store: typeof import('@learning-hub/db')
let deckInOwn: number
let deckInInstall: number
let cardInOwn: number
let cardInInstall: number

const candidates = [{ front: 'atomic idea', back: 'one note' }]

const post = (body: unknown) =>
  owner.request('/api/curriculum/skills/weakness-v2', {
    method: 'POST',
    json: { action: 'apply_decomposition', candidates, ...(body as object) },
  })

const route = async () =>
  (await import('@/server/handlers/curriculum/skills/weakness-v2/route')) as unknown as Route

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  store = db
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: DECK_WS,
      name: 'Decomposition workspace',
      slug: 'decomp-own',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  const deck = (values: Record<string, unknown>) =>
    (
      db.getDb()
        .insert(db.decks)
        .values(values as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  const card = (values: Record<string, unknown>) =>
    (
      db.getDb()
        .insert(db.cards)
        .values({ type: 'basic', content: { basic: { front: 'q', back: 'a' } }, due: new Date().toISOString(), ...values } as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  deckInOwn = deck({ name: 'Decomposition deck', workspaceId: DECK_WS })
  deckInInstall = deck({ name: 'Install deck' })
  cardInOwn = card({ deckId: deckInOwn, workspaceId: DECK_WS })
  cardInInstall = card({ deckId: deckInInstall })
})

describe('a deck in another workspace', () => {
  it('is refused when the body names it', async () => {
    const r = await route()
    const res = await r.POST!(post({ deckId: deckInOwn }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })

  it('is refused when the body names a card in it', async () => {
    const r = await route()
    const res = await r.POST!(post({ originalCardId: cardInOwn }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })
})

describe("the install's own deck", () => {
  it('is written to when the body names it', async () => {
    const r = await route()
    const res = await r.POST!(post({ deckId: deckInInstall }))
    expect(res.status).toBeLessThan(300)
  })

  it('is written to when the body names a card in it', async () => {
    const r = await route()
    const res = await r.POST!(post({ originalCardId: cardInInstall }))
    expect(res.status).toBeLessThan(300)
  })
})

describe('a card in another workspace, when the body names a deck of the caller\'s', () => {
  it('is not suspended, and the answer says what happened', async () => {
    // A deck id in the body skips the deck check that stands in for the card check, so this is the
    // path where the suspend used to reach another workspace's card by its id alone (#2421).
    const r = await route()
    const res = await r.POST!(
      post({
        deckId: deckInInstall,
        originalCardId: cardInOwn,
        candidates: [{ front: 'cross-tenant idea', back: 'one note' }],
      }),
    )
    expect(res.status).toBeLessThan(300)
    expect(((await res.json()) as { originalSuspended: boolean }).originalSuspended).toBe(false)
    const row = store
      .getDb()
      .select()
      .from(store.cards)
      .where((await import('drizzle-orm')).eq(store.cards.id, cardInOwn))
      .get() as { suspended: boolean } | undefined
    expect(row?.suspended).toBe(false)
  })
})
