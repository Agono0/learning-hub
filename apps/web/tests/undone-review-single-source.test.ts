/**
 * "A review that happened" has one definition, and it lives in the repos.
 *
 * `revlog_undos` is append-only, so an undone review never happened. Study days, the streak,
 * first-run, the skills radar, the weakness history, analytics and the review cap's own ledger all
 * depend on that rule, and each of them used to write the SQL itself. The definition could change
 * in `packages/db/src/repos/cards.ts` and leave the handlers behind, silently reporting work the
 * learner had undone, with nothing to notice it.
 *
 * Two halves. The first is the ratchet: no handler route writes the predicate, and the only file
 * under `packages/db/src/repos` whose CODE names `revlog_undos` is the one that defines it
 * (comments may name it; the scan strips them). The second runs both call shapes the handlers use,
 * a drizzle `where` and a fragment inside a hand-written `db.all(sql`...`)`, against a real
 * migrated database, so the single-source change is proved and not just grepped.
 */
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { sql } from 'drizzle-orm'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-undone-review-')), 'u.db')

const ROOT = resolve(__dirname, '../../..')
const HANDLERS = join(ROOT, 'apps/web/src/server/handlers')
const REPOS = join(ROOT, 'packages/db/src/repos')

function walk(dir: string, match: (name: string) => boolean): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walk(full, match))
    else if (match(entry.name)) out.push(full)
  }
  return out
}

/** Source with comments removed: where the predicate is written is a code fact. */
function code(file: string): string {
  return readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '')
}

const relative = (file: string) => file.slice(ROOT.length + 1)

describe('the undone-review predicate has one source', () => {
  it('is written in no handler route', () => {
    const offenders = walk(HANDLERS, (name) => name === 'route.ts')
      .filter((file) => code(file).includes('revlog_undos'))
      .map(relative)
    expect(offenders).toEqual([])
  })

  it('is written in exactly one repo, the one that exports it', () => {
    const owners = walk(REPOS, (name) => name.endsWith('.ts') && !name.includes('.test.'))
      .filter((file) => code(file).includes('revlog_undos'))
      .map((file) => file.slice(REPOS.length + 1))
    expect(owners).toEqual(['cards.ts'])
  })
})

describe('the one predicate behaves the same in both call shapes', () => {
  type Db = typeof import('@learning-hub/db')
  let db: Db
  let repo: typeof import('@learning-hub/db/repos/cards')

  beforeAll(async () => {
    db = await import('@learning-hub/db')
    repo = await import('@learning-hub/db/repos/cards')
    const deckId = db
      .getDb()
      .insert(db.decks)
      .values({ name: 'Undone' })
      .returning()
      .all()[0]!.id
    const cardId = db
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
    for (const id of [1_700_000_000_000, 1_700_000_001_000]) {
      db.getDb()
        .insert(db.revlog)
        .values({
          id,
          cardId,
          rating: 3,
          state: 2,
          elapsedDays: 1,
          scheduledDays: 2,
          timeMs: 4_000,
          reviewedAt: new Date(id).toISOString(),
        })
        .run()
    }
    // The second review was undone: an append-only tombstone, never a delete.
    db.getDb().insert(db.revlogUndos).values({ revlogId: 1_700_000_001_000, cardId }).run()
  })

  it('filters a drizzle where clause', () => {
    const rows = db
      .getDb()
      .select({ id: db.revlog.id })
      .from(db.revlog)
      .where(repo.notUndoneReview(db.revlog.id))
      .all()
    expect(rows.map((r) => r.id)).toEqual([1_700_000_000_000])
  })

  it('composes inside a hand-written query, which is how the handlers use it', () => {
    const [row] = db.getDb().all<{ n: number }>(
      sql`SELECT count(*) AS n FROM revlog r WHERE ${repo.notUndoneReview(sql`r.id`)}`,
    ) as { n: number }[]
    expect(Number(row!.n)).toBe(1)
  })
})
