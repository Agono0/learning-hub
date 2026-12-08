/**
 * The tenancy check that closes a family (MIG-002, #2421).
 *
 * It reads the schema files the way the programme's published count does (every
 * `export const X = table(` definition), so the number in the issue and the number this test holds
 * the tree to cannot drift. Then, for every family that has landed, it demands a decision for each
 * of its tables in `schema/tenancy.ts`, and checks the decision against the table it names:
 *
 * - `workspace`: the definition carries `workspaceId`.
 * - `global`: it carries no `workspaceId`, and the decision says in words why the row belongs to the
 *   install.
 *
 * A table that is renamed, dropped or moved between schema files fails here too, because a decision
 * for a table that no longer exists is a decision nobody can act on.
 */
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  LANDED_FAMILIES,
  PENDING_DECISIONS,
  TENANCY_COUNTS,
  TENANCY_DECISIONS,
} from '../src/schema/tenancy'

const SCHEMA_DIR = fileURLToPath(new URL('../src/schema/', import.meta.url))

interface FoundTable {
  readonly name: string
  readonly file: string
  readonly body: string
}

function schemaTables(): FoundTable[] {
  const found: FoundTable[] = []
  for (const file of readdirSync(SCHEMA_DIR)
    .filter((f) => f.endsWith('.ts'))
    .sort()) {
    const source = readFileSync(`${SCHEMA_DIR}${file}`, 'utf8')
    const parts = source.split(/export const (\w+) = (?:table|sqliteTable)\(/)
    for (let i = 1; i < parts.length; i += 2) {
      const body = parts[i + 1] ?? ''
      const name = /^\s*'([a-z0-9_]+)'/.exec(body)?.[1]
      if (name) found.push({ name, file, body })
    }
  }
  return found
}

const SRC_DIRS = [
  fileURLToPath(new URL('../src/', import.meta.url)),
  fileURLToPath(new URL('../../../apps/web/src/', import.meta.url)),
]

function sourceFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = `${dir}${entry.name}`
    if (entry.isDirectory()) out.push(...sourceFiles(`${path}/`))
    else if (entry.name.endsWith('.ts')) out.push(path)
  }
  return out
}

/**
 * What the writers of a table put in `workspaceId`: `'null'`, `'value'`, or nothing when no writer
 * mentions it. Read as text on purpose - this is the check that the decision and the writers agree,
 * and it must not depend on the package compiling.
 */
/**
 * The whole `insert(...).values({...})` statement starting at `start`, by brace balance. A fixed
 * window of lines is not enough: a neighbouring insert in the same file can put `workspaceId` inside
 * the window and make a writer that has none look like one that has.
 */
function statementAt(lines: string[], start: number): string {
  const collected: string[] = []
  let depth = 0
  for (let i = start; i < Math.min(lines.length, start + 80); i++) {
    const line = lines[i]!
    collected.push(line)
    for (const character of line) {
      if (character === '(' || character === '{' || character === '[') depth++
      else if (character === ')' || character === '}' || character === ']') depth--
    }
    if (depth <= 0 && collected.join('\n').includes('.values(')) break
  }
  return collected.join('\n')
}

interface InsertSite {
  readonly where: string
  readonly kind: 'value' | 'null' | 'none'
}

function insertSites(tableName: string): InsertSite[] {
  const identifier = tableName.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase())
  const found: InsertSite[] = []
  for (const dir of SRC_DIRS) {
    for (const file of sourceFiles(dir)) {
      const lines = readFileSync(file, 'utf8').split('\n')
      for (let i = 0; i < lines.length; i++) {
        if (!lines[i]!.includes(`insert(${identifier})`)) continue
        let block = statementAt(lines, i)
        // `.values(someVariable)` keeps the columns somewhere above the insert; read that object too,
        // otherwise a writer that does pass a workspace reads as one that passes none.
        const viaVariable = /\.values\(\s*([A-Za-z_$][\w$]*)\s*\)/.exec(block)
        if (viaVariable) {
          const name = viaVariable[1]!
          for (let j = i; j >= Math.max(0, i - 60); j--) {
            if (new RegExp(`const ${name}(?::|\\s*=)`).test(lines[j]!)) {
              block += '\n' + statementAt(lines, j)
              break
            }
          }
        }
        const kind: InsertSite['kind'] = /workspaceId:\s*null\b/.test(block)
          ? 'null'
          : /\bworkspaceId\b/.test(block)
            ? 'value'
            : 'none'
        found.push({ where: `${file.slice(file.indexOf('/src/') + 1)}:${i + 1}`, kind })
      }
    }
  }
  return found
}

