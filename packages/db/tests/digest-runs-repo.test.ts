/** Migration 526 and the digest runs repo (spec 09 COL-039). */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeEach, describe, expect, it } from 'vitest'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import {
  digestPeriodStart,
  initDb,
  latestDigestRun,
  recordDigestRun,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeEach(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'digest-')), 'db.sqlite') })
  setDb(db)
})

describe('526 digest runs', () => {
  it('is registered once and in numeric order', () => {
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
    expect(MIGRATIONS.filter((m) => m.id === 526)).toHaveLength(1)
  })

  it('never records an empty digest', () => {
    expect(
      recordDigestRun(
        { id: 'd0', userId: 'me', periodStart: 0, periodEnd: 1_000, eventCount: 0 },
        { db },
      ),
    ).toBeNull()
    expect(latestDigestRun('me', { db })).toBeNull()
  })

  it('records a run and starts the next period where it ended', () => {
    const run = recordDigestRun(
      { id: 'd1', userId: 'me', periodStart: 0, periodEnd: 1_000, eventCount: 3 },
      { db, now: 1_500 },
    )
    expect(run).toMatchObject({ eventCount: 3, sentAt: 1_500 })
    expect(latestDigestRun('me', { db })?.id).toBe('d1')
    expect(digestPeriodStart('me', 0, { db })).toBe(1_000)
    // A floor later than the last run wins, so a long gap never re-sends old events.
    expect(digestPeriodStart('me', 2_000, { db })).toBe(2_000)
    expect(digestPeriodStart('someone-else', 500, { db })).toBe(500)
  })

  it('keeps each person’s runs separate and returns the newest', () => {
    recordDigestRun(
      { id: 'a', userId: 'me', periodStart: 0, periodEnd: 1_000, eventCount: 1 },
      { db },
    )
    recordDigestRun(
      { id: 'b', userId: 'me', periodStart: 1_000, periodEnd: 2_000, eventCount: 2 },
      { db },
    )
    recordDigestRun(
      { id: 'c', userId: 'nour', periodStart: 0, periodEnd: 900, eventCount: 5 },
      { db },
    )
    expect(latestDigestRun('me', { db })?.id).toBe('b')
    expect(latestDigestRun('nour', { db })?.id).toBe('c')
  })
})
