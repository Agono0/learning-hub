/**
 * The workspace an account created, when the account is deleted (#6163).
 *
 * `workspaces.created_by` is not one of the personal key columns the deletion inventory reads, so no
 * registry line reaches the row and nothing failed while it stayed named. The revocation step is
 * where it belongs: the row belongs to a workspace other people may still be in, which is the same
 * class as a membership or an invite. The two cases #6163 decides are proved against a real database
 * - ownership moves to the earliest surviving member, and a workspace the account was the last member
 * of is kept and marked `read-only-deleting` - plus the boundary cases: a workspace the account did
 * not create is not touched, and a survivor nobody can be acted as gets the anonymised ref instead of
 * ownership.
 *
 * The test is the only place the shape of the ref is checked from the revocation side; it must be the
 * same `anon-` digest the audit row carries, or a restore cannot find the row again.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  accountRef,
  initDb,
  revokeAccountAccess,
  setDb,
  type AccountRevocation,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
let result: AccountRevocation
const AT = { ms: 5, iso: '2026-12-31T00:00:00.000Z' }

const q = (sql: string, ...args: unknown[]) =>
  db.$client.prepare(sql).all(...args) as Record<string, unknown>[]

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-ws-creator-')), 'v.db') })
  setDb(db)
  const c = db.$client
  c.prepare('PRAGMA foreign_keys = OFF').run()
  // `created_at` has no default in the table, and the raw insert bypasses the drizzle default.
  const workspace = c.prepare(
    `INSERT INTO workspaces (id, name, slug, created_by, created_with, created_at)
     VALUES (?, ?, ?, ?, '{}', '2026-10-01T00:00:00.000Z')`,
  )
  // The leaver created four workspaces: one with two others still in it, one whose only survivor
  // cannot be acted as, one only it was in, and one somebody else created.
  workspace.run('ws-shared', 'Shared home', 'shared-home', 'u-gone')
  workspace.run('ws-tombstone', 'Tombstone home', 'tombstone-home', 'u-gone')
  workspace.run('ws-own', 'Own home', 'own-home', 'u-gone')
  workspace.run('ws-theirs', 'Their home', 'their-home', 'u-stay')
  const member = c.prepare(
    `INSERT INTO workspace_members
       (id, workspace_id, email, display_name, role, state, handle, actor_id, joined_at)
     VALUES (?, ?, ?, ?, 'member', ?, ?, ?, ?)`,
  )
  // [id, workspace, who, actor id (null = no session can act as the row), joined at]
  const members: [string, string, string, string | null, string][] = [
    ['m-gone-shared', 'ws-shared', 'gone', 'u-gone', '2026-01-01T00:00:00.000Z'],
    // Joined first, so ownership must land here rather than on the later member below.
    ['m-stay-shared', 'ws-shared', 'stay', 'u-stay', '2026-02-01T00:00:00.000Z'],
    ['m-late-shared', 'ws-shared', 'late', 'u-late', '2026-03-01T00:00:00.000Z'],
    // The only survivor here has no actor, so ownership must not move to it.
    ['m-tomb-shared', 'ws-tombstone', 'tomb', null, '2026-01-01T00:00:00.000Z'],
    ['m-gone-own', 'ws-own', 'gone', 'u-gone', '2026-01-01T00:00:00.000Z'],
    ['m-gone-theirs', 'ws-theirs', 'gone', 'u-gone', '2026-01-01T00:00:00.000Z'],
    ['m-stay-theirs', 'ws-theirs', 'stay', 'u-stay', '2026-01-01T00:00:00.000Z'],
  ]
  for (const [id, ws, who, actor, joined] of members) {
    member.run(id, ws, `${who}@example.com`, `${who} person`, 'active', who, actor, joined)
  }
  c.prepare('PRAGMA foreign_keys = ON').run()
  result = revokeAccountAccess(db, 'u-gone', AT)
})

describe('the workspace an account created', () => {
  it('moves ownership to the earliest surviving member, and keeps the workspace', () => {
    expect(result.workspacesOwnershipTransferred).toBe(1)
    const row = q("SELECT * FROM workspaces WHERE id = 'ws-shared'")[0]
    expect(row).toMatchObject({
      name: 'Shared home',
      slug: 'shared-home',
      state: 'active',
      deleted_at: null,
      created_by: 'u-stay',
    })
  })

  it('replaces the creator when every survivor is a row no session can act as', () => {
    expect(result.workspacesAnonymised).toBe(1)
    const row = q("SELECT * FROM workspaces WHERE id = 'ws-tombstone'")[0]
    // The same ref the audit row and every anonymised row carry, so a restore finds it again.
    expect(String(row.created_by)).toMatch(/^anon-[0-9a-f]{20}$/)
    expect(row.created_by).toBe(accountRef('u-gone'))
    expect(row.state).toBe('active')
  })

  it('keeps a workspace it was the last member of, marks it, and hides the account id', () => {
    expect(result.workspacesLeftOwnerless).toBe(1)
    const row = q("SELECT * FROM workspaces WHERE id = 'ws-own'")[0]
    // The ref, not the account id: the id must not survive the deletion, and the ref is what a
    // restore matches the row by when the person comes back.
    expect(row.created_by).toBe(accountRef('u-gone'))
    expect(row.state).toBe('read-only-deleting')
    expect(row.deleted_at).toBeNull()
  })

  it('does not touch a workspace somebody else created', () => {
    const row = q("SELECT * FROM workspaces WHERE id = 'ws-theirs'")[0]
    expect(row.created_by).toBe('u-stay')
    expect(row.state).toBe('active')
  })

  it('says zero for an account that created nothing', () => {
    const nobody = revokeAccountAccess(db, 'u-nobody', AT)
    expect(nobody.workspacesOwnershipTransferred).toBe(0)
    expect(nobody.workspacesAnonymised).toBe(0)
    expect(nobody.workspacesLeftOwnerless).toBe(0)
  })
})
