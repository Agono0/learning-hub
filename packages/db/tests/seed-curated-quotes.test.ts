import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type RawSqliteHandle } from '../src/index'
import { QUOTE_TAGS } from '@learning-hub/core'
import {
  ARABIC_CURATED_QUOTES,
  CURATED_QUOTES,
  deleteQuote,
  listQuotes,
  seedCuratedData,
  updateQuote,
} from '../src/index'

const ALL_CURATED = CURATED_QUOTES.length + ARABIC_CURATED_QUOTES.length

function device() {
  const sqlite = new Database(':memory:')
  const raw = sqlite as unknown as RawSqliteHandle
  ensureSchemaTables(raw)
  runMigrations(raw, MIGRATIONS)
  ensureSchemaIndexes(raw)
  const db = drizzle(sqlite, { schema })
  return { sqlite, raw, db }
}

describe('seedCuratedData and deleted curated quotes', () => {
  it('does not bring back a curated quote the user deleted', () => {
    const d = device()
    setDb(d.db)
    const first = seedCuratedData()
    expect(first.quotesAdded).toBe(ALL_CURATED)

    const [text] = CURATED_QUOTES[0]!
    const row = listQuotes().quotes.find((q) => q.text === text)!
    const copies = listQuotes().quotes.filter((q) => q.text === text).length
    expect(deleteQuote(row.id)).toBe(true)

    const second = seedCuratedData()
    expect(second.quotesAdded).toBe(0)
    expect(listQuotes().quotes.filter((q) => q.text === text).length).toBe(copies - 1)
    expect(listQuotes().total).toBe(ALL_CURATED - 1)
  })

  it('still adds curated quotes that were never deleted', () => {
    const d = device()
    setDb(d.db)
    seedCuratedData()
    const [text] = CURATED_QUOTES[0]!
    const row = listQuotes().quotes.find((q) => q.text === text)!
    deleteQuote(row.id)
    seedCuratedData()
    expect(listQuotes().quotes.some((q) => q.text === CURATED_QUOTES[1]![0])).toBe(true)
  })

  it('ignores the global tombstones when another database is injected', () => {
    const d = device()
    setDb(d.db)
    seedCuratedData()
    const [text] = CURATED_QUOTES[0]!
    deleteQuote(listQuotes().quotes.find((q) => q.text === text)!.id)

    const other = device()
    const report = seedCuratedData(other.db)
    expect(report.quotesAdded).toBe(ALL_CURATED)
  })
})

describe('curated quote content (QTS-102, QTS-603)', () => {
  it('has text, author and context on every tuple and only the six library tags', () => {
    for (const [text, author, context, tags] of [...CURATED_QUOTES, ...ARABIC_CURATED_QUOTES]) {
      expect(text.trim().length).toBeGreaterThan(0)
      expect(author.trim().length).toBeGreaterThan(0)
      expect(context.trim().length).toBeGreaterThan(0)
      expect(tags.length).toBeGreaterThan(0)
      for (const t of tags) expect(QUOTE_TAGS as readonly string[]).toContain(t)
    }
  })

  it('stores the Arabic set as language ar and the English set as en', () => {
    const d = device()
    setDb(d.db)
    seedCuratedData()
    const all = listQuotes().quotes
    expect(all.filter((q) => q.language === 'ar')).toHaveLength(ARABIC_CURATED_QUOTES.length)
    expect(all.filter((q) => q.language === 'en')).toHaveLength(CURATED_QUOTES.length)
  })

  it('keeps a hidden curated quote hidden and does not add it again on the next seed', () => {
    const d = device()
    setDb(d.db)
    seedCuratedData()
    const [text] = CURATED_QUOTES[0]!
    const row = listQuotes().quotes.find((q) => q.text === text)!
    updateQuote(row.id, { hidden: true })
    expect(seedCuratedData().quotesAdded).toBe(0)
    const again = listQuotes().quotes.filter((q) => q.text === text)
    expect(again).toHaveLength(1)
    expect(again[0]!.hidden).toBe(true)
  })
})
