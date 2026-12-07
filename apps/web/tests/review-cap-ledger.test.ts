/**
 * The review cap's ledger, and the raw-SQL ratchet that keeps handlers from growing their own.
 *
 * Two things live here.
 *
 * First, the ledger the daily review cap is measured against. It was written inside the review
 * route, with its own state rule (`revlog.state` is the pre-review state, so only cards already in
 * review state count) and its own tombstone filter. `executeReview` is the only writer of `revlog`
 * and it records that state on every row, so the route's copy was faithful — but the number was
 * the route's to define, and a change to what the column means would have moved the cap silently.
 * `servedTodayByDeck` now owns it, next to the other revlog reads.
 *
 * Second, the ratchet: a pinned list of the handler files that still issue raw SQL or `db.select`
 * instead of calling a repo. Equality is asserted in both directions, so a new file fails and so
 * does a fixed one that has not been removed from the list. The list can only shrink.
 */
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-review-cap-')), 'cap.db')

const ROOT = resolve(__dirname, '../../..')
const HANDLERS = join(ROOT, 'apps/web/src/server/handlers')

/**
 * Handler routes that still reach the database themselves. This list only shrinks: moving a query
 * into a repo means deleting its file here, and adding one means the review that adds it has to say
 * why. `review/route.ts` left the list when the cap ledger and the accuracy window moved into
 * `repos/review-recent.ts`. Two more left it between cuts (`decks/route.ts`, `reading/exposure/route.ts`),
 * which is the list doing its job: it shrank on its own as those moved to repos.
 */
const RAW_SQL_HANDLERS = [
  'ai/chat/route.ts',
  'ai/feynman/grade/route.ts',
  'ai/transport/route.ts',
  'analytics/consistency/route.ts',
  'analytics/route.ts',
  'arena/card/[id]/route.ts',
  'capture/settings/export/route.ts',
  'cards/[id]/explanation/route.ts',
  'cards/[id]/history/route.ts',
  'cards/[id]/route.ts',
  'cards/[id]/versions/route.ts',
  'cards/route.ts',
  'courses/[id]/preview/route.ts',
  'courses/shared/[token]/route.ts',
  'curriculum/courses/[id]/exam/route.ts',
  'curriculum/courses/[id]/slug/route.ts',
  'curriculum/exam/route.ts',
  'curriculum/exam/simulator/route.ts',
  'curriculum/glossary/route.ts',
  'curriculum/pace/route.ts',
  'curriculum/practice/route.ts',
  'curriculum/route.ts',
  'curriculum/skills/weakness-v2/route.ts',
  'dashboard/route.ts',
  'decks/[id]/daily-goal/route.ts',
  'decks/[id]/history/route.ts',
  'decks/[id]/reset-settings/route.ts',
  'decks/[id]/route.ts',
  'decks/doctor/route.ts',
  'export/route.ts',
  'first-run/route.ts',
  'focus/[id]/route.ts',
  'graph/route.ts',
  'journal/weekly/route.ts',
  'onboarding/detox/route.ts',
  'reports/[id]/dismiss/route.ts',
  'review/practice/route.ts',
  'review/route.ts',
  'settings/route.ts',
  'share/export/route.ts',
  'social/guilds/route.ts',
  'streaks/route.ts',
  'study-days/route.ts',
  'tasks-schedule/route.ts',
  'tutor/voice-session/route.ts',
]

function walk(dir: string, match: (name: string) => boolean): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, match))
    else if (match(entry.name)) out.push(full)
  }
  return out
}

const code = (file: string) =>
  readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')

describe('handlers that reach the database directly', () => {
  it('are exactly the ones on the list, so the list can only shrink', () => {
    const offenders = walk(HANDLERS, (name) => name === 'route.ts')
      .filter((file) => /db\.(all|run|get)\(|sql`|db\.select\(/.test(code(file)))
      .map((file) => file.slice(HANDLERS.length + 1))
      .sort()
    expect(offenders).toEqual([...RAW_SQL_HANDLERS].sort())
  })

  it('do not include the review session, whose revlog reads belong to the repo', () => {
    const source = code(join(HANDLERS, 'review/route.ts'))
    expect(source).not.toContain('FROM revlog')
    expect(source).not.toContain('revlog_undos')
  })
})

describe('the review cap ledger', () => {
  type Db = typeof import('@learning-hub/db')
  type Repo = typeof import('@learning-hub/db/repos/review-recent')
  let db: Db
  let repo: Repo
  let deckA: number
  let deckB: number

  const REVIEW_STATE = 2
  const LEARNING_STATE = 1
  const now = Date.now()

  const addCard = (deckId: number) =>
    db
      .getDb()
      .insert(db.cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        content: { basic: { front: 'q', back: 'a' } } as never,
      })
      .returning()
      .all()[0]!.id

  const addReview = (cardId: number, id: number, state: number, atMs: number, rating = 3) => {
    db.getDb()
      .insert(db.revlog)
      .values({
        id,
        cardId,
        rating,
        state,
        elapsedDays: 1,
        scheduledDays: 2,
        timeMs: 4_000,
        reviewedAt: new Date(atMs).toISOString(),
      })
      .run()
  }

  beforeAll(async () => {
    db = await import('@learning-hub/db')
    repo = await import('@learning-hub/db/repos/review-recent')
    deckA = db.getDb().insert(db.decks).values({ name: 'Cap A' }).returning().all()[0]!.id
    deckB = db.getDb().insert(db.decks).values({ name: 'Cap B' }).returning().all()[0]!.id

    const a1 = addCard(deckA)
    const a2 = addCard(deckA)
    const a3 = addCard(deckA)
    const b1 = addCard(deckB)

    // Two reviews of cards already in review state count against deck A's cap.
    addReview(a1, now - 3_600_000, REVIEW_STATE, now - 3_600_000)
    addReview(a2, now - 3_000_000, REVIEW_STATE, now - 3_000_000, 4)
    // A learning-state review does not: the cap counts reviews, not first sightings.
    addReview(a3, now - 2_000_000, LEARNING_STATE, now - 2_000_000)
    // A review the learner undid does not count at all.
    addReview(b1, now - 1_000_000, REVIEW_STATE, now - 1_000_000)
    db.getDb().insert(db.revlogUndos).values({ revlogId: now - 1_000_000, cardId: b1 }).run()
    // A review from before the window does not count either.
    const old = addCard(deckB)
    addReview(old, now - 30 * 86_400_000, REVIEW_STATE, now - 30 * 86_400_000)
  })

  it('counts review-state reviews per deck, and skips learning and undone ones', () => {
    const served = repo.servedTodayByDeck({
      sinceIso: new Date(now - 86_400_000).toISOString(),
      db: db.getDb(),
    })
    expect(served.get(deckA)).toBe(2)
    expect(served.get(deckB)).toBeUndefined()
  })

  it('feeds the accuracy window newest-first, with undone reviews excluded', () => {
    const ratings = repo.recentRatingsForDecks({
      deckIds: [deckA, deckB],
      limit: 50,
      db: db.getDb(),
    })
    // Newest first: the learning-state review counts as evidence (the dose reads every graded
    // review), and the undone one is absent entirely.
    expect(ratings).toEqual([3, 4, 3, 3])
  })

  it('returns nothing for a session with no decks, without touching the database', () => {
    expect(repo.recentRatingsForDecks({ deckIds: [], limit: 50 })).toEqual([])
    expect(repo.servedTodayByDeck({ sinceIso: new Date(now).toISOString() }).size).toBe(0)
  })
})
