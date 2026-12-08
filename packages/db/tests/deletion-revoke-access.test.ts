/**
 * The three needs-revocation tables, against a real database (issue #3793).
 * A deleted account must not leave a membership, a workspace invite or a plan-share invite that
 * still opens someone else's object, and nothing belonging to another account may be touched.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

import {
  fileDeletionRequest,
  initDb,
  runDueDeletions,
  revokeAccountAccess,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const ws = 'ws-revoke'

function run(accountId: string) {
  const filed = fileDeletionRequest(
    { accountId, authenticated: true, scope: 'account', requestedAt: '2026-12-01T00:00:00.000Z' },
    { db },
  )
  if (!filed.ok) throw new Error(JSON.stringify(filed))
  return runDueDeletions(
    { now: '2026-12-31T00:00:00.000Z', aliasFor: () => `anon-${accountId}` },
    { db },
  )
}
function c2() {
  const r = revokeAccountAccess(db, 'u-owner', { ms: 5, iso: '2026-12-31T00:00:00.000Z' })
  expect(r.buddyPairingsEnded).toBe(1)
}
const q = (sql: string, ...args: unknown[]) =>
  db.$client.prepare(sql).all(...args) as Record<string, unknown>[]

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-revoke-access-')), 'v.db') })
  setDb(db)
  const c = db.$client
  c.prepare('PRAGMA foreign_keys = OFF').run()
  const member = c.prepare(
    `INSERT INTO workspace_members (id, workspace_id, email, display_name, role, state, handle, actor_id)
     VALUES (?, ?, ?, ?, 'member', 'active', ?, ?)`,
  )
  member.run('m-gone', ws, 'gone@example.com', 'Gone Person', 'gone', 'u-gone')
  member.run('m-stay', ws, 'stay@example.com', 'Stay Person', 'stay', 'u-stay')
  const invite = c.prepare(
    `INSERT INTO workspace_invites (id, workspace_id, email, role, token_hash, invited_by, expires_at, accepted_at, accepted_by, created_at)
     VALUES (?, ?, ?, 'member', ?, ?, '2027-01-01T00:00:00.000Z', ?, ?, '2026-10-01T00:00:00.000Z')`,
  )
  invite.run(
    'wi-accepted',
    ws,
    'gone@example.com',
    'h1',
    'm-stay',
    '2026-11-01T00:00:00.000Z',
    'gone@example.com',
  )
  invite.run('wi-other', ws, 'friend@example.com', 'h2', 'm-stay', null, null)
  invite.run('wi-issued', ws, 'new@example.com', 'h3', 'm-gone', null, null)
  c.prepare(
    "INSERT INTO owner_identity (id, singleton, actor_id, owner_mode, pairing_id, created_at) VALUES ('o1', 1, 'u-owner', 'fresh', 'p1', '2026-01-01')",
  ).run()
  c.prepare(
    "INSERT INTO online_identity (mode, user_id, alias) VALUES ('offline', 'u-owner', 'Owly')",
  ).run()
  c.prepare(
    `INSERT INTO workspace_invites (id, workspace_id, email, role, token_hash, invited_by, expires_at, accepted_at, accepted_by, created_at)
    VALUES ('wi-byid', ?, 'pal@example.com', 'member', 'h9', 'm-stay', '2027-01-01', '2026-11-01', 'u-gone', '2026-10-01')`,
  ).run(ws)
  c.prepare(
    "INSERT INTO page_workspace_presence (workspace_id, member_id, joined_at, updated_at) VALUES (?, 'm-gone', 1, 1), (?, 'm-stay', 1, 1)",
  ).run(ws, ws)
  const bp = c.prepare(
    "INSERT INTO buddy_pairings (id, course_id, inviter, invitee, state, last_active_at, created_at) VALUES (?, 'c1', ?, ?, 'active', 1, 1)",
  )
  bp.run('bp-owner', 'Owly', 'Friend')
  bp.run('bp-other', 'Friend', 'Pal')
  const share = c.prepare(
    `INSERT INTO plan_shares (id, plan_id, owner_id, token_hash, visibility, mode, scope_changes, created_at)
     VALUES (?, 1, ?, ?, 'invite', 'plan', '[]', 1)`,
  )
  share.run('ps-friend', 'u-stay', 't1')
  share.run('ps-own', 'u-gone', 't2')
  const pi = c.prepare(
    `INSERT INTO plan_share_invites (id, share_id, recipient_handle, state, created_at, expires_at, accepted_at, accepted_by)
     VALUES (?, ?, ?, ?, 1, 9999999999999, ?, ?)`,
  )
  pi.run('pi-gone', 'ps-friend', '@Gone', 'accepted', 2, 'Gone')
  pi.run('pi-stay', 'ps-friend', 'stay', 'accepted', 2, 'stay')
  pi.run('pi-own', 'ps-own', 'someone', 'pending', null, null)
})

describe("revoking what a deleted account holds on other people's objects", () => {
  it('closes the door and stops naming the person, and says what it did', () => {
    const summary = run('u-gone')
    expect(summary.completed).toBe(1)

    // A plan-share invite on someone else's share is the #3793 door: revoked, and no longer naming
    // the account. An invite on the account's own share is revoked too, and keeps the invitee's
    // handle because that handle is not the deleted account's identifier.
    const inv = Object.fromEntries(
      q('SELECT id, state, recipient_handle, accepted_by FROM plan_share_invites').map((r) => [
        r.id,
        r,
      ]),
    )
    expect(inv['pi-gone']).toMatchObject({
      state: 'revoked',
      accepted_by: 'deleted',
      recipient_handle: 'deleted',
    })
    expect(inv['pi-own']).toMatchObject({ state: 'revoked', recipient_handle: 'someone' })
    expect(inv['pi-stay']).toMatchObject({
      state: 'accepted',
      accepted_by: 'stay',
      recipient_handle: 'stay',
    })

    const members = Object.fromEntries(
      q('SELECT id, state, email, handle, actor_id, display_name FROM workspace_members').map(
        (r) => [r.id, r],
      ),
    )
    expect(members['m-gone']).toMatchObject({
      state: 'deleted',
      handle: null,
      actor_id: null,
      display_name: 'Deleted member',
    })
    expect(members['m-gone']?.email).not.toBe('gone@example.com')
    expect(members['m-stay']).toMatchObject({
      state: 'active',
      email: 'stay@example.com',
      actor_id: 'u-stay',
    })

    const wi = Object.fromEntries(
      q('SELECT id, email, accepted_by, revoked_at FROM workspace_invites').map((r) => [r.id, r]),
    )
    expect(wi['wi-accepted']?.email).not.toBe('gone@example.com')
    expect(wi['wi-accepted']?.accepted_by).toBe('deleted')
    expect(wi['wi-issued']?.revoked_at).not.toBeNull()
    expect(wi['wi-other']).toMatchObject({ email: 'friend@example.com', revoked_at: null })

    expect(summary.counts.plan_shares_withdrawn).toBe(1)
    expect(summary.counts.workspace_memberships_removed).toBe(1)
    expect(summary.counts.presence_rows_removed).toBe(1)
    expect(summary.counts.buddy_pairings_ended).toBe(0)
    expect(summary.counts.plan_invites_voided).toBe(3)
    expect(summary.counts.plan_share_invites_revoked).toBe(2)
  })

  it('revokes by id and drops presence for the member rows of the account', () => {
    expect(
      q("SELECT accepted_by, email FROM workspace_invites WHERE id = 'wi-byid'")[0],
    ).toMatchObject({ accepted_by: 'deleted' })
    expect(q('SELECT member_id FROM page_workspace_presence').map((r) => r.member_id)).toEqual([
      'm-stay',
    ])
  })

  it("ends the owner's buddy pairings by alias and leaves other people's alone", () => {
    c2()
    const rows = Object.fromEntries(
      q('SELECT id, state, inviter, invitee FROM buddy_pairings').map((r) => [r.id, r]),
    )
    expect(rows['bp-owner']).toMatchObject({
      state: 'ended',
      inviter: 'deleted',
      invitee: 'Friend',
    })
    expect(rows['bp-other']).toMatchObject({ state: 'active', inviter: 'Friend', invitee: 'Pal' })
  })

  it('does nothing to anyone when the account has no member row to match on', () => {
    const before = JSON.stringify(q('SELECT * FROM plan_share_invites ORDER BY id'))
    const r = revokeAccountAccess(db, 'u-nobody', { ms: 5, iso: '2026-12-31T00:00:00.000Z' })
    expect(r).toEqual({
      sharesWithdrawn: 0,
      invitesVoided: 0,
      planInvitesRevoked: 0,
      membershipsRemoved: 0,
      workspacesOwnershipTransferred: 0,
      workspacesAnonymised: 0,
      workspacesLeftOwnerless: 0,
      grantsRevoked: 0,
      grantsAnonymised: 0,
      shareGrantsRevoked: 0,
      collectionSharesRevoked: 0,
      grantChangesAnonymised: 0,
      savedFiltersRemoved: 0,
      buddyPairingsEnded: 0,
      presenceRowsRemoved: 0,
    })
    expect(JSON.stringify(q('SELECT * FROM plan_share_invites ORDER BY id'))).toBe(before)
  })
})
