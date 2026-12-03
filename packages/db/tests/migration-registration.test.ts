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

/**
 * Unwrap identifier quoting before a name is captured, so the patterns never have to spell out the
 * dialect. SQLite accepts `x`, "x" and [x]; `schemaTableSql` emits backticks, which is why the
 * patterns below see plain names whatever the file happens to use.
 */
function withoutIdentifierQuotes(source: string): string {
  return (
    source
      // A generated migration carries its DDL in a template literal, so its backticks arrive
      // escaped: \`billing_profiles\`. Unescape first, or the quoting below pairs the wrong ticks
      // and the name is left behind a backslash.
      .replace(/\\([`"\[\]])/g, '$1')
      .replace(/`([^`\n]*)`/g, '$1')
      .replace(/"([^"\n]*)"/g, '$1')
      .replace(/\[([^\]\n]*)\]/g, '$1')
  )
}

/**
 * Words that can stand where a table or column name would, without being one. A pattern that allows
 * the optional IF-clause to be skipped will happily capture `IF` out of `CREATE TABLE IF NOT EXISTS`
 * when the name that follows is written in a way it cannot read; naming the syntax words means the
 * worst case is a missed claim rather than a table called IF.
 */
const SYNTAX_WORDS = new Set([
  'IF',
  'NOT',
  'EXISTS',
  'TEMP',
  'TEMPORARY',
  'UNIQUE',
  'VIRTUAL',
  'TABLE',
  'INDEX',
  'VIEW',
  'TRIGGER',
])

/**
 * Every table and column a migration source claims, read as text.
 *
 * The collision check and the tests that pin its behaviour both call this, so a change to how a
 * claim is read cannot leave the tests green against a copy of the old pattern.
 */
function claimsOf(source: string): string[] {
  const text = withoutIdentifierQuotes(withoutComments(source))
  const claims: string[] = []
  for (const match of text.matchAll(
    /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+([A-Za-z0-9_]+)/gi,
  )) {
    const name = match[1]!
    if (!SYNTAX_WORDS.has(name.toUpperCase())) claims.push(`table ${name}`)
  }
  for (const match of text.matchAll(
    /ALTER\s+TABLE\s+([A-Za-z0-9_]+)\s+ADD\s+COLUMN\s+([A-Za-z0-9_]+)/gi,
  )) {
    const [, table, column] = match
    if (!SYNTAX_WORDS.has(table!.toUpperCase()) && !SYNTAX_WORDS.has(column!.toUpperCase())) {
      claims.push(`column ${table}.${column}`)
    }
  }
  return claims
}

/** The collisions a set of migration sources produce, one line per target more than one file claims. */
function claimCollisions(sources: { file: string; source: string }[]): string[] {
  const claims = new Map<string, Set<string>>()
  for (const { file, source } of sources) {
    for (const target of claimsOf(source)) {
      const owners = claims.get(target) ?? new Set<string>()
      // One module naming the same table twice is not a collision with itself.
      owners.add(file)
      claims.set(target, owners)
    }
  }
  return [...claims.entries()]
    .filter(([, owners]) => owners.size > 1)
    .map(([target, owners]) => `${target} is claimed by ${[...owners].join(' and ')}`)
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
    const sources = files.map((file) => ({
      file,
      source: readFileSync(new URL(`../src/migrations/${file}`, import.meta.url), 'utf8'),
    }))
    expect(claimCollisions(sources)).toEqual([])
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
    expect(claimsOf(source)).toEqual(['table real_table'])
  })

  it('reads a backtick-quoted table as its name, not as a table called IF', () => {
    // The shape that broke the gate on the billing migration: schemaTableSql quotes with backticks,
    // the old pattern could not read one, and the optional IF-clause was skipped so "IF" was
    // captured as the table name six times in one file.
    const source = [
      'export const m: Migration = { id: 998, name: "example", up(ctx) {',
      '  ctx.raw.exec(`CREATE TABLE IF NOT EXISTS `billing_profiles` (id text)`)',
      '  ctx.raw.exec(`ALTER TABLE `billing_profiles` ADD COLUMN `plan` text`)',
      '  ctx.raw.exec(`CREATE TABLE IF NOT EXISTS [billing_quotes] (id text)`)',
      '} }',
    ].join('\n')
    // Tables are read in one pass and columns in the next, so the order is tables first.
    expect(claimsOf(source)).toEqual([
      'table billing_profiles',
      'table billing_quotes',
      'column billing_profiles.plan',
    ])
  })

  it('reads a CREATE TABLE IF NOT EXISTS as its real name, never as IF', () => {
    // The syntax-word refusal, on its own: the clause is present and the name follows it.
    const claims = claimsOf(
      'ctx.raw.exec(`CREATE TABLE IF NOT EXISTS `billing_quotes` (id text)`)',
    )
    expect(claims).toEqual(['table billing_quotes'])
    expect(claims).not.toContain('table IF')
  })

  it('still reports a real collision, so a fix that reports nothing fails here', () => {
    // A gate that stops finding false collisions by finding none at all is silenced, not fixed.
    // A probe claiming a table 539 already owns has to come back named, with both owners.
    const owned = readFileSync(
      new URL('../src/migrations/539-billing-tables.ts', import.meta.url),
      'utf8',
    )
    const probe = [
      'export const m: Migration = { id: 999, name: "gate-probe", up(ctx) {',
      '  ctx.raw.exec(`CREATE TABLE IF NOT EXISTS `billing_exemptions` (id text)`)',
      '} }',
    ].join('\n')
    expect(
      claimCollisions([
        { file: '539-billing-tables.ts', source: owned },
        { file: '999-gate-probe.ts', source: probe },
      ]),
    ).toEqual([
      'table billing_exemptions is claimed by 539-billing-tables.ts and 999-gate-probe.ts',
    ])
  })
})
