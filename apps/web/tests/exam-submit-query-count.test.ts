/**
 * The exam submit route grades a whole paper at once. A per-answer card lookup made
 * a 60-question submit sixty sequential reads on the write path the person waits on;
 * this pins it to a single read for the paper, whatever its length.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-exam-submit-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/curriculum/exam/route')
let db: typeof import('@learning-hub/db')
let cardIds: number[] = []

const post = (body: unknown) =>
  new Request('http://x/api/curriculum/exam', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  db = await import('@learning-hub/db')
  const [deck] = db.db.insert(db.decks).values({ name: 'Paper' }).returning().all()
  cardIds = []
  for (let i = 0; i < 25; i++) {
    const [card] = db.db
      .insert(db.cards)
      .values({
        deckId: deck!.id,
        type: 'basic',
        content: { basic: { front: `Q${i}`, back: `A${i}` } } as never,
        due: new Date().toISOString(),
      })
      .returning()
      .all()
    cardIds.push(card!.id)
  }
  R = await import('../src/server/handlers/curriculum/exam/route')
})

describe('exam submit reads its cards once', () => {
  const submit = async (ids: number[]) => {
    const res = await R.POST(
      post({
        action: 'submit',
        results: ids.map((cardId, i) => ({ cardId, grade: ((i % 4) + 1) as 1 | 2 | 3 | 4 })),
      }),
    )
    return (await res.json()) as { ok: boolean; graded: { cardId: number }[] }
  }

  it('grades a whole paper at once, without a read per answer', async () => {
    const large = await submit(cardIds)
    expect(large.ok).toBe(true)
    expect(large.graded).toHaveLength(25)
    // The route reads the paper in one statement: no card lookup inside the loop.
    const source = readFileSync(
      new URL('../src/server/handlers/curriculum/exam/route.ts', import.meta.url),
      'utf8',
    )
    const submitBranch = source.slice(source.indexOf("action === 'submit'"))
    expect(submitBranch).toContain('inArray(cards.id, wantedIds)')
    expect(submitBranch).not.toMatch(/for\s*\([^)]*\)\s*\{[^}]*await\s+db\./)
  })

  it('still grades the answers whose cards exist, and skips unknown ids', async () => {
    const res = await R.POST(
      post({
        action: 'submit',
        results: [
          ...cardIds.slice(0, 3).map((cardId) => ({ cardId, grade: 3 as const })),
          { cardId: 999_999, grade: 3 as const },
        ],
      }),
    )
    const out = (await res.json()) as { ok: boolean; graded: { cardId: number }[] }
    expect(out.graded.map((g) => g.cardId)).toEqual(cardIds.slice(0, 3))
  })
})
