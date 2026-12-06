/**
 * A registered migration that creates nothing is the failure this catches (539 billing tables, which
 * existed on its branch with no registry entry, and then would have been an entry nobody could tell
 * was inert). Registration proves the runner walks a migration; it does not prove the migration
 * creates the tables its own DDL claims. This runs the real registry over a real schema and then asks
 * sqlite_master for every table any numbered migration says it creates.
 *
 * How the DDL reader gets this wrong, because it is not obvious and the output looks plausible: a
 * migration writes its statements inside a template literal, so a backtick-quoted table name reaches
 * the file escaped. A pattern that does not allow that escape makes the optional IF-clause backtrack,
 * the capture lands on the word IF, and the report is a table called "IF" plus six tables declared
 * missing that are in fact the six the migration creates. The first run of this test said exactly
 * that, about the migration it was written to guard.
 *
 * Where the tables come from is a property of the branch, not of the function. `ensureSchemaTables`
 * derives its DDL from `schema.ts`, so on the lane that owns a table it creates that table before any
 * migration runs, and on a branch carrying the migration but not the table definitions it creates
 * none of them: measured on feat/unit-t2, 506 statements and no billing table, while feat/unit-c5
 * emits 512 with all six. This test asks for the tables after the runner has run, so it holds on both
 * - and it is the migration that has to carry them wherever `schema.ts` does not.
 *
 * One integer tells you which path won on a database you are looking at: the highest id in
 * `schema_migrations`. 534 means the schema path created the tables and 539 never ran; 541 means the
 * migration ran. A fresh database that has the tables and a ledger below 539 was never migrated.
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
  // A table a migration builds and then renames into place does not survive the run: 742 rebuilds
  // `course_exam_attempts` through `course_exam_attempts_rebuilt` and renames it back.
  const renamedAway = new Set<string>()
  const rename = /ALTER\s+TABLE\s+\\?[`"]?([A-Za-z_][A-Za-z0-9_]*)[`"]?\s+RENAME\s+TO/gi
  let r: RegExpExecArray | null
  while ((r = rename.exec(code)) !== null) renamedAway.add(r[1]!)
  return found.filter((t) => !renamedAway.has(t))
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
      (
        raw.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as {
          name: string
        }[]
      ).map((r) => r.name),
    )
    const missing = claims.filter((c) => !present.has(c.table))
    expect(missing).toEqual([])
  })
})
