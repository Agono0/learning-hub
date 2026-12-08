/**
 * The purge of a workspace an account deletion kept for the window (#8156).
 *
 * `revokeAccountAccess` marks the row and replaces `created_by` with the ref; until this existed
 * nothing ever took it away, so the marker was a one-way door and the slug was held for the life of
 * the database. These tests pin the three things the ruling decides: the tenant's registry rows go
 * and the row keeps its id for the record, the name is released, and a legal hold refuses the whole
 * thing rather than letting a partial delete through.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import { accountRef, initDb, setDb, type LearningHubDB } from '../src/index'
import { purgeKeptWorkspaces, type KeptWorkspacePurge } from '../src/repos/workspace-purge'

const REF = accountRef('u-gone')
const NOW = '2026-12-31T00:00:00.000Z'

let db: LearningHubDB
let first: KeptWorkspacePurge

const q = (sql: string, ...args: unknown[]) =>
  db.$client.prepare(sql).all(...args) as Record<string, unknown>[]
const one = (sql: string, ...args: unknown[]) => q(sql, ...args)[0]

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-ws-purge-')), 'p.db') })
  setDb(db)
  const c = db.$client
  const workspace = c.prepare(
    `INSERT INTO workspaces (id, name, slug, created_by, created_with, created_at, state)
     VALUES (?, ?, ?, ?, '{}', '2026-10-01T00:00:00.000Z', ?)`,
  )
  // One the deletion kept, one it left live, and one it kept that a hold bars.
  workspace.run('ws-kept', 'Kept home', 'kept-slug', REF, 'read-only-deleting')
  workspace.run('ws-live', 'Live home', 'live-slug', REF, 'active')
  workspace.run('ws-held', 'Held home', 'held-slug', REF, 'read-only-deleting')
  const member = c.prepare(
    `INSERT INTO workspace_members
       (id, workspace_id, email, display_name, role, state, handle, actor_id, joined_at)
     VALUES (?, ?, ?, ?, 'member', 'active', ?, ?, '2026-01-01T00:00:00.000Z')`,
  )
  member.run('m-kept', 'ws-kept', 'a@example.com', 'A person', 'a', 'u-a')
  member.run('m-live', 'ws-live', 'b@example.com', 'B person', 'b', 'u-b')
  member.run('m-held', 'ws-held', 'c@example.com', 'C person', 'c', 'u-c')
  c.prepare(
    `INSERT INTO workspace_slug_redirects (old_slug, workspace_id, until)
     VALUES ('old-kept', 'ws-kept', '2027-01-01T00:00:00.000Z')`,
  ).run()
  c.prepare(
    `INSERT INTO workspace_legal_holds
       (id, workspace_id, authority_ref, ends_at_ms, open_ended, since_ms, set_by)
     VALUES ('hold-purge', 'ws-held', 'court-order-1', NULL, 1, 1, 'operator')`,
  ).run()
  first = purgeKeptWorkspaces({ createdByRef: REF, now: NOW })
})

describe('purging a workspace the deletion kept', () => {
  it('deletes the tenant rows, keeps the row, and releases the name', () => {
    expect(first.purged).toEqual(['ws-kept'])
    const row = one("SELECT * FROM workspaces WHERE id = 'ws-kept'")!
    // The id survives so the record has something to point at; `deleted_at` is what says "purged".
    expect(row).toMatchObject({
      slug: 'purged-ws-kept',
      deleted_at: NOW,
      state: 'read-only-deleting',
      created_by: REF,
    })
    expect(q("SELECT * FROM workspace_members WHERE workspace_id = 'ws-kept'")).toHaveLength(0)
    expect(q("SELECT * FROM workspace_slug_redirects WHERE workspace_id = 'ws-kept'")).toHaveLength(
      0,
    )
    // The other workspace's member row is not this purge's to remove.
    expect(q("SELECT * FROM workspace_members WHERE workspace_id = 'ws-live'")).toHaveLength(1)
  })

  it('writes the record that says it was purged rather than soft-deleted', () => {
    const record = one("SELECT * FROM workspace_deletions WHERE workspace_id = 'ws-kept'")!
    expect(record).toMatchObject({ requested_by: REF, completed_at: NOW })
  })

  it('leaves a workspace that is not marked for deletion alone', () => {
    const row = one("SELECT * FROM workspaces WHERE id = 'ws-live'")!
    expect(row).toMatchObject({ slug: 'live-slug', deleted_at: null, state: 'active' })
  })

  it('refuses a workspace a legal hold bars, and deletes nothing from it', () => {
    expect(first.held).toEqual(['ws-held'])
    const row = one("SELECT * FROM workspaces WHERE id = 'ws-held'")!
    expect(row).toMatchObject({ slug: 'held-slug', deleted_at: null })
    expect(q("SELECT * FROM workspace_members WHERE workspace_id = 'ws-held'")).toHaveLength(1)
  })

  it('purges once the hold has ended', () => {
    db.$client
      .prepare(
        `UPDATE workspace_legal_holds SET open_ended = 0, ends_at_ms = ?
          WHERE workspace_id = 'ws-held'`,
      )
      .run(Date.parse(NOW) - 1)
    const second = purgeKeptWorkspaces({ createdByRef: REF, now: NOW })
    expect(second.purged).toEqual(['ws-held'])
    expect(second.held).toEqual([])
    expect(one("SELECT * FROM workspaces WHERE id = 'ws-held'")!.deleted_at).toBe(NOW)
  })
})
