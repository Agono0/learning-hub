/**
 * A card a route writes carries the workspace of its deck (#2421).
 *
 * `cards.workspaceId` is not something the caller passes: a card belongs to a deck, and the deck
 * belongs to a workspace, so the card's workspace is the deck's, read at the write. The repos do
 * that (`packages/db/src/repos/cards.ts:136` in the paste importer, `:175` in `addBasicCard`), and
 * three route handlers inserted cards directly and left the column empty - which is why they sat in
 * the `UNSCOPED_INSERTS` ratchet in `packages/db/tests/tenancy-decisions.test.ts`.
 *
 * The ratchet counts insert sites; this file shows what each of the three now puts in the column,
 * through the route, on a deck that has a workspace.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-write-scope-')), 'test.db')

const WS = 'ws-cards-write-scope'

let owner: TestOwner
let db: typeof import('@learning-hub/db')
let cardsRoute: typeof import('../src/server/handlers/cards/route')
let bulletRoute: typeof import('../src/server/handlers/cards/bullet/route')

beforeAll(async () => {
  owner = await makeTestOwner()
  db = await import('@learning-hub/db')
  cardsRoute = await import('../src/server/handlers/cards/route')
  bulletRoute = await import('../src/server/handlers/cards/bullet/route')
})

let seq = 0
function deckWithWorkspace(): number {
  return db.findOrCreateDeck({ workspaceId: WS }, `Write scope deck ${++seq}`).id
}

function workspaceOf(cardId: number): string | null | undefined {
  return db.db
    .select({ workspaceId: db.cards.workspaceId })
    .from(db.cards)
    .where(eq(db.cards.id, cardId))
    .get()?.workspaceId
}

describe('the workspace a route-written card carries', () => {
  it('is the deck’s on POST /api/cards', async () => {
    const deckId = deckWithWorkspace()
    const res = await cardsRoute.POST(
      owner.request('/api/cards', {
        method: 'POST',
        json: { deckId, type: 'basic', content: { basic: { front: 'q', back: 'a' } } },
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { card: { id: number } }
    expect(workspaceOf(body.card.id)).toBe(WS)
  })

  it('is the deck’s on the bulk paste, for every card it writes', async () => {
    const deckId = deckWithWorkspace()
    const res = await cardsRoute.PUT(
      owner.request('/api/cards?bulk=1', {
        method: 'PUT',
        json: {
          deckId,
          items: [
            { type: 'basic', content: { front: 'one', back: '1' } },
            { type: 'basic', content: { front: 'two', back: '2' } },
          ],
        },
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { cardIds: number[] }
    expect(body.cardIds).toHaveLength(2)
    for (const id of body.cardIds) expect(workspaceOf(id)).toBe(WS)
  })

  it('is the deck’s on the note-bullet card', async () => {
    const deckId = deckWithWorkspace()
    const note = db.db
      .insert(db.notes)
      .values({ workspaceId: WS, title: 'Write scope note' })
      .returning()
      .get()!
    const bullet = db.db
      .insert(db.noteBullets)
      .values({ workspaceId: WS, noteId: note.id, content: 'The cell is the unit of life.' })
      .returning()
      .get()!

    const res = await bulletRoute.POST(
      owner.request('/api/cards/bullet', {
        method: 'POST',
        json: {
          noteId: note.id,
          bulletId: bullet.id,
          deckId,
          content: 'The cell is the unit of life.',
        },
      }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { card: { id: number } }
    expect(workspaceOf(body.card.id)).toBe(WS)
  })
})
