import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import * as schema from '../src/schema'
import { ensureSchemaIndexes, ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import { setDb, type RawSqliteHandle } from '../src/index'
import { CURATED_QUOTES, deleteQuote, listQuotes, seedCuratedData } from '../src/index'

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
    expect(first.quotesAdded).toBe(CURATED_QUOTES.length)

    const [text] = CURATED_QUOTES[0]!
    const row = listQuotes().quotes.find((q) => q.text === text)!
    const copies = listQuotes().quotes.filter((q) => q.text === text).length
    expect(deleteQuote(row.id)).toBe(true)

    const second = seedCuratedData()
    expect(second.quotesAdded).toBe(0)
    expect(listQuotes().quotes.filter((q) => q.text === text).length).toBe(copies - 1)
    expect(listQuotes().total).toBe(CURATED_QUOTES.length - 1)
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
    expect(report.quotesAdded).toBe(CURATED_QUOTES.length)
  })
})
