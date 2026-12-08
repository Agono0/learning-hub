/**
 * Every route that writes into a deck the request body names checks that deck against the caller.
 *
 * `requireDeckInWorkspace` has been the check for the deck family since #6116, but seven writers
 * took a deck id from the body and never called it, so a request could name a deck in another
 * workspace and have cards, notes or an undo written into it. The card carried that deck's
 * workspace, so it landed inside the other workspace as an ordinary row, which is why the
 * unscoped-insert ratchet could not see any of it.
 *
 * The admitted half is an install-level deck, `workspaceId` null, which the product still has: the
 * install's own session writes there exactly as before. The refused half is a deck in a named
 * workspace, which the install's session does not hold a seat in.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-check-writes-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_WS = 'ws-deck-check-other'

type Route = Record<string, (req: Request, ctx?: unknown) => Promise<Response>>

let owner: TestOwner
let deckElsewhere: number
let deckInInstall: number
let db: typeof import('@learning-hub/db')

/** How many cards the deck holds, so a refusal can be shown to have left them alone. */
function cardsIn(deckId: number): number {
  return db.getDb().select().from(db.cards).where(eq(db.cards.deckId, deckId)).all().length
}

const post = (path: string, json: unknown) => owner.request(path, { method: 'POST', json })

beforeAll(async () => {
  db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: OTHER_WS,
      name: 'Another workspace',
      slug: 'deck-check-other',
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
  deckElsewhere = deck({ name: 'Deck elsewhere', workspaceId: OTHER_WS })
  for (const front of ['q one', 'q two']) {
    db.getDb()
      .insert(db.cards)
      .values({
        deckId: deckElsewhere,
        workspaceId: OTHER_WS,
        type: 'basic',
        content: { basic: { front, back: 'a' } },
        due: new Date().toISOString(),
      } as never)
      .run()
  }
  deckInInstall = deck({ name: 'Deck in the install' })
})

const route = async (path: string) => (await import(path)) as unknown as Route

describe('a deck in another workspace', () => {
  it('takes no cards from highlights', async () => {
    const r = await route('@/server/handlers/highlights/cards/route')
    const res = await r.POST!(
      post('/api/highlights/cards', { deckId: deckElsewhere, items: [{ highlightId: 1, front: 'q' }] }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })

  it('takes no cards from a mindmap', async () => {
    const r = await route('@/server/handlers/mindmaps/[id]/cards/route')
    const res = await r.POST!(post('/api/mindmaps/1/cards', { deckId: deckElsewhere }), {
      params: { id: '1' },
    })
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })

  it('takes no note', async () => {
    const r = await route('@/server/handlers/notes/route')
    const res = await r.POST!(post('/api/notes', { title: 'Note body for the deck check', deckId: deckElsewhere }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })

  it('cannot have its cards replaced, and keeps every card it had', async () => {
    const r = await route('@/server/handlers/cards/bulk-replace/route')
    const before = cardsIn(deckElsewhere)
    expect(before).toBeGreaterThan(0)
    const res = await r.POST!(
      post('/api/cards/bulk-replace', {
        deckId: deckElsewhere,
        field: 'front',
        find: 'q',
        replace: 'replaced',
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
    // The refusal is not enough on its own: a partial replace would also refuse.
    expect(cardsIn(deckElsewhere)).toBe(before)
  })

  it('cannot have an import undone inside it, and keeps every card it had', async () => {
    const r = await route('@/server/handlers/import/undo/route')
    const before = cardsIn(deckElsewhere)
    expect(before).toBeGreaterThan(0)
    const res = await r.POST!(post('/api/import/undo', { deckId: deckElsewhere, mode: 'delete-all' }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
    expect(cardsIn(deckElsewhere)).toBe(before)
  })

  it('is not planned over by exam prep', async () => {
    const r = await route('@/server/handlers/exam-prep/accept/route')
    const res = await r.POST!(post('/api/exam-prep/accept', { examId: 1, deckIds: [deckElsewhere] }))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })

  it('takes no remediation cards from the simulator', async () => {
    const r = await route('@/server/handlers/curriculum/exam/simulator/route')
    const res = await r.POST!(
      post('/api/curriculum/exam/simulator', {
        action: 'create_cards_from_misses',
        deckId: deckElsewhere,
        misses: [{ front: 'q', back: 'a' }],
      }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })
})

describe("the install's own deck", () => {
  it('still takes a note', async () => {
    const r = await route('@/server/handlers/notes/route')
    const res = await r.POST!(post('/api/notes', { title: 'Note body for the deck check', deckId: deckInInstall }))
    expect(res.status).toBeLessThan(300)
  })
})
