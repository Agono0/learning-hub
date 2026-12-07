/**
 * The deletion registry against the real schema (spec 22.17, REL-1902 rule 7).
 *
 * The registry used to name thirteen tables that do not exist in this tree, so every line of it was
 * unenforceable. This test is the check that keeps that from coming back: it reads the drizzle
 * schema, finds every table with a column that names a person, and requires each one to be in the
 * inventory (the run reaches it) or in the operational list (with a stated reason it does not).
 *
 * A table that grows a `user_id`, `owner_id` or `account_id` column without a decision here fails
 * this test by name, which is the whole point: a record group added later cannot be deleted by
 * accident, and cannot be forgotten either.
 */
import { describe, expect, it } from 'vitest'
import { is, Table } from 'drizzle-orm'
import { getTableConfig } from 'drizzle-orm/sqlite-core'

import * as schema from '../src/schema'
import {
  DELETION_INVENTORY,
  OPERATIONAL_TABLES,
  PERSONAL_KEY_COLUMNS,
} from '../src/deletion-inventory'
import { orphanTablesNeedingRevocation } from '../src/deletion-orphans'
import { DELETION_ACTIONS, registryGaps } from '@learning-hub/core/deletion/registry'

interface SchemaTable {
  readonly name: string
  readonly columns: readonly string[]
}

function schemaTables(): SchemaTable[] {
  const out: SchemaTable[] = []
  for (const value of Object.values(schema)) {
    if (!is(value, Table)) continue
    const config = getTableConfig(value)
    out.push({ name: config.name, columns: config.columns.map((column) => column.name) })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

const TABLES = schemaTables()
const PERSONAL = new Set<string>(PERSONAL_KEY_COLUMNS)

function keyedTables(): SchemaTable[] {
  return TABLES.filter((table) => table.columns.some((column) => PERSONAL.has(column)))
}

describe('REL-1902 the registry covers the real schema', () => {
  it('deletes the announcement recipient state introduced before this branch landed', () => {
    for (const table of ['course_announcement_deliveries', 'course_notification_levels']) {
      expect(DELETION_INVENTORY.find((entry) => entry.table === table)).toMatchObject({
        key: 'user_id',
        action: 'delete',
      })
    }
  })

  it('anonymises a page’s author rather than deleting the page (#3811)', () => {
    // The restore refuses an anonymised row, so this line is what makes that refusal reachable: with
    // no entry here, nothing ever wrote the `anon-` ref the guard looks for.
    expect(DELETION_INVENTORY.find((entry) => entry.table === 'workspace_pages')).toMatchObject({
      key: 'owner_principal_id',
      action: 'anonymise',
    })
    expect([...PERSONAL_KEY_COLUMNS]).toContain('owner_principal_id')
  })

  it('reads the schema it is checking', () => {
    expect(TABLES.length).toBeGreaterThan(500)
    expect(keyedTables().length).toBeGreaterThan(50)
  })

  it('gives every table that names a person a decision, and no table two', () => {
    const decided = [
      ...DELETION_INVENTORY.map((entry) => entry.table),
      ...OPERATIONAL_TABLES.map((entry) => entry.table),
    ]
    const keyed = keyedTables().map((table) => table.name)
    expect(registryGaps(keyed, DELETION_INVENTORY)).toEqual(
      OPERATIONAL_TABLES.map((entry) => entry.table).filter((table) => keyed.includes(table)),
    )
    expect([...decided].sort()).toEqual([...keyed].sort())
    expect(new Set(decided).size).toBe(decided.length)
  })

  it('names a table and a key column that both exist, for every entry', () => {
    const byName = new Map(TABLES.map((table) => [table.name, table]))
    for (const entry of [...DELETION_INVENTORY, ...OPERATIONAL_TABLES]) {
      const table = byName.get(entry.table)
      expect(table, `${entry.table} is not in the schema`).toBeDefined()
      expect(table!.columns, `${entry.table} has no ${entry.key}`).toContain(entry.key)
      expect(entry.reason.trim().length).toBeGreaterThan(10)
    }
  })

  it('uses only the four actions, and never keeps a row it is supposed to delete', () => {
    for (const entry of DELETION_INVENTORY) {
      expect(DELETION_ACTIONS).toContain(entry.action)
    }
    // A kept row still carries the person's identifier, so a kept action is only right where the
    // reason says the record is issued to them; everything else either goes or is anonymised.
    const kept = DELETION_INVENTORY.filter((entry) => entry.action.startsWith('keep')).map(
      (entry) => entry.table,
    )
    expect(kept).toEqual(['certificates'])
  })

  it('leaves the local-only tables out, because they have no account column to reach them by', () => {
    const localOnly = TABLES.filter(
      (table) => !table.columns.some((column) => PERSONAL.has(column)),
    )
    expect(localOnly.map((table) => table.name)).toContain('notes')
    expect(localOnly.map((table) => table.name)).toContain('cards')
    expect(DELETION_INVENTORY.map((entry) => entry.table)).not.toContain('notes')
  })
})

/**
 * The other class of row (#3793, REL-1904): access granted through someone else's object, named by a
 * handle rather than by a key. A registry over `user_id`/`owner_id`/`account_id` can never have a line
 * for one, so the delete loop cannot reach it and the row has to be revoked by name in the account's
 * transaction. The column shape is the signal, so a table that grows one cannot arrive without a
 * decision: it must be marked `needs-revocation`, which is what puts it in the revocation step's
 * reach. `deletion-revoke-access.test.ts` proves the two tables that exist today are actually revoked.
 */
describe('a row that grants access by handle instead of by key', () => {
  const HANDLE_GRANT_COLUMNS = ['accepted_by', 'recipient_handle']

  it('is marked for revocation, never left without a decision', () => {
    const granting = TABLES.filter((table) =>
      table.columns.some((column) => HANDLE_GRANT_COLUMNS.includes(column)),
    )
    // The list is not empty today, and an empty list would make this check pass for the wrong reason.
    expect(granting.map((table) => table.name)).toEqual(['plan_share_invites', 'workspace_invites'])
    const marked = new Set(orphanTablesNeedingRevocation())
    expect(granting.filter((table) => !marked.has(table.name)).map((table) => table.name)).toEqual(
      [],
    )
  })
})
