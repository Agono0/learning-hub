/**
 * A registered migration that creates nothing is the failure this catches (539 billing tables, which
 * existed on its branch with no registry entry, and then would have been an entry nobody could tell
 * was inert). Registration proves the runner walks a migration; it does not prove the migration
 * creates the tables its own DDL claims. This runs the real registry over a real schema and then asks
 * sqlite_master for every table any numbered migration says it creates.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import Database from 'better-sqlite3'
import { ensureSchemaTables } from '../src/schema-ddl'
import { MIGRATIONS, runMigrations } from '../src/migrations'
import type { RawSqliteHandle } from '../src/index'

/** DDL claims, read from source with comments stripped so prose cannot be mistaken for a statement. */
function claimedTables(source: string): string[] {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
    .replace(/--[^\n]*/g, ' ')
  const found: string[] = []
  // A migration writes its DDL inside a template literal, so a backtick-quoted name reaches this
  // function escaped (`\\``). Without allowing that escape the optional IF-clause backtracks and the
  // capture lands on the word IF instead of the table, which is how a parser reports a table called
  // "IF" and then cannot find it.
  const re = /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+\\?[`"]?([A-Za-z_][A-Za-z0-9_]*)[`"]?/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(code)) !== null) {
    if (/^(IF|NOT|EXISTS|TABLE)$/i.test(m[1]!)) continue
    found.push(m[1]!)
  }
  return found
}

describe('a migration creates the tables it claims', () => {
  it('every table a numbered migration declares exists after the registry runs', () => {
    const dir = fileURLToPath(new URL('../src/migrations', import.meta.url))
    const claims: { table: string; file: string }[] = []
    for (const file of readdirSync(dir).filter((f) => /^\d{3}-.+\.ts$/.test(f))) {
      const source = readFileSync(`${dir}/${file}`, 'utf8')
      for (const table of claimedTables(source)) claims.push({ table, file })
    }
    // A parser that silently matched nothing would make the assertion below pass for the wrong reason.
    expect(claims.length).toBeGreaterThan(100)

    const raw = new Database(':memory:') as unknown as RawSqliteHandle
    ensureSchemaTables(raw)
    runMigrations(raw, MIGRATIONS)
    const present = new Set(
      (raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
        name: string
      }[]).map((r) => r.name),
    )
    const missing = claims.filter((c) => !present.has(c.table))
    expect(missing).toEqual([])
  })
})
