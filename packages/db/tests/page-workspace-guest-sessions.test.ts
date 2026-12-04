/**
 * The guest switch on a page workspace (PRO-002, migration 606): an existing workspace keeps serving
 * its links, an owner can turn the switch off and back on, and a workspace that cannot be read
 * answers no. The switch is a column on the page workspace, not a `workspace_settings` row.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { getDb, initDb } from '../src/index'
import type { RawSqliteHandle } from '../src/index'
import { MIGRATIONS } from '../src/migrations'
import { pageWorkspaceGuestSessionsMigration } from '../src/migrations/606-page-workspace-guest-sessions'
import { createMigrationContext } from '../src/migrations/runner'
import {
  createPageWorkspace,
  deletePageWorkspace,
  pageWorkspaceAllowsGuests,
  updatePageWorkspace,
} from '../src/repos/workspaces'

describe('migration 606', () => {
  it('is registered in id order, adds the column on, and is idempotent', () => {
    const ids = MIGRATIONS.map((m) => m.id)
    expect(ids).toEqual([...ids].sort((a, b) => a - b))
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(606)
    const raw = new Database(':memory:')
    // A workspace table from before the column, with one row that must keep serving its links.
    raw.exec('CREATE TABLE page_workspaces (id text PRIMARY KEY NOT NULL, name text NOT NULL)')
    raw.exec("INSERT INTO page_workspaces (id, name) VALUES ('old', 'Old')")
    const ctx = createMigrationContext(raw as unknown as RawSqliteHandle)
    pageWorkspaceGuestSessionsMigration.up(ctx)
    pageWorkspaceGuestSessionsMigration.up(ctx)
    const row = raw
      .prepare("SELECT guest_sessions_enabled AS v FROM page_workspaces WHERE id = 'old'")
      .get() as {
      v: number
    }
    expect(row.v).toBe(1)
  })
})

describe('the switch on a page workspace', () => {
  it('starts on, can be turned off by the owner and back on, and reads off when unreadable', () => {
    initDb({ path: ':memory:' })
    const db = getDb()
    const ws = createPageWorkspace('Guests', db)
    expect(pageWorkspaceAllowsGuests(ws.id, db)).toBe(true)
    updatePageWorkspace(ws.id, { guestSessionsEnabled: false }, db)
    expect(pageWorkspaceAllowsGuests(ws.id, db)).toBe(false)
    updatePageWorkspace(ws.id, { guestSessionsEnabled: true }, db)
    expect(pageWorkspaceAllowsGuests(ws.id, db)).toBe(true)
    // A name change does not touch the switch.
    updatePageWorkspace(ws.id, { guestSessionsEnabled: false }, db)
    updatePageWorkspace(ws.id, { name: 'Renamed' }, db)
    expect(pageWorkspaceAllowsGuests(ws.id, db)).toBe(false)
    expect(pageWorkspaceAllowsGuests('missing', db)).toBe(false)
    updatePageWorkspace(ws.id, { guestSessionsEnabled: true }, db)
    deletePageWorkspace(ws.id, 'Renamed', { db })
    expect(pageWorkspaceAllowsGuests(ws.id, db)).toBe(false)
  })
})
