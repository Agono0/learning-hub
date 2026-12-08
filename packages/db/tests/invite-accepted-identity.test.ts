/**
 * #3934: who accepted a workspace invite is what the server knew, not a string the client sent, and
 * rows that already exist are resolved only when exactly one member row can be proved, else marked.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  acceptInvite,
  createInvite,
  createWorkspace,
  initDb,
  workspaceMembers,
  type LearningHubDB,
} from '../src/index'
import { createMigrationContext } from '../src/migrations'
import { inviteAcceptedIdentityMigration } from '../src/migrations/725-invite-accepted-identity'

let db: LearningHubDB
const NOW = '2026-01-10T12:00:00.000Z'
const rows = (sql: string, ...a: unknown[]) =>
  db.$client.prepare(sql).all(...a) as Record<string, unknown>[]

function workspace() {
  const created = createWorkspace(
    {
      name: 'Team',
      slug: `t-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@team.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  db.$client
    .prepare('UPDATE workspaces SET member_limit = 1000, guest_limit = 1000 WHERE id = ?')
    .run(created.workspaceId)
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  return { ws: created.workspaceId, owner }
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-inv-ident-')), 'i.db') })
})

describe('what an accept writes', () => {
  it('records the verified account, the member row and the invite address, whatever the client claims', () => {
    const { ws, owner } = workspace()
    const inv = createInvite(
      { workspaceId: ws, actorId: owner.id, email: 'new@x.com', role: 'viewer' },
      { db, now: NOW },
    )
    const joined = acceptInvite(
      { token: inv.token, signedInEmail: 'new@x.com', acceptedBy: 'self', actorId: 'u-real' },
      { db, now: NOW },
    )
    const row = rows(
      'SELECT * FROM workspace_invites WHERE workspace_id = ? AND email = ?',
      ws,
      'new@x.com',
    )[0]!
    expect(row).toMatchObject({
      accepted_by: 'new@x.com',
      accepted_by_actor_id: 'u-real',
      accepted_member_id: joined.memberId,
      accepted_by_source: 'verified',
    })
    const audit = rows(
      "SELECT actor FROM workspace_audit_log WHERE workspace_id = ? AND action IN ('invite.accepted','member.joined')",
      ws,
    )
    expect(audit.map((a) => a.actor)).toEqual(['u-real', 'u-real'])
  })

  it('does not depend on the client sending anything', () => {
    const { ws, owner } = workspace()
    const inv = createInvite(
      { workspaceId: ws, actorId: owner.id, email: 'q@x.com', role: 'viewer' },
      { db, now: NOW },
    )
    const joined = acceptInvite(
      { token: inv.token, signedInEmail: 'q@x.com', actorId: null },
      { db, now: NOW },
    )
    const row = rows(
      'SELECT * FROM workspace_invites WHERE workspace_id = ? AND email = ?',
      ws,
      'q@x.com',
    )[0]!
    expect(row).toMatchObject({
      accepted_by_actor_id: null,
      accepted_member_id: joined.memberId,
      accepted_by_source: 'verified',
    })
  })
})

describe('the backfill of rows written before the columns existed', () => {
  it('resolves by the invite address, then by a matching claim, and marks the rest unresolved', () => {
    const { ws } = workspace()
    const c = db.$client
    const member = c.prepare(
      `INSERT INTO workspace_members (id, workspace_id, email, display_name, role, state, actor_id)
       VALUES (?, ?, ?, ?, 'member', 'active', ?)`,
    )
    member.run('m-a', ws, 'a@x.com', 'A', 'u-a')
    member.run('m-b', ws, 'b@x.com', 'B', 'u-b')
    const inv = c.prepare(
      `INSERT INTO workspace_invites (id, workspace_id, email, role, token_hash, invited_by, expires_at, accepted_at, accepted_by, created_at)
       VALUES (?, ?, ?, 'member', ?, 'x', '2027-01-01', ?, ?, '2026-01-01')`,
    )
    inv.run('i-email', ws, 'a@x.com', 'th1', '2026-01-02', 'self')
    inv.run('i-claim', ws, 'old-address@x.com', 'th2', '2026-01-02', 'u-b')
    inv.run('i-name', ws, 'ghost@x.com', 'th3', '2026-01-02', 'Some Name')
    inv.run('i-open', ws, 'open@x.com', 'th4', null, null)
    inviteAcceptedIdentityMigration.up(createMigrationContext(c as never))
    const by = Object.fromEntries(
      rows(
        'SELECT id, accepted_by, accepted_by_actor_id, accepted_member_id, accepted_by_source FROM workspace_invites WHERE workspace_id = ?',
        ws,
      ).map((r) => [r.id, r]),
    )
    expect(by['i-email']).toMatchObject({
      accepted_member_id: 'm-a',
      accepted_by_actor_id: 'u-a',
      accepted_by_source: 'backfilled',
      accepted_by: 'self',
    })
    expect(by['i-claim']).toMatchObject({
      accepted_member_id: 'm-b',
      accepted_by_actor_id: 'u-b',
      accepted_by_source: 'backfilled',
    })
    expect(by['i-name']).toMatchObject({
      accepted_member_id: null,
      accepted_by_actor_id: null,
      accepted_by_source: 'unresolved',
      accepted_by: 'Some Name',
    })
    expect(by['i-open']?.accepted_by_source).toBeNull()
  })

  it('is idempotent and leaves a verified row alone', () => {
    const before = JSON.stringify(rows('SELECT * FROM workspace_invites ORDER BY id'))
    inviteAcceptedIdentityMigration.up(createMigrationContext(db.$client as never))
    expect(JSON.stringify(rows('SELECT * FROM workspace_invites ORDER BY id'))).toBe(before)
  })
})
