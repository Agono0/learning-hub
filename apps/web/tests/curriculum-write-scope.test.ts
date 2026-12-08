/**
 * Two curriculum routes write cards into a deck, and the card carries that deck's workspace (#2421).
 *
 * A card belongs to a deck and the deck belongs to a workspace, so the card's workspace is the
 * deck's, read at the write - the rule the repos already apply in `addBasicCard`. Both of these
 * routes inserted cards directly and left the column empty, which is what put their three insert
 * sites in the `UNSCOPED_INSERTS` ratchet in `packages/db/tests/tenancy-decisions.test.ts`.
 *
 * The decks here have a workspace, so the assertion is a real value rather than null.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-curriculum-scope-')), 'c.db')

const WS = 'ws-curriculum-scope'

let exam: typeof import('../src/server/handlers/curriculum/exam/simulator/route')
let weakness: typeof import('../src/server/handlers/curriculum/skills/weakness-v2/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner

beforeAll(async () => {
  exam = await import('../src/server/handlers/curriculum/exam/simulator/route')
  weakness = await import('../src/server/handlers/curriculum/skills/weakness-v2/route')
  db = await import('@learning-hub/db')
  owner = await makeTestOwner()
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
      owner.request('/api/curriculum/exam/simulator', {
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
      owner.request('/api/curriculum/skills/weakness-v2', {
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
