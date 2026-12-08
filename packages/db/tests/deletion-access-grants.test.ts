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

  it('does not treat a group grant as the person, even with the same id', () => {
    const row = q("SELECT * FROM access_grants WHERE id = 'g-group'")[0]
    expect(row).toMatchObject({ principal_kind: 'group', principal_id: 'gone@example.com' })
  })
})
