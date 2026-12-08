/**
 * A teach-back gap-card carries the workspace of the deck it lands in (#2421).
 *
 * `POST /api/ai/feynman/grade` writes up to five cards into a deck: the one named in the body, the
 * "Teach-backs" deck it finds, or the one it creates. Whichever branch supplied it, the card's
 * workspace is that deck's - the rule `addBasicCard` applies - not the caller's workspace, because
 * a deck can be handed between workspaces and the card follows its deck.
 *
 * Before this the insert left the column empty, which is what put the site in the `UNSCOPED_INSERTS`
 * ratchet in `packages/db/tests/tenancy-decisions.test.ts`. The grade route is graded into a deck
 * that already has a workspace here, so the assertion is a real value rather than null.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-feynman-scope-')), 'f.db')

vi.mock('@/lib/ai', () => {
  class AIUnavailableError extends Error {}
  return {
    AIUnavailableError,
    requireAI: async () => ({
      generateJSON: async () => ({
        coverage: 70,
        misconceptions: [],
        gaps: ['why'],
        suggestedCards: [{ front: 'Q1', back: 'A1' }],
      }),
    }),
  }
})

const WS = 'ws-feynman-scope'

let grade: typeof import('../src/server/handlers/ai/feynman/grade/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner

beforeAll(async () => {
  grade = await import('../src/server/handlers/ai/feynman/grade/route')
  db = await import('@learning-hub/db')
  owner = await makeTestOwner()
})

describe('the workspace a teach-back card carries', () => {
  it('is its deck’s, and is not left empty', async () => {
    const deck = db.findOrCreateDeck({ workspaceId: WS }, 'Teach-backs')
    const session = db.createChatSession({
      kind: 'feynman',
      title: 'Heat',
      messages: [{ role: 'user', content: 'Heat flows from hot to cold.' }],
    })
    const res = await grade.POST(
      owner.request('/api/ai/feynman/grade', {
        method: 'POST',
        json: { sessionId: session.id, deckId: deck.id },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { createdCards: number[] }
    expect(body.createdCards.length).toBeGreaterThan(0)
    for (const id of body.createdCards) {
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