function insertWrites(tableName: string): string[] {
  return insertSites(tableName).map((site) => site.kind)
}

const tables = schemaTables()
const byName = new Map(tables.map((t) => [t.name, t]))

/**
 * Insert sites that write neither a workspace nor an explicit null, across every table decided
 * `workspace`. A ratchet: it may only go down. If a change fixes sites, lower the number here in the
 * same commit; if it fails higher, a writer was added that skips the scope. It is deliberately not
 * "at least one writer fills the column" - that rule passed with 23 holes in it (#2421, corrected
 * 07 Dec 2026).
 */
const UNSCOPED_INSERTS = 0

describe('every landed family has a tenancy decision for each of its tables', () => {
  it('has a decision for every table in a landed family', () => {
    const missing: string[] = []
    for (const file of LANDED_FAMILIES) {
      for (const table of tables.filter((t) => t.file === file)) {
        if (!TENANCY_DECISIONS[table.name]) missing.push(`${file}: ${table.name}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('names only tables that still exist', () => {
    const unknown = Object.keys(TENANCY_DECISIONS).filter((name) => !byName.has(name))
    expect(unknown).toEqual([])
  })

  it('gives a workspace decision a column a writer fills, and a global one neither', () => {
    // The family was given one nullable column at a time, so a global table still carries the column
    // while nothing fills it. What makes the decision real is the writer: a workspace table must have
    // one, and a global table must not - which is also how a decision that quietly flips back to
    // `workspace` while every writer still writes null gets caught.
    const wrong: string[] = []
    for (const [name, decision] of Object.entries(TENANCY_DECISIONS)) {
      const table = byName.get(name)
      if (!table) continue
      const hasColumn = /\bworkspaceId\s*:/.test(table.body)
      const writes = insertWrites(name)
      if (decision.owns === 'workspace') {
        if (!hasColumn) wrong.push(`${name}: decided workspace, no column`)
        if (!writes.includes('value'))
          wrong.push(`${name}: decided workspace, no writer fills the column`)
      }
      if (decision.owns === 'global') {
        if (decision.reason.trim() === '') wrong.push(`${name}: global with no reason`)
        const columnLine =
          table.body.split('\n').find((line) => /\bworkspaceId\s*:/.test(line)) ?? ''
        if (columnLine.includes('.notNull()'))
          wrong.push(`${name}: decided global, its column is not nullable`)
        if (writes.includes('value'))
          wrong.push(`${name}: decided global, a writer fills the column`)
      }
    }
    expect(wrong).toEqual([])
  })

  it('holds the unscoped insert sites to a shrinking baseline', () => {
    const offenders: string[] = []
    for (const [name, decision] of Object.entries(TENANCY_DECISIONS)) {
      if (decision.owns !== 'workspace') continue
      for (const site of insertSites(name))
        if (site.kind === 'none') offenders.push(`${site.where} (${name})`)
    }
    // Fewer than the baseline: lower UNSCOPED_INSERTS in this commit. More: a writer was added that
    // takes neither a workspace nor says why it has none.
    expect(offenders.sort()).toHaveLength(UNSCOPED_INSERTS)
  })

  it('holds the running count the programme reports', () => {
    const withWorkspace = tables.filter((t) => /\bworkspaceId\s*:/.test(t.body)).length
    expect(tables.length).toBe(TENANCY_COUNTS.tables)
    expect(withWorkspace).toBe(TENANCY_COUNTS.withWorkspace)
    expect(tables.length - withWorkspace).toBe(TENANCY_COUNTS.withoutWorkspace)
  })

  // The count above is measured from the schema, so a table with no decision is counted in
  // `withoutWorkspace` whether or not anyone ruled on it. This keeps the difference visible: a
  // pending table says which family owes the decision, and stops being pending the moment it could
  // be decided, rather than turning into a quiet "no workspace" by arithmetic.
  it('names the family that owes each pending decision, and drops one that is ready', () => {
    const wrong: string[] = []
    for (const [name, pending] of Object.entries(PENDING_DECISIONS)) {
      const table = byName.get(name)
      if (!table) wrong.push(`${name}: pending, and no table of that name exists`)
      else if (/\bworkspaceId\s*:/.test(table.body))
        wrong.push(`${name}: pending, but the column is there, so it can be decided now`)
      if (name in TENANCY_DECISIONS) wrong.push(`${name}: pending and decided at once`)
      if (!pending.family) wrong.push(`${name}: pending without the family that owes the decision`)
      if (pending.note.trim().length < 40) wrong.push(`${name}: pending without a note saying why`)
    }
    expect(wrong).toEqual([])
  })
})
