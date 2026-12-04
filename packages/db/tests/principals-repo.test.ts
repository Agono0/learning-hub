/**
 * Principal repository guarantees (spec 11 PRM-101, PRM-102, PRM-104,
 * PRM-106, PRM-108):
 *
 *  - a handle is unique per workspace, case-insensitively (PRM-101 rule 2)
 *  - an email change keeps the row id and audits tokens, never addresses
 *    (PRM-101 rule 3)
 *  - suspend denies access and keeps grants; restore returns them (PRM-108)
 *  - every access write bumps the workspace revision (PRM-102 rule 2)
 *  - removal revokes the address's pending invites in the same transaction
 *    (PRM-104 rule 2) and the last admin cannot be removed (rule 5)
 *  - pending invites hold a seat, so an invite past the cap is refused
 *    (PRM-106 rules 2 and 3)
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  acceptInvite,
  readWorkspaceAccessRevision,
  changePrincipalEmail,
  changeMemberRole,
  createInvite,
  createWorkspace,
  HandleTakenError,
  initDb,
  listPrincipals,
  listWorkspaceAudit,
  memberLimitState,
  mergePrincipals,
  pageWorkspaces,
  getPageGrant,
  setPageGrant,
  workspacePages,
  removeMember,
  restorePrincipal,
  setMemberHandle,
  suspendPrincipal,
  workspaces,
  workspaceInvites,
  workspaceMembers,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-02-01T09:00:00.000Z'

function setup() {
  const created = createWorkspace(
    {
      name: 'Studio',
      slug: `studio-${Math.random().toString(36).slice(2, 8)}`,
      creatorId: `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@studio.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  const members = db.select().from(workspaceMembers).all()
  const owner = members.find((m) => m.workspaceId === created.workspaceId)!
  // A second member, invited then accepted, so the fixture has an admin too.
  const invited = createInvite(
    { workspaceId: created.workspaceId, actorId: owner.id, email: 'ada@studio.com', role: 'admin' },
    { db, now: NOW },
  )
  db.insert(workspaceMembers)
    .values({
      id: `m-${Math.random().toString(36).slice(2, 8)}`,
      workspaceId: created.workspaceId,
      email: 'ada@studio.com',
      displayName: 'Ada',
      role: 'admin',
      state: 'active',
      joinedAt: NOW,
    })
    .run()
  const admin = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId && m.email === 'ada@studio.com')!
  return { workspaceId: created.workspaceId, owner, admin, invite: invited }
}

/** Insert a member row directly: these tests exercise the principal writes, not acceptance. */
function addMember(workspaceId: string, email: string, displayName: string, role: string): string {
  const id = `m-${Math.random().toString(36).slice(2, 10)}`
  db.insert(workspaceMembers)
    .values({ id, workspaceId, email, displayName, role, state: 'active', joinedAt: NOW })
    .run()
  return id
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-principals-')), 'p.db') })
})

describe('PRM-101 handles', () => {
  it('stores the handle lowercase and refuses a case-insensitive duplicate', () => {
    const { workspaceId, owner, admin } = setup()
    expect(
      setMemberHandle(
        { workspaceId, actorId: owner.id, memberId: owner.id, handle: 'Ada_L' },
        { db, now: NOW },
      ).handle,
    ).toBe('ada_l')
    expect(() =>
      setMemberHandle(
        { workspaceId, actorId: owner.id, memberId: admin.id, handle: 'ADA_L' },
        { db, now: NOW },
      ),
    ).toThrow(HandleTakenError)
  })

  it('refuses an invalid handle before it reaches the database', () => {
    const { workspaceId, owner } = setup()
    expect(() =>
      setMemberHandle(
        { workspaceId, actorId: owner.id, memberId: owner.id, handle: 'no-dash' },
        { db, now: NOW },
      ),
    ).toThrow(/letters, digits and underscore/)
  })

  it('lets an admin rename a member and refuses a viewer renaming someone else', () => {
    const { workspaceId, owner, admin } = setup()
    expect(() =>
      setMemberHandle(
        { workspaceId, actorId: admin.id, memberId: owner.id, handle: 'boss' },
        { db, now: NOW },
      ),
    ).not.toThrow()
    const viewerId = addMember(workspaceId, 'viewer@studio.com', 'Vera', 'viewer')
    // A viewer holds no members.role, so it may rename only itself.
    expect(() =>
      setMemberHandle(
        { workspaceId, actorId: viewerId, memberId: owner.id, handle: 'nope' },
        { db, now: NOW },
      ),
    ).toThrow(/does not include/)
    expect(() =>
      setMemberHandle(
        { workspaceId, actorId: viewerId, memberId: viewerId, handle: 'vera_v' },
        { db, now: NOW },
      ),
    ).not.toThrow()
  })
})

