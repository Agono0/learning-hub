/**
 * Access grants when the account they name is deleted (#7608, #8172).
 *
 * `access_grants` is the one table in the seventeen with a personal column the registry cannot hold:
 * `principal_id` says who the grant is for and `created_by` says who made it, and the two want
 * different answers from the same deletion. So the revocation step owns it - the rows naming the
 * account as principal are removed, the rows it created for other people stay with the creator
 * replaced - and this test proves both halves plus the two boundaries: a grant for somebody else is
 * untouched, and a group grant is not a person even when its id looks like one.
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
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-grants-')), 'v.db') })
  setDb(db)
  const c = db.$client
  c.prepare('PRAGMA foreign_keys = OFF').run()
  // The account's address is read from its member row, which is how the revocation step learns it.
  c.prepare(
    `INSERT INTO workspace_members (id, workspace_id, email, display_name, role, state, handle, actor_id)
     VALUES ('m-gone', 'ws-1', 'gone@example.com', 'Gone Person', 'member', 'active', 'gone', 'u-gone')`,
  ).run()
  const grant = c.prepare(
    `INSERT INTO access_grants
       (id, workspace_id, page_id, principal_kind, principal_id, role, effect, created_by, created_at)
     VALUES (?, 'ws-1', 'page-1', ?, ?, 'view', 'allow', ?, '2026-10-01T00:00:00.000Z')`,
  )
  // Names the deleted account: access nobody is left to assume.
  grant.run('g-for-gone', 'user', 'gone@example.com', 'u-stay')
  // Created by the deleted account for somebody else: the grant stays, the creator is replaced.
    grant.run(
    'g-made-by-gone',
    'user',
    'friend@example.test',
    'u-gone',
  )
  // Neither: another person's grant to another person.
  grant.run('g-unrelated', 'user', 'friend@example.test', 'u-stay')
  // A group grant whose id looks like the account's address is not a person and must not match.
  grant.run('g-group', 'group', 'gone@example.com', 'u-stay')
  // The same column in the tables whose value is an address rather than an actor id (#8172): a share
  // naming the account goes, and the change log keeps its rows with both person columns replaced.
  c.prepare(
    `INSERT INTO page_share_grants
       (page_id, principal_id, level, role, scope, effect, principal_kind, created_at)
     VALUES ('page-1', ?, 'view', 'viewer', 'page', 'allow', 'user', '2026-10-01T00:00:00.000Z')`,
  ).run('gone@example.com')
  c.prepare(
    `INSERT INTO collection_shares
       (id, workspace_id, collection_id, principal_kind, principal_id, role, created_at, updated_at)
     VALUES ('cs-1', 'ws-1', 'col-1', 'user', ?, 'view', '2026-10-01T00:00:00.000Z',
             '2026-10-01T00:00:00.000Z')`,
  ).run('gone@example.com')
  const change = c.prepare(
    `INSERT INTO page_grant_changes (id, page_id, principal_id, actor_id, kind, at)
     VALUES (?, 'page-1', ?, ?, 'grant', '2026-10-01T00:00:00.000Z')`,
  )
  change.run('chg-subject', 'gone@example.com', 'u-stay')
  change.run('chg-actor', 'friend@example.test', 'u-gone')
  // A saved audit filter is stored under the member row id, not the actor id (#8172).
  const filter = c.prepare(
    `INSERT INTO audit_saved_filters (id, workspace_id, principal_id, name, filter_json, created_at)
     VALUES (?, 'ws-1', ?, 'mine', '{}', '2026-10-01T00:00:00.000Z')`,
  )
  filter.run('f-gone', 'm-gone')
  filter.run('f-other', 'm-other')
  c.prepare('PRAGMA foreign_keys = ON').run()
})

describe('access grants when the account is deleted', () => {
  it('removes the grants that named it and replaces it on the ones it made', () => {
    const result = revokeAccountAccess(db, 'u-gone', AT)
    expect(result.grantsRevoked).toBe(1)
    expect(result.grantsAnonymised).toBe(1)
    expect(q("SELECT id FROM access_grants WHERE id = 'g-for-gone'")).toEqual([])
    const made = q("SELECT created_by FROM access_grants WHERE id = 'g-made-by-gone'")[0]
    expect(made.created_by).toBe(accountRef('u-gone'))
  })

  it('leaves a grant between two other people alone', () => {
    const row = q("SELECT * FROM access_grants WHERE id = 'g-unrelated'")[0]
    expect(row).toMatchObject({ principal_id: 'friend@example.test', created_by: 'u-stay' })
  })

  it('removes a share that names the account and keeps the change log with both columns replaced', () => {
    expect(q('SELECT * FROM page_share_grants')).toEqual([])
    expect(q('SELECT * FROM collection_shares')).toEqual([])
    const subject = q("SELECT * FROM page_grant_changes WHERE id = 'chg-subject'")[0]
    const actor = q("SELECT * FROM page_grant_changes WHERE id = 'chg-actor'")[0]
    expect(subject.principal_id).toBe(accountRef('u-gone'))
    expect(actor.actor_id).toBe(accountRef('u-gone'))
    // The row a page's admins read stays: only the person columns are replaced.
    expect(subject.actor_id).toBe('u-stay')
  })

  it('removes a saved filter under the account member row and keeps another', () => {
    expect(q("SELECT id FROM audit_saved_filters WHERE id = 'f-gone'")).toEqual([])
    expect(q("SELECT id FROM audit_saved_filters WHERE id = 'f-other'").length).toBe(1)
  })

  it('does not treat a group grant as the person, even with the same id', () => {
    const row = q("SELECT * FROM access_grants WHERE id = 'g-group'")[0]
    expect(row).toMatchObject({ principal_kind: 'group', principal_id: 'gone@example.com' })
  })
})
