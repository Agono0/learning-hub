/**
 * The tables a personal-key registry cannot see (spec 22.17, REL-1904).
 *
 * The inventory is built on `user_id`, `owner_id` and `account_id`. A table that names a person in a
 * handle or an email while the row belongs to someone else's object is invisible to it by
 * construction, and `plan_share_invites` is the one that proved it: an accepted invite outlives the
 * account that accepted it. This test re-reads the drizzle schema and fails when such a table exists
 * without a decision, so the class cannot grow silently again.
 */
import { getTableColumns, is, Table } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'

import * as schema from '../src/schema'
import { PERSONAL_KEY_COLUMNS } from '../src/deletion-inventory'
import {
  ORPHAN_PERSONAL_TABLES,
  orphanGaps,
  orphanTables,
  orphanTablesNeedingRevocation,
  orphanTablesUnreviewed,
} from '../src/deletion-orphans'

const snake = (name: string) => name.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)

/** Columns that name a person without being one of the three personal keys. */
const PERSONALISH =
  /(^|_)(handle|email|phone|username|display_name|author|actor|recipient|sender|member|invitee|accepted_by|participant)$/

/** The schema's tables that name a person and carry no personal key: the registry's blind spot. */
function scanSchema(): { table: string; columns: string[] }[] {
  const found: { table: string; columns: string[] }[] = []
  for (const value of Object.values(schema)) {
    if (!is(value, Table)) continue
    const columns = Object.keys(getTableColumns(value)).map(snake)
    if (columns.some((column) => (PERSONAL_KEY_COLUMNS as readonly string[]).includes(column))) {
      continue
    }
    const hits = columns.filter((column) => PERSONALISH.test(column))
    if (hits.length > 0) {
      const name = (value as unknown as Record<symbol, string>)[Symbol.for('drizzle:Name')]
      found.push({ table: name, columns: hits })
    }
  }
  return found
}

describe('the tables the registry cannot reach', () => {
  it('decides every table in the schema that names a person without a personal key', () => {
    expect(orphanGaps(scanSchema())).toEqual([])
  })

  it('lists the columns the scan finds, so a decision cannot drift from the schema', () => {
    const scanned = new Map(scanSchema().map((entry) => [entry.table, entry.columns]))
    for (const entry of ORPHAN_PERSONAL_TABLES) {
      expect(scanned.get(entry.table), entry.table).toEqual([...entry.columns])
    }
    expect([...scanned.keys()].sort()).toEqual([...orphanTables()].sort())
  })

  it('names the plan share invite as needing revocation, which is the case that proved the gap', () => {
    expect(orphanTablesNeedingRevocation()).toContain('plan_share_invites')
    expect(orphanTablesNeedingRevocation()).toContain('workspace_members')
  })

  it('leaves nothing undecided, so a new table fails here instead of joining a tolerated list', () => {
    // Every table in the schema is decided. A table added as `unreviewed` - the default a new entry
    // starts from - fails this assertion, which is the gate: a list that tolerates undecided entries
    // reports the problem as a pass.
    expect(orphanTablesUnreviewed()).toEqual([])
  })
})
