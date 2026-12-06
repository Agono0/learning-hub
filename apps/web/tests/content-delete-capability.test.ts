/**
 * Deleting content asks for `content.delete`, and no scope grants it.
 *
 * `packages/core/src/publicapi/scopes.ts` maps every content scope to `content.create`,
 * `content.edit` and `content.read`; `content.delete` appears in no entry. So a key that may create
 * and edit content is still refused where content is destroyed, and a key is the only credential
 * that can lack the capability at all (the owner's session holds `*`).
 *
 * Two routes, both with no test of their own before this file:
 *   - `DELETE /api/decks/[id]` removes the deck and cascades its cards;
 *   - `DELETE /api/reading/inbox/[id]` removes one saved thing to read.
 *
 * The assertions are about the side effect, not only the status: after the refusal the deck is
 * still there with its cards, and the queue item is still in the queue. A 403 that still deleted
 * the row would be the failure this test exists to catch.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-content-delete-')), 'test.db')

// The specifier is the deep module, not the package index: `apps/web/src/lib/auth.ts` imports
// `principalLookup` from `@learning-hub/db/repos/owner-auth` since 5e81df2a2, so a mock of the index
// intercepts nothing and the real lookup answers 401 `unknown_key` for the test bearer (#4821).
vi.mock('@learning-hub/db/repos/owner-auth', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db/repos/owner-auth')>()
  return {
    ...real,
    // `page:write` is the widest content scope there is: create and edit. It is exactly the key
    // this file needs, because it holds every content capability except the destructive one.
    principalLookup: () =>
      restrictedPrincipalLookup(real.principalLookup(), { scopes: ['page:write'] }),
  }
})

const ORIGIN = 'http://localhost'
const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let deckRoute: typeof import('@/server/handlers/decks/[id]/route')
let inboxRoute: typeof import('@/server/handlers/reading/inbox/[id]/route')
let deckId: number
let itemId: number

const asKey = (path: string, method: string) =>
  new Request(new URL(path, ORIGIN), { method, headers: restrictedBearerHeaders(ORIGIN) })

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = store.getDb()
  deckId = db.insert(store.decks).values({ name: 'Delete me' }).returning().all()[0]!.id
  db.insert(store.cards)
    .values({
      deckId,
      type: 'basic',
      due: '2026-12-01T00:00:00.000Z',
      content: { basic: { front: 'the front', back: 'the back' } } as never,
    })
    .run()
  const added = store.readingInboxRepo.addReadingQueueItem({
    title: 'Delete me later',
    url: 'https://example.test/a',
  })
  itemId = added.item!.id
  deckRoute = await import('@/server/handlers/decks/[id]/route')
  inboxRoute = await import('@/server/handlers/reading/inbox/[id]/route')
})

const refusal = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

describe('a key that may edit content but not delete it', () => {
  it('cannot delete a deck, and the deck keeps its cards', async () => {
    await refusal(
      await deckRoute.DELETE(asKey(`/api/decks/${deckId}`, 'DELETE'), ctx(String(deckId))),
    )
    const deck = store.getDb().select().from(store.decks).where(eq(store.decks.id, deckId)).get()
    expect(deck).toBeDefined()
    const cards = store
      .getDb()
      .select()
      .from(store.cards)
      .where(eq(store.cards.deckId, deckId))
      .all()
    expect(cards).toHaveLength(1)
  })

  it('cannot remove a saved reading item, and the item stays in the queue', async () => {
    await refusal(
      await inboxRoute.DELETE(asKey(`/api/reading/inbox/${itemId}`, 'DELETE'), ctx(String(itemId))),
    )
    expect(store.readingInboxRepo.getReadingQueueItem(itemId)).not.toBeNull()
  })
})

describe('the owner, whose session holds every capability', () => {
  it('deletes the deck and its cards', async () => {
    const res = await deckRoute.DELETE(
      owner.request(`/api/decks/${deckId}`, { method: 'DELETE' }),
      ctx(String(deckId)),
    )
    expect(res.status).toBe(200)
    expect(
      store.getDb().select().from(store.decks).where(eq(store.decks.id, deckId)).get(),
    ).toBeUndefined()
    expect(
      store.getDb().select().from(store.cards).where(eq(store.cards.deckId, deckId)).all(),
    ).toHaveLength(0)
  })

  it('removes the saved reading item', async () => {
    const res = await inboxRoute.DELETE(
      owner.request(`/api/reading/inbox/${itemId}`, { method: 'DELETE' }),
      ctx(String(itemId)),
    )
    expect(res.status).toBe(200)
    expect(store.readingInboxRepo.getReadingQueueItem(itemId)).toBeNull()
  })
})
