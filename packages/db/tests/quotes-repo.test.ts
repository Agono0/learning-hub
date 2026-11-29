import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type RawSqliteHandle } from '../src/index'
import {
  createGoal,
  createQuote,
  deleteQuote,
  getDailyQuote,
  linkGoalQuote,
  listGoalQuotes,
} from '../src/index'

function device() {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema })
  return { sqlite, raw, db }
}
const count = (d: ReturnType<typeof device>, t: string) =>
  (d.sqlite.prepare(`SELECT count(*) c FROM "${t}"`).get() as { c: number }).c
const featured = (d: ReturnType<typeof device>, id: number) =>
  (d.sqlite.prepare('SELECT quote_id q FROM goals WHERE id = ?').get(id) as { q: number | null }).q

describe('deleteQuote cleanup', () => {
  it('removes the goal pins and clears the featured id of the deleted quote only', () => {
    const d = device()
    setDb(d.db)
    const q1 = createQuote({ text: 'First quote', author: 'Author One' })
    const q2 = createQuote({ text: 'Second quote', author: 'Author Two' })
    const g1 = createGoal({ wish: 'Goal one', quoteId: q1.id })
    const g2 = createGoal({ wish: 'Goal two', quoteId: q2.id })
    linkGoalQuote(g1.id, q1.id)
    linkGoalQuote(g2.id, q1.id)
    linkGoalQuote(g2.id, q2.id)

    expect(deleteQuote(q1.id)).toBe(true)

    expect(listGoalQuotes(g1.id)).toEqual([])
    expect(listGoalQuotes(g2.id)).toEqual([q2.id])
    expect(featured(d, g1.id)).toBeNull()
    expect(featured(d, g2.id)).toBe(q2.id)
    expect(count(d, 'goals')).toBe(2)
  })

  it('records one tombstone for a deleted quote', () => {
    const d = device()
    setDb(d.db)
    const q = createQuote({ text: 'Tombstone me', author: 'Someone' })
    const before = count(d, 'sync_tombstones')
    expect(deleteQuote(q.id)).toBe(true)
    expect(count(d, 'sync_tombstones')).toBe(before + 1)
  })

  it('returns false and writes no tombstone for an unknown id', () => {
    const d = device()
    setDb(d.db)
    const before = count(d, 'sync_tombstones')
    expect(deleteQuote(9999)).toBe(false)
    expect(count(d, 'sync_tombstones')).toBe(before)
  })
})

describe('getDailyQuote filtered flag', () => {
  function seedThree() {
    const d = device()
    setDb(d.db)
    createQuote({ text: 'Focus on one thing', author: 'Author A', tags: ['focus'] })
    createQuote({ text: 'Keep going always', author: 'Author B', tags: ['persistence'] })
    createQuote({ text: 'Learn something daily', author: 'Author C', tags: ['learning'] })
    return d
  }

  it('is true when the tag matches and the pick carries the tag', () => {
    seedThree()
    const r = getDailyQuote({ date: '2026-11-09', tag: 'focus' })
    expect(r.filtered).toBe(true)
    expect(r.quote?.tags).toContain('focus')
  })

  it('is false and falls back to the whole library when the tag matches nothing', () => {
    seedThree()
    const r = getDailyQuote({ date: '2026-11-09', tag: 'nonexistent' })
    expect(r.filtered).toBe(false)
    expect(r.quote).not.toBeNull()
  })

  it('is false with no filter', () => {
    seedThree()
    const r = getDailyQuote({ date: '2026-11-09' })
    expect(r.filtered).toBe(false)
    expect(r.quote).not.toBeNull()
    expect(r.date).toBe('2026-11-09')
  })

  it('returns a null quote and filtered false for an empty library', () => {
    const d = device()
    setDb(d.db)
    expect(count(d, 'quotes')).toBe(0)
    expect(getDailyQuote({ date: '2026-11-09', tag: 'focus' })).toEqual({
      quote: null,
      date: '2026-11-09',
      filtered: false,
    })
  })

  it('gives the same quote twice for the same date', () => {
    seedThree()
    const a = getDailyQuote({ date: '2026-11-09' })
    const b = getDailyQuote({ date: '2026-11-09' })
    expect(a.quote?.id).toBe(b.quote?.id)
  })
})
