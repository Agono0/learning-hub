import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { MIGRATIONS } from '../src/migrations'

/**
 * Every NNN-name.ts file under src/migrations must be registered in MIGRATIONS,
 * otherwise the migration never runs (the 199-201 exam migrations shipped
 * unregistered). Ordering is enforced separately by assertMigrationOrder.
 */
/**
 * Drop the comments from a migration source before reading its DDL out of it.
 *
 * A migration's header comment explains what it does, and it says things like
 * `CREATE TABLE IF NOT EXISTS` in prose. Read as source, the phrase is not DDL, and the
 * optional IF-clause in the table pattern cannot match it (the phrase is followed by a
 * backtick), so the regex backtracks, skips that clause and captures "IF" as a table name.
 * Two comments like that and the gate reports a collision between a table called "IF".
 * Stripping comments first means a claim is only ever read from real statements.
 */
function withoutComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ')
    .replace(/--[^\n]*/g, ' ')
}

describe('migration registration', () => {
  it('registers every migration file', () => {
    const dir = fileURLToPath(new URL('../src/migrations', import.meta.url))
    const ids = readdirSync(dir)
      .filter((f) => /^\d{3}-.+\.ts$/.test(f))
      .map((f) => Number(f.slice(0, 3)))
    const registered = new Set(MIGRATIONS.map((m) => m.id))
    expect(ids.filter((id) => !registered.has(id))).toEqual([])
  })

  it('registers no migration whose file is gone', () => {
    const dir = fileURLToPath(new URL('../src/migrations', import.meta.url))
    const modules = new Set(
      readdirSync(dir)
        .filter((f) => /^\d{3}-.+\.ts$/.test(f))
        .map((f) => f.replace(/^\d{3}-/, '').replace(/\.ts$/, '')),
    )
    const orphans = MIGRATIONS.filter((m) => !modules.has(m.name)).map(
      (m) => `${m.id}-${m.name} is registered but has no file`,
    )
    expect(orphans).toEqual([])
  })

  it('keeps each registered id equal to its file number', () => {
    const dir = fileURLToPath(new URL('../src/migrations', import.meta.url))
    const numberByName = new Map(
      readdirSync(dir)
        .filter((f) => /^\d{3}-.+\.ts$/.test(f))
        .map((f) => [f.replace(/^\d{3}-/, '').replace(/\.ts$/, ''), Number(f.slice(0, 3))]),
    )
    const drifted = MIGRATIONS.filter((m) => numberByName.get(m.name) !== m.id).map(
      (m) =>
        `${m.name} declares id ${m.id} but its file says ${numberByName.get(m.name) ?? 'no file'}`,
    )
    expect(drifted).toEqual([])
  })
})

/**
 * Two migration modules can collide in ways neither the registration check nor
 * `assertMigrationOrder` can see: the same `name`, the same `id`, the same module
 * name under two numbers (`423-peer-sync.ts` and `490-peer-sync.ts`), or two modules
 * that claim the same table or column. Every one of those passes today and fails at
 * runtime, when the second module applies against a table that already exists.
 *
 * The table and column check is a TEXT SCAN of each `up()`, and that is its limit:
 * it proves only what its patterns match. A table created through a template string
 * assembled at runtime, through a helper, or inside a loop is invisible to it. A
 * guard with a stated blind spot is worth having; a guard whose blind spot is unstated
 * is a false assurance, and it will be trusted exactly where it cannot see.
 */
describe('migration collisions', () => {
  const dir = fileURLToPath(new URL('../src/migrations', import.meta.url))
  const files = readdirSync(dir).filter((f) => /^\d{3}-.+\.ts$/.test(f))
  /** The module name a filename carries, without its number: `423-peer-sync.ts` -> `peer-sync`. */
  const moduleOf = (file: string) => file.replace(/^\d{3}-/, '').replace(/\.ts$/, '')

  it('gives every registered module a distinct name', () => {
    const byName = new Map<string, number[]>()
    for (const migration of MIGRATIONS) {
      byName.set(migration.name, [...(byName.get(migration.name) ?? []), migration.id])
    }
    const collisions = [...byName.entries()]
      .filter(([, ids]) => ids.length > 1)
      .map(([name, ids]) => `${name} is declared by ids ${ids.join(', ')}`)
    expect(collisions).toEqual([])
  })

  it('gives every registered module a distinct id', () => {
    const byId = new Map<number, string[]>()
    for (const migration of MIGRATIONS) {
      byId.set(migration.id, [...(byId.get(migration.id) ?? []), migration.name])
    }
    const collisions = [...byId.entries()]
      .filter(([, names]) => names.length > 1)
      .map(([id, names]) => `id ${id} is declared by ${names.join(', ')}`)
    expect(collisions).toEqual([])
  })

  it('never ships the same module under two numbers', () => {
    const byModule = new Map<string, string[]>()
    for (const file of files) {
      byModule.set(moduleOf(file), [...(byModule.get(moduleOf(file)) ?? []), file])
    }
    const collisions = [...byModule.entries()]
      .filter(([, names]) => names.length > 1)
      .map(([module, names]) => `${module} ships as ${names.join(' and ')}`)
    expect(collisions).toEqual([])
  })

  it('never lets two modules claim the same table or column', () => {
    const claims = new Map<string, string[]>()
    const claim = (target: string, file: string) =>
      claims.set(target, [...(claims.get(target) ?? []), file])
    for (const file of files) {
      const source = withoutComments(
        readFileSync(new URL(`../src/migrations/${file}`, import.meta.url), 'utf8'),
      )
      // Backtick-quoted identifiers are legal SQLite and `schemaTableSql` emits them, so a migration
      // generated from schema.ts quotes its tables that way. Without the backtick alternative this
      // pattern did not match them at all - and on a backtick file it matched "IF" as the table name,
      // so the gate reported one file colliding with itself instead of a missing claim.
      for (const match of source.matchAll(
        /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+\\?["`]?([A-Za-z0-9_]+)\\?["`]?/gi,
      )) {
        claim(`table ${match[1]}`, file)
      }
      for (const match of source.matchAll(
        /ALTER\s+TABLE\s+\\?["`]?([A-Za-z0-9_]+)\\?["`]?\s+ADD\s+COLUMN\s+\\?["`]?([A-Za-z0-9_]+)\\?["`]?/gi,
      )) {
        claim(`column ${match[1]}.${match[2]}`, file)
      }
    }
    const collisions = [...claims.entries()]
      .filter(([, owners]) => owners.length > 1)
      .map(([target, owners]) => `${target} is claimed by ${owners.join(' and ')}`)
    expect(collisions).toEqual([])
  })

  it('does not read a CREATE TABLE phrase out of a comment as a claim', () => {
    // The shape that produced a phantom "IF" table: prose in a header comment quoting the
    // phrase, which the old pattern backtracked into a table name.
    const source = [
      '/**',
      ' * 999, an example. The earlier lane used `CREATE TABLE IF NOT EXISTS` and a no-op ALTER.',
      ' */',
      'export const m: Migration = { id: 999, name: "example", up(ctx) {',
      '  ctx.raw.exec(`CREATE TABLE IF NOT EXISTS "real_table" (id INTEGER PRIMARY KEY)`)',
      '} }',
    ].join('\n')
    const claims: string[] = []
    for (const match of withoutComments(source).matchAll(
      /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+"?([A-Za-z0-9_]+)"?/gi,
    )) {
      claims.push(match[1]!)
    }
    expect(claims).toEqual(['real_table'])
  })
})