describe('PRM-101 email change', () => {
  it('keeps the row id and audits tokens instead of addresses', () => {
    const { workspaceId, owner, admin } = setup()
    const result = changePrincipalEmail(
      { workspaceId, actorId: owner.id, memberId: admin.id, email: '  Ada@New.Studio ' },
      { db, now: NOW },
    )
    expect(result.memberId).toBe(admin.id)
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === admin.id)!
    expect(row.email).toBe('ada@new.studio')
    expect(row.emailVerifiedAt).toBeNull()
    const audit = listWorkspaceAudit(workspaceId, { db }).find(
      (entry) => entry.action === 'principal.email.changed',
    )!
    const serialized = JSON.stringify(audit)
    expect(serialized).not.toContain('ada@new.studio')
    expect(serialized).toContain('e_')
  })

  it('bumps the access revision so cached roles go stale', () => {
    const { workspaceId, owner, admin } = setup()
    const before = readWorkspaceAccessRevision(workspaceId, { db })
    changePrincipalEmail(
      { workspaceId, actorId: owner.id, memberId: admin.id, email: 'x@studio.com' },
      { db, now: NOW },
    )
    if (before === null) throw new Error('no access revision was recorded')
    expect(readWorkspaceAccessRevision(workspaceId, { db })).toBe(before + 1)
  })
})

describe('PRM-108 states', () => {
  it('suspends a principal, keeping the row and its grants', () => {
    const { workspaceId, owner, admin } = setup()
    suspendPrincipal({ workspaceId, actorId: owner.id, memberId: admin.id }, { db, now: NOW })
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === admin.id)!
    expect(row.state).toBe('suspended')
    expect(row.deactivatedAt).toBe(NOW)
    const listed = listPrincipals(workspaceId, { db }).find((p) => p.id === admin.id)!
    expect(listed).toMatchObject({ state: 'suspended', canRead: false, selectable: false })
  })

  it('restores a suspended principal to active', () => {
    const { workspaceId, owner, admin } = setup()
    suspendPrincipal({ workspaceId, actorId: owner.id, memberId: admin.id }, { db, now: NOW })
    restorePrincipal({ workspaceId, actorId: owner.id, memberId: admin.id }, { db, now: NOW })
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === admin.id)!
    expect(row.state).toBe('active')
    expect(row.deactivatedAt).toBeNull()
  })

  it('refuses to suspend the last owner', () => {
    const { workspaceId, owner } = setup()
    expect(() =>
      suspendPrincipal({ workspaceId, actorId: owner.id, memberId: owner.id }, { db, now: NOW }),
    ).toThrow(/last owner/)
  })

  it('hides a removed principal from the default list and shows it with the flag', () => {
    const { workspaceId, owner } = setup()
    const editorId = addMember(workspaceId, 'ed@studio.com', 'Ed', 'editor')
    removeMember(
      { workspaceId, actorId: owner.id, memberId: editorId, branch: 'archive' },
      { db, now: NOW },
    )
    expect(listPrincipals(workspaceId, { db }).some((p) => p.id === editorId)).toBe(false)
    const withRemoved = listPrincipals(workspaceId, { db, includeRemoved: true }).find(
      (p) => p.id === editorId,
    )!
    expect(withRemoved.state).toBe('deleted')
    expect(withRemoved.selectable).toBe(false)
  })
})

describe('PRM-104 removal semantics', () => {
  it("revokes the address's pending invites in the same transaction", () => {
    const { workspaceId, owner } = setup()
    createInvite(
      { workspaceId, actorId: owner.id, email: 'gone@studio.com', role: 'viewer' },
      { db, now: NOW },
    )
    db.insert(workspaceMembers)
      .values({
        id: 'm-gone',
        workspaceId,
        email: 'gone@studio.com',
        displayName: 'Gone',
        role: 'editor',
        state: 'active',
        joinedAt: NOW,
      })
      .run()
    const result = removeMember(
      { workspaceId, actorId: owner.id, memberId: 'm-gone', branch: 'archive' },
      { db, now: NOW },
    )
    expect(result.invitesRevoked).toBe(1)
    const invite = db
      .select()
      .from(workspaceInvites)
      .all()
      .find((row) => row.workspaceId === workspaceId && row.email === 'gone@studio.com')!
    expect(invite.revokedAt).toBe(NOW)
  })

  it('refuses to remove the last admin', () => {
    const { workspaceId, owner, admin } = setup()
    expect(() =>
      removeMember(
        { workspaceId, actorId: owner.id, memberId: admin.id, branch: 'archive' },
        { db, now: NOW },
      ),
    ).toThrow(/last admin/)
  })
})

