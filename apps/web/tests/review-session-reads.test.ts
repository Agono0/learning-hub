/**
 * GET /api/review: what a session request reads.
 *
 * The queue used to pull whole card rows for up to a thousand candidates and
 * then throw away all but the twenty it kept, content and all. It also grouped
 * the entire revlog table, which grows with every review ever made, to find the
 * latest review of each candidate. Both are per-request costs that grow with
 * data the request does not use.
 *
 * The behaviour case below proves the response is unchanged. The two source
 * cases pin the shape of the read, which no response can show: that the
 * candidate select names its columns, and that the latest-review query is
 * scoped to the candidates. A revert to whole-row candidates or an unscoped
 * revlog scan fails them.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-reads-')), 'r.db')

const routeSource = readFileSync(
  new URL('../src/server/handlers/review/route.ts', import.meta.url),
  'utf8',
)

type Mods = {
  route: typeof import('../src/server/handlers/review/route')
  db: typeof import('@learning-hub/db')
}
let M: Mods
const day = 86_400_000
const iso = (d: number) => new Date(Date.now() + d * day).toISOString()

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const route = await import('../src/server/handlers/review/route')
  M = { route, db }
  const [deck] = db.db.insert(db.decks).values({ name: 'Reads' }).returning().all()
  // Enough candidates that a whole-row read is visibly wasteful, each with a
  // content payload big enough to matter if a thousand of them are loaded.
  const filler = 'x'.repeat(2000)
  const rows: (typeof db.cards.$inferInsert)[] = Array.from({ length: 120 }, (_, i) => ({
    deckId: deck!.id,
    type: 'basic',
    content: { basic: { front: `card ${i}`, back: filler } } as never,
    state: 2,
    stability: 10,
    difficulty: 5,
    reps: 3,
    scheduledDays: 10,
    lastReview: iso(-3),
    due: iso(-1),
  }))
  db.db.insert(db.cards).values(rows).run()
})

describe('GET /api/review reads only what it needs', () => {
  it('names the candidate columns instead of selecting whole rows', () => {
    const from = routeSource.indexOf('const candidateRows')
    const to = routeSource.indexOf('const recentByCard')
    expect(from).toBeGreaterThan(-1)
    expect(to).toBeGreaterThan(from)
    const candidates = routeSource.slice(from, to)
    expect(candidates).toContain('.select({')
    for (const column of [
      'id: cards.id',
      'deckId: cards.deckId',
      'due: cards.due',
      'state: cards.state',
    ])
      expect(candidates).toContain(column)
    // No bare `.select()` (every column, content included) in the candidate read.
    expect(candidates).not.toMatch(/\.select\(\)\s*\n\s*\.from\(cards\)/)
  })

  it('scopes the latest-review query to the candidates', () => {
    // The query itself lives in latestActiveRevlogByCard (packages/db, with its own test for the
    // SQL scoping). What the route owns is which ids it hands over: the candidates, not every card.
    expect(routeSource).toContain('latestActiveRevlogByCard(candidateRows.map((row) => row.id))')
  })

  it('reads the full rows for the kept cards only', () => {
    const sessionIdsAt = routeSource.indexOf('const sessionIds')
    expect(sessionIdsAt).toBeGreaterThan(-1)
    const after = routeSource.slice(sessionIdsAt)
    expect(after).toContain('inArray(cards.id, sessionIds)')
  })

  it('still returns the kept cards with their content and previews', async () => {
    const res = await M.route.GET(
      new Request('http://localhost/api/review?limit=5', { headers: ownerHeaders() }),
    )
    const body = (await res.json()) as {
      ok: boolean
      cards: Array<{
        id: number
        content?: { basic?: { front?: string } }
        intervals?: Record<string, unknown>
      }>
    }
    expect(body.ok).toBe(true)
    expect(body.cards).toHaveLength(5)
    for (const card of body.cards) {
      expect(card.content?.basic?.front).toMatch(/^card \d+$/)
      expect(Object.keys(card.intervals ?? {}).length).toBeGreaterThan(0)
    }
  })
})
