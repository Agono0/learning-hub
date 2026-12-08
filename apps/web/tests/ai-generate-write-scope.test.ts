/**
 * A generated cloze carries the workspace of the deck it lands in (#2421).
 *
 * `POST /api/ai/generate` with `kind: 'cloze'` writes up to twenty cards into a deck named in the
 * payload. The card's workspace is the deck's, read in the same transaction as the write - the rule
 * `addBasicCard` applies - not the caller's workspace, because a deck can be handed between
 * workspaces and the card follows its deck.
 *
 * Before this the insert left the column empty, which is what put the site in the `UNSCOPED_INSERTS`
 * ratchet in `packages/db/tests/tenancy-decisions.test.ts`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ai-generate-scope-')), 'g.db')

vi.mock('@/lib/ai', () => {
  class AIUnavailableError extends Error {}
  return {
    AIUnavailableError,
    requireAI: async () => ({
      generateJSON: async () => ({
        cards: [{ text: 'The cell is the unit of life.', answers: ['cell'] }],
      }),
    }),
  }
})

const WS = 'ws-ai-generate'

let generate: typeof import('../src/server/handlers/ai/generate/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner

beforeAll(async () => {
  generate = await import('../src/server/handlers/ai/generate/route')
  db = await import('@learning-hub/db')
  owner = await makeTestOwner()
})

describe('the workspace a generated cloze carries', () => {
  it('is its deck’s, and is not left empty', async () => {
    const deck = db.findOrCreateDeck({ workspaceId: WS }, 'AI generate deck')
    const res = await generate.POST(
      owner.request('/api/ai/generate', {
        method: 'POST',
        json: {
          kind: 'cloze',
          payload: { text: 'The cell is the unit of life.', deckId: deck.id },
        },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { cards: number[] }
    expect(body.cards.length).toBeGreaterThan(0)
    for (const id of body.cards) {
      const row = db
        .getDb()
        .select({ workspaceId: db.cards.workspaceId })
        .from(db.cards)
        .where(eq(db.cards.id, id))
        .get()
      expect(row?.workspaceId).toBe(WS)
    }
  })
})