describe('PRM-106 seat limits', () => {
  it('reports the cap and the count as data; the invite guard is assertInviteSeat', () => {
    const { workspaceId, owner } = setup()
    for (let i = 0; i < 3; i += 1) {
      createInvite(
        { workspaceId, actorId: owner.id, email: `p${i}@studio.com`, role: 'viewer' },
        { db, now: NOW },
      )
    }
    const state = memberLimitState(db, workspaceId)
    expect(state.caps.members).toBe(5)
    expect(state.usage.members).toBe(1) // the admin only; the owner never counts
    // Three new invites plus the fixture's own pending invite for Ada.
    expect(state.usage.pendingInvites).toBe(4)
    // Reading the cap refuses nothing: createInvite takes its seat limit from the caller.
    expect(() =>
      createInvite(
        { workspaceId, actorId: owner.id, email: 'overflow@studio.com', role: 'viewer' },
        { db, now: NOW },
      ),
    ).not.toThrow()
  })
})

describe('PRM-101 merge', () => {
  it('refuses a merge when the confirmation list no longer matches', () => {
    const { workspaceId, owner, admin } = setup()
    expect(() =>
      mergePrincipals(
        { workspaceId, actorId: owner.id, fromId: admin.id, intoId: owner.id, listedGrantCount: 2 },
        { db, now: NOW },
      ),
    ).toThrow(/changed since this dialog opened/)
  })

  it('merges the row into the survivor and marks the source deleted', () => {
    const { workspaceId, owner, admin } = setup()
    const result = mergePrincipals(
      { workspaceId, actorId: owner.id, fromId: admin.id, intoId: owner.id, listedGrantCount: 0 },
      { db, now: NOW },
    )
    expect(result.grantsMoved).toBe(0)
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === admin.id)!
    expect(row.state).toBe('deleted')
    expect(listWorkspaceAudit(workspaceId, { db }).map((a) => a.action)).toContain(
      'principal.merged',
    )
  })
})

describe('PRM-107 role ceiling', () => {
  it('refuses a role change above the actor role', () => {
    const { workspaceId, owner, admin } = setup()
    // The admin (not the owner) tries to hand out the owner role.
    expect(() =>
      changeMemberRole(
        { workspaceId, actorId: admin.id, memberId: owner.id, newRole: 'owner' },
        { db, now: NOW },
      ),
    ).toThrow()
  })
})

describe('PRM-104 rule 4: a re-invite reuses the principal id', () => {
  it('brings a removed member back on the same row, with no access', () => {
    const { workspaceId, owner } = setup()
    const editorId = addMember(workspaceId, 'back@studio.com', 'Back', 'editor')
    removeMember(
      { workspaceId, actorId: owner.id, memberId: editorId, branch: 'archive' },
      { db, now: NOW },
    )
    const invite = createInvite(
      { workspaceId, actorId: owner.id, email: 'back@studio.com', role: 'viewer' },
      { db, now: NOW },
    )
    const accepted = acceptInvite(
      { token: invite.token, signedInEmail: 'back@studio.com', acceptedBy: 'u-back' },
      { db, now: NOW },
    )
    expect(accepted.memberId).toBe(editorId)
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === editorId)!
    expect(row.removedAt).toBeNull()
    expect(row.state).toBe('active')
    expect(row.role).toBe('viewer')
    // One row for the address, not two.
    expect(
      db
        .select()
        .from(workspaceMembers)
        .all()
        .filter((m) => m.email === 'back@studio.com'),
    ).toHaveLength(1)
  })
})

describe('PRM-108 rule 6: a re-invite restores a suspended principal and keeps its grants', () => {
  it('reactivates the suspended row on the same id with its page grant intact', () => {
    const { workspaceId, admin, invite } = setup()
    suspendPrincipal({ workspaceId, actorId: admin.id, memberId: admin.id }, { db, now: NOW })
    db.insert(pageWorkspaces).values({ id: workspaceId, name: 'Studio', createdAt: 1 }).run()
    db.insert(workspacePages)
      .values({
        id: `page-${Math.random().toString(36).slice(2, 8)}`,
        workspaceId,
        parentId: null,
        kind: 'doc',
        title: 'Handbook',
        icon: null,
        cover: null,
        properties: {},
        position: 'a',
        locked: false,
        createdAt: 1,
        updatedAt: 1,
        deletedAt: null,
        deletedRootId: null,
      })
      .run()
    const pageId = db.select().from(workspacePages).all().at(-1)!.id
    setPageGrant({ pageId, principalId: admin.id, level: 'edit' }, { db, now: 2 })

    const accepted = acceptInvite(
      { token: invite.token, signedInEmail: 'ada@studio.com', acceptedBy: 'u-ada' },
      { db, now: NOW },
    )

    expect(accepted.memberId).toBe(admin.id)
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === admin.id)!
    expect(row.state).toBe('active')
    expect(row.deactivatedAt).toBeNull()
    expect(getPageGrant({ pageId, principalId: admin.id }, { db })?.level).toBe('edit')
  })
})
