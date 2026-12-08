/**
 * Two curriculum routes write cards into a deck, and the card carries that deck's workspace (#2421).
 *
 * A card belongs to a deck and the deck belongs to a workspace, so the card's workspace is the
 * deck's, read at the write - the rule the repos already apply in `addBasicCard`. Both of these
 * routes inserted cards directly and left the column empty, which is what put their three insert
 * sites in the `UNSCOPED_INSERTS` ratchet in `packages/db/tests/tenancy-decisions.test.ts`.
 *
 * The decks here have a workspace, so the assertion is a real value rather than null. That is why
 * the caller is a session pinned to that workspace: both routes now check the deck against the
 * caller, and an unpinned owner's session belongs to the install, so it is refused a deck labelled
 * with a named workspace - the contract `tests/weakness-v2-deck-scope.test.ts` pins for the same
 * route. A pinned session makes the deck the caller's, which is the situation these two routes
 * exist to write in.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { memberSession } from './helpers/member-session'
import { keyWorkspace } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-scope-')), 'c.db')

const ORIGIN = 'http://localhost:3000'

let exam: typeof import('../src/server/handlers/curriculum/exam/simulator/route')
let weakness: typeof import('../src/server/handlers/curriculum/skills/weakness-v2/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner
let pinned: TestOwner
let WS: string

beforeAll(async () => {
  exam = await import('../src/server/handlers/curriculum/exam/simulator/route')
  weakness = await import('../src/server/handlers/curriculum/skills/weakness-v2/route')
  db = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: ORIGIN })
  // A live workspace the owner holds a seat in, and the owner's session pinned to it: the deck's
  // workspace is then the caller's workspace, so the write is the caller's own.
  WS = keyWorkspace(owner, 'Curriculum scope')
  pinned = await memberSession(owner.actorId, { workspaceId: WS, origin: ORIGIN })
})

function workspaceOf(cardId: number): string | null | undefined {
  return db
    .getDb()
    .select({ workspaceId: db.cards.workspaceId })
    .from(db.cards)
    .where(eq(db.cards.id, cardId))
    .get()?.workspaceId
}

describe('the workspace a curriculum-written card carries', () => {
  it('is the deck’s on the exam simulator’s remediation cards', async () => {
    const deck = db.findOrCreateDeck({ workspaceId: WS }, 'Simulator remediation')
    const res = await exam.POST(
      pinned.request('/api/curriculum/exam/simulator', {
        method: 'POST',
        json: {
          action: 'create_cards_from_misses',
          deckId: deck.id,
          misses: [{ front: 'What is osmosis?', back: 'Water across a membrane.' }],
        },
      }),
    )
    expect(res.status).toBe(200)
    const rows = db
      .getDb()
      .select({ id: db.cards.id })
      .from(db.cards)
      .where(eq(db.cards.deckId, deck.id))
      .all()
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(workspaceOf(row.id)).toBe(WS)
  })

  it('is the deck’s on the leech decomposition', async () => {
    const deck = db.findOrCreateDeck({ workspaceId: WS }, 'Decomposed leeches')
    const res = await weakness.POST(
      pinned.request('/api/curriculum/skills/weakness-v2', {
        method: 'POST',
        json: {
          action: 'apply_decomposition',
          deckId: deck.id,
          candidates: [
            { front: 'Which organelle makes ATP?', back: 'The mitochondrion.', format: 'basic' },
            { front: 'The mitochondrion makes {ATP}.', back: 'ATP', format: 'cloze' },
          ],
        },
      }),
    )
    expect(res.status).toBe(200)
    const rows = db
      .getDb()
      .select({ id: db.cards.id })
      .from(db.cards)
      .where(eq(db.cards.deckId, deck.id))
      .all()
    expect(rows.length).toBeGreaterThan(0)
    for (const row of rows) expect(workspaceOf(row.id)).toBe(WS)
  })
})
