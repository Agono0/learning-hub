import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  createQuote,
  deleteQuote,
  getDailyQuote,
  initDb,
  listQuotes,
  setDb,
  updateQuote,
  type LearningHubDB,
  type RawSqliteHandle,
} from '../src/index'
import { MIGRATIONS, assertMigrationOrder } from '../src/migrations'
import { quoteOfDayMigration } from '../src/migrations/363-quote-of-day'
import { createMigrationContext } from '../src/migrations/runner'

let testDb: LearningHubDB

beforeAll(async () => {
  testDb = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-qotd-')), 'q.db') })
  setDb(testDb)
  for (const q of listQuotes().quotes) deleteQuote(q.id)
  for (let i = 0; i < 12; i++)
    createQuote({ text: `Seed quote number ${i}`, author: `Author ${i}` })
})

describe('stored quote of the day (QTS-505)', () => {
  it('does not change when quotes are added during the day', () => {
    const before = getDailyQuote({ date: '2026-03-01' })
    for (let i = 0; i < 25; i++) createQuote({ text: `Late addition ${i}`, author: `Late ${i}` })
    const after = getDailyQuote({ date: '2026-03-01' })
    expect(after.quote?.id).toBe(before.quote?.id)
  })

  it('picks again on a new day, and the first day stays put', () => {
    const day1 = getDailyQuote({ date: '2026-03-01' })
    const picks = new Set<number>()
    for (let d = 2; d <= 20; d++) {
      const day = `2026-03-${String(d).padStart(2, '0')}`
      picks.add(getDailyQuote({ date: day }).quote!.id)
    }
    expect(picks.size).toBeGreaterThan(1)
    expect(getDailyQuote({ date: '2026-03-01' }).quote?.id).toBe(day1.quote?.id)
  })

  it('replaces a stored pick whose quote was deleted or hidden', () => {
    const first = getDailyQuote({ date: '2026-04-01' }).quote!
    updateQuote(first.id, { hidden: true })
    const hidden = getDailyQuote({ date: '2026-04-01' }).quote!
    expect(hidden.id).not.toBe(first.id)
    expect(getDailyQuote({ date: '2026-04-01' }).quote?.id).toBe(hidden.id)
    deleteQuote(hidden.id)
    const replaced = getDailyQuote({ date: '2026-04-01' }).quote!
    expect(replaced.id).not.toBe(hidden.id)
  })

  it('does not store or reuse a filtered pick', () => {
    createQuote({ text: 'Tagged for focus today', author: 'Tag Author', tags: ['focus'] })
    const plain = getDailyQuote({ date: '2026-05-01' })
    const filtered = getDailyQuote({ date: '2026-05-01', tag: 'focus' })
    expect(filtered.filtered).toBe(true)
    expect(filtered.quote?.tags).toContain('focus')
    expect(getDailyQuote({ date: '2026-05-01' }).quote?.id).toBe(plain.quote?.id)
  })

  it('answers null for an empty library without storing anything', async () => {
    const empty = await initDb({
      path: join(mkdtempSync(join(tmpdir(), 'lh-qotd-empty-')), 'e.db'),
    })
    for (const q of listQuotes({ db: empty }).quotes) deleteQuote(q.id, { db: empty })
    expect(getDailyQuote({ date: '2026-06-01', db: empty }).quote).toBeNull()
  })
})

describe('migration 363', () => {
  it('creates the table once and registers in order', () => {
    const raw = new Database(':memory:')
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    quoteOfDayMigration.up(ctx)
    quoteOfDayMigration.up(ctx)
    expect(ctx.hasTable('quote_of_day')).toBe(true)
    expect(quoteOfDayMigration.id).toBe(363)
    expect(MIGRATIONS).toContain(quoteOfDayMigration)
    expect(() => assertMigrationOrder(MIGRATIONS)).not.toThrow()
  })
})
