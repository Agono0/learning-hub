/**
 * GET /api/review under `order: 'auto'`: the order the learner gets follows what the cards are made
 * of.
 *
 * `auto` is resolved by material first — word-like material blocks, everything else interleaves
 * (Brunmair & Richter 2019). The material is read from the card's `type` column, and that read is
 * the thing this file exists to protect: when it read the wrong column every session reported
 * `unknown`, which interleaves, so the word-decks block rule could never fire and nothing went red.
 *
 * Both cases therefore assert the served sequence, not the field: with word-type cards the decks
 * come back in contiguous blocks, and with recognition-type cards they come back round-robin. A
 * wrong-column read turns the first case into an interleaved session and fails on the sequence
 * itself, whatever `shape.material` happens to say.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-material-')), 'm.db')

type Mods = {
  route: typeof import('../src/server/handlers/review/route')
  db: typeof import('@learning-hub/db')
}
let M: Mods
const day = 86_400_000
const iso = (d: number) => new Date(Date.now() + d * day).toISOString()

interface SessionBody {
  ok: boolean
  teaching: {
    shape: { order: 'blocked' | 'interleaved'; orderMode: string; material: string | null }
  }
  cards: Array<{ id: number; deckId: number }>
}

/** Decks the session can see, one per card format under test. */
const decks: Record<string, number> = {}

function seedDeck(
  db: Mods['db'],
  name: string,
  type: typeof db.cards.$inferInsert.type,
  count: number,
): number {
  const [deck] = db.db.insert(db.decks).values({ name }).returning().all()
  const rows: (typeof db.cards.$inferInsert)[] = Array.from({ length: count }, (_, i) => ({
    deckId: deck!.id,
    type,
    // CardContent.basic is exactly { front, back }, so this is the shape the app produces.
    content: { basic: { front: `${name} ${i}`, back: 'x' } },
    state: 2,
    stability: 10,
    difficulty: 5,
    reps: 3,
    scheduledDays: 10,
    lastReview: iso(-3),
    due: iso(-1),
  }))
  db.db.insert(db.cards).values(rows).run()
  return deck!.id
}

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const route = await import('../src/server/handlers/review/route')
  M = { route, db }
  // Six word-type cards in each of two decks, and six recognition-type cards in each of two more.
  // Every card is due, so the queue has to round-robin the decks and the shaper has something to
  // undo (blocked) or leave alone (interleaved).
  decks.wordsA = seedDeck(db, 'Words A', 'basic', 6)
  decks.wordsB = seedDeck(db, 'Words B', 'basic', 6)
  decks.mcqA = seedDeck(db, 'Mcq A', 'mcq', 6)
  decks.mcqB = seedDeck(db, 'Mcq B', 'mcq', 6)
})

async function session(deckIds: number[]): Promise<SessionBody> {
  const res = await M.route.GET(
    new Request(`http://localhost/api/review?limit=20&deckIds=${deckIds.join(',')}`, {
      headers: ownerHeaders(),
    }),
  )
  return (await res.json()) as SessionBody
}

/** The deck sequence the learner sees, as runs: [a,a,b,b] is blocked, [a,b,a,b] is interleaved. */
function runs(cards: SessionBody['cards']): number[] {
  return cards.map((c) => c.deckId).filter((id, i, all) => i === 0 || id !== all[i - 1])
}

describe('order: auto follows the card type', () => {
  it('blocks a word-type session, so the two decks arrive as two runs', async () => {
    const body = await session([decks.wordsA!, decks.wordsB!])
    expect(body.ok).toBe(true)
    expect(body.cards).toHaveLength(12)
    // The behaviour, not the field: a wrong-column read reports `unknown`, interleaves, and this
    // sequence becomes six runs of one deck each. Asserted first, so a regression fails here.
    expect(runs(body.cards)).toHaveLength(2)
    expect(body.teaching.shape.order).toBe('blocked')
  })

  it('interleaves a recognition-type session, so the decks alternate', async () => {
    const body = await session([decks.mcqA!, decks.mcqB!])
    expect(body.ok).toBe(true)
    expect(body.cards).toHaveLength(12)
    expect(runs(body.cards).length).toBeGreaterThan(2)
    expect(body.teaching.shape.order).toBe('interleaved')
  })
})
