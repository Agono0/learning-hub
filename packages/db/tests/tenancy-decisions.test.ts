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
import { LANDED_FAMILIES, TENANCY_COUNTS, TENANCY_DECISIONS } from '../src/schema/tenancy'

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

const tables = schemaTables()
const byName = new Map(tables.map((t) => [t.name, t]))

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

  it('gives a workspace decision a workspace column, and a global one none', () => {
    const wrong: string[] = []
    for (const [name, decision] of Object.entries(TENANCY_DECISIONS)) {
      const table = byName.get(name)
      if (!table) continue
      const hasColumn = /\bworkspaceId\s*:/.test(table.body)
      if (decision.owns === 'workspace' && !hasColumn)
        wrong.push(`${name}: decided workspace, no column`)
      if (decision.owns === 'global' && hasColumn)
        wrong.push(`${name}: decided global, has a column`)
      if (decision.owns === 'global' && decision.reason.trim() === '')
        wrong.push(`${name}: global with no reason`)
    }
    expect(wrong).toEqual([])
  })

  it('holds the running count the programme reports', () => {
    const withWorkspace = tables.filter((t) => /\bworkspaceId\s*:/.test(t.body)).length
    expect(tables.length).toBe(TENANCY_COUNTS.tables)
    expect(withWorkspace).toBe(TENANCY_COUNTS.withWorkspace)
    expect(tables.length - withWorkspace).toBe(TENANCY_COUNTS.withoutWorkspace)
  })
})
