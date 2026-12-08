/**
 * The workspace an account created, when the account is deleted (#6163).
 *
 * `workspaces.created_by` is not one of the personal key columns the deletion inventory reads, so no
 * registry line reaches the row and nothing failed while it stayed named. The revocation step is
 * where it belongs: the row belongs to a workspace other people may still be in, which is the same
 * class as a membership or an invite. Two cases are proved against a real database, and the third is
 * the boundary: a workspace the account did not create is not touched, and a workspace it was the
 * last member of is left alone because removing it is a purge this step does not own.
 *
 * The test is the only place the shape of the ref is checked from the revocation side; it must be the
 * same `anon-` digest the audit row carries, or a restore cannot find the row again.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import { accountRef, initDb, revokeAccountAccess, setDb, type LearningHubDB } from '../src/index'

let db: LearningHubDB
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
  // The leaver created two workspaces: one with somebody else still in it, one only it was in.
  workspace.run('ws-shared', 'Shared home', 'shared-home', 'u-gone')
  workspace.run('ws-own', 'Own home', 'own-home', 'u-gone')
  // And it is a member of a third workspace somebody else created.
  workspace.run('ws-theirs', 'Their home', 'their-home', 'u-stay')
  const member = c.prepare(
    `INSERT INTO workspace_members (id, workspace_id, email, display_name, role, state, handle, actor_id)
     VALUES (?, ?, ?, ?, 'member', ?, ?, ?)`,
  )
  member.run('m-gone-shared', 'ws-shared', 'gone@example.com', 'Gone Person', 'active', 'gone', 'u-gone')
  member.run('m-stay-shared', 'ws-shared', 'stay@example.com', 'Stay Person', 'active', 'stay', 'u-stay')
  member.run('m-gone-own', 'ws-own', 'gone@example.com', 'Gone Person', 'active', 'gone', 'u-gone')
  member.run('m-gone-theirs', 'ws-theirs', 'gone@example.com', 'Gone Person', 'active', 'gone', 'u-gone')
  member.run('m-stay-theirs', 'ws-theirs', 'stay@example.com', 'Stay Person', 'active', 'stay', 'u-stay')
  c.prepare('PRAGMA foreign_keys = ON').run()
})

describe('the workspace an account created', () => {
  it('replaces the creator where another member is still there, and keeps the workspace', () => {
    const result = revokeAccountAccess(db, 'u-gone', AT)
    expect(result.workspacesAnonymised).toBe(1)
    const row = q("SELECT * FROM workspaces WHERE id = 'ws-shared'")[0]
    expect(row).toMatchObject({
      name: 'Shared home',
      slug: 'shared-home',
      state: 'active',
      deleted_at: null,
      created_by: accountRef('u-gone'),
    })
    // The same ref the audit row and every anonymised row carry, so a restore finds it again.
    expect(String(row.created_by)).toMatch(/^anon-[0-9a-f]{20}$/)
  })

  it('leaves a workspace it was the last member of alone, and says so in the count', () => {
    const row = q("SELECT * FROM workspaces WHERE id = 'ws-own'")[0]
    expect(row.created_by).toBe('u-gone')
    expect(row.deleted_at).toBeNull()
  })

  it("does not touch a workspace somebody else created", () => {
    expect(q("SELECT created_by FROM workspaces WHERE id = 'ws-theirs'")[0].created_by).toBe('u-stay')
  })

  it('says zero for an account that created nothing', () => {
    const result = revokeAccountAccess(db, 'u-nobody', AT)
    expect(result.workspacesAnonymised).toBe(0)
  })
})
