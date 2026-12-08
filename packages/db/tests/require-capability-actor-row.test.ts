/**
 * The capability gate resolves the actor's member row by `actor_id`.
 *
 * A workspace the product creates writes the creator's member row with `id: newId()` and keeps the
 * creator in `actor_id` (`createWorkspace`, workspace-admin.ts:271/:278). The gate looked the actor
 * up with `getMember`, which matches `workspace_members.id` (:176-182), so on a product-created
 * workspace the owner had no row the gate could find and every call site below answered
 * `no member <actorId> in workspace <id>`. The gate now resolves the actor the way
 * `principalActive` and `memberRowForActor` already do.
 *
 * Each case drives one call site with the workspace's creator as the actor, on a workspace made
 * through the product path, and asserts the call completes. The last two are the controls that
 * must keep refusing: a viewer's actor is now found and then refused for the capability, and an
 * actor with no row at all still gets `no member`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  changeMemberRole,
  changeWorkspaceSlug,
  createCustomRole,
  createInvite,
  createWorkspace,
  extendInvite,
  initDb,
  listCustomRoles,
  listWorkspaceInvites,
  markDomainVerified,
  registerDomain,
  removeMember,
  resendInvite,
  revokeInvite,
  setDb,
  setDomainJoinEnabled,
  setMemberEndDate,
  setWorkspaceSetting,
  transferOwnership,
  workspaceDomains,
  workspaceInvites,
  workspaceMembers,
  workspaceSettings,
  workspaces,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB
const NOW = '2026-02-01T09:00:00.000Z'

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-cap-actor-')), 'db.sqlite') })
  setDb(db)
})

function rand() {
  return Math.random().toString(36).slice(2, 10)
}

/** A workspace made the way the product makes one: the creator's row id is not their actor id. */
function productWorkspace() {
  const creatorId = `u-${rand()}`
  const created = createWorkspace(
    {
      name: 'Studio',
      slug: `studio-${rand()}`,
      creatorId,
      creatorEmail: 'owner@studio.test',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  return { workspaceId: created.workspaceId, creatorId }
}

/** A second person in the workspace, with the actor link the product writes on acceptance. */
function addMember(workspaceId: string, role: string) {
  const id = `m-${rand()}`
  const actorId = `u-${rand()}`
  db.insert(workspaceMembers)
    .values({
      id,
      actorId,
      workspaceId,
      email: `${role}-${rand()}@studio.test`,
      displayName: role,
      role,
      state: 'active',
      joinedAt: NOW,
      updatedAt: Date.now(),
    })
    .run()
  return { id, actorId }
}

describe('the creator resolves to their own member row', () => {
  it('is the row shape the product writes, which is why the old lookup missed', () => {
    const { workspaceId, creatorId } = productWorkspace()
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.workspaceId === workspaceId && m.role === 'owner')!
    expect(row.actorId).toBe(creatorId)
    expect(row.id).not.toBe(creatorId)
  })
})

describe('every call site lets the creator through', () => {
  it('changeWorkspaceSlug (settings.workspace)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    const next = `renamed-${rand()}`
    changeWorkspaceSlug({ workspaceId, newSlug: next, actorId: creatorId }, { db, now: NOW })
    const row = db
      .select()
      .from(workspaces)
      .all()
      .find((w) => w.id === workspaceId)!
    expect(row.slug).toBe(next)
  })

  it('changeMemberRole (members.role)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    const target = addMember(workspaceId, 'viewer')
    changeMemberRole(
      { workspaceId, actorId: creatorId, memberId: target.id, newRole: 'editor' },
      { db, now: NOW },
    )
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === target.id)!
    expect(row.role).toBe('editor')
  })

  it('setMemberEndDate (members.role)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    const target = addMember(workspaceId, 'editor')
    setMemberEndDate(
      {
        workspaceId,
        actorId: creatorId,
        memberId: target.id,
        endsAt: '2030-01-01',
        today: '2026-02-01',
      },
      { db, now: NOW },
    )
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === target.id)!
    expect(row.endsAt).toBe('2030-01-01')
  })

  it('removeMember (members.remove)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    const target = addMember(workspaceId, 'viewer')
    removeMember(
      { workspaceId, actorId: creatorId, memberId: target.id, branch: 'delete' },
      { db, now: NOW },
    )
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === target.id)!
    expect(row.removedAt).not.toBeNull()
  })

  it('transferOwnership (danger.transfer-ownership)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    const target = addMember(workspaceId, 'admin')
    transferOwnership(
      { workspaceId, actorId: creatorId, newOwnerId: target.id, oldOwnerNewRole: 'admin' },
      { db, now: NOW },
    )
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === target.id)!
    expect(row.role).toBe('owner')
  })

  it('createCustomRole (settings.roles)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    createCustomRole(
      {
        workspaceId,
        actorId: creatorId,
        name: `Tutor ${rand()}`,
        baseRole: 'viewer',
        capabilities: ['content.read'],
      },
      { db, now: NOW },
    )
    expect(listCustomRoles(workspaceId, { db }).length).toBe(1)
  })

  it('setWorkspaceSetting (settings.workspace)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    setWorkspaceSetting(
      { workspaceId, actorId: creatorId, key: 'auditRetentionDays', value: 365 },
      { db, now: NOW },
    )
    const row = db
      .select()
      .from(workspaceSettings)
      .all()
      .find((r) => r.workspaceId === workspaceId && r.key === 'auditRetentionDays')!
    expect(row.value).toBe(365)
  })

  it('createInvite (members.invite)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    createInvite(
      { workspaceId, actorId: creatorId, email: `new-${rand()}@studio.test`, role: 'viewer' },
      { db, now: NOW },
    )
    // The list is read at the same clock the invite was made on, or the invite reads as expired.
    const list = listWorkspaceInvites({ workspaceId, viewerId: creatorId }, { db, now: NOW })
    expect(list.pending.length).toBe(1)
  })

  it('resendInvite (members.invite)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    createInvite(
      { workspaceId, actorId: creatorId, email: `new-${rand()}@studio.test`, role: 'viewer' },
      { db, now: NOW },
    )
    const invite = db
      .select()
      .from(workspaceInvites)
      .all()
      .find((i) => i.workspaceId === workspaceId)!
    // A resend inside the hour is refused on its own terms, so the clock moves past it.
    resendInvite(
      { workspaceId, actorId: creatorId, inviteId: invite.id },
      { db, now: '2026-02-01T10:30:00.000Z' },
    )
    const after = db
      .select()
      .from(workspaceInvites)
      .all()
      .find((i) => i.id === invite.id)!
    expect(after.resendCount).toBe(1)
  })

  it('revokeInvite (members.invite)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    createInvite(
      { workspaceId, actorId: creatorId, email: `new-${rand()}@studio.test`, role: 'viewer' },
      { db, now: NOW },
    )
    const invite = db
      .select()
      .from(workspaceInvites)
      .all()
      .find((i) => i.workspaceId === workspaceId)!
    revokeInvite({ workspaceId, actorId: creatorId, inviteId: invite.id }, { db, now: NOW })
    const after = db
      .select()
      .from(workspaceInvites)
      .all()
      .find((i) => i.id === invite.id)!
    expect(after.revokedAt).not.toBeNull()
  })

  it('extendInvite (members.invite)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    createInvite(
      { workspaceId, actorId: creatorId, email: `new-${rand()}@studio.test`, role: 'viewer' },
      { db, now: NOW },
    )
    const invite = db
      .select()
      .from(workspaceInvites)
      .all()
      .find((i) => i.workspaceId === workspaceId)!
    extendInvite({ workspaceId, actorId: creatorId, inviteId: invite.id }, { db, now: NOW })
    const after = db
      .select()
      .from(workspaceInvites)
      .all()
      .find((i) => i.id === invite.id)!
    expect(after.extendedAt).not.toBeNull()
  })

  it('registerDomain (settings.domains)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    registerDomain({ workspaceId, actorId: creatorId, domain: `studio-${rand()}.test` }, { db })
    expect(
      db
        .select()
        .from(workspaceDomains)
        .all()
        .filter((d) => d.workspaceId === workspaceId).length,
    ).toBe(1)
  })

  it('markDomainVerified (settings.domains)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    registerDomain({ workspaceId, actorId: creatorId, domain: `studio-${rand()}.test` }, { db })
    const domain = db
      .select()
      .from(workspaceDomains)
      .all()
      .find((d) => d.workspaceId === workspaceId)!
    markDomainVerified(
      { workspaceId, actorId: creatorId, domainId: domain.id, method: 'dns-txt', ok: true },
      { db, now: NOW },
    )
    const after = db
      .select()
      .from(workspaceDomains)
      .all()
      .find((d) => d.id === domain.id)!
    expect(after.verifiedAt).not.toBeNull()
  })

  it('setDomainJoinEnabled (settings.domains)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    registerDomain({ workspaceId, actorId: creatorId, domain: `studio-${rand()}.test` }, { db })
    const domain = db
      .select()
      .from(workspaceDomains)
      .all()
      .find((d) => d.workspaceId === workspaceId)!
    // The switch refuses an unverified domain, so the domain is verified first.
    markDomainVerified(
      { workspaceId, actorId: creatorId, domainId: domain.id, method: 'dns-txt', ok: true },
      { db, now: NOW },
    )
    setDomainJoinEnabled(
      { workspaceId, actorId: creatorId, domainId: domain.id, enable: true, defaultRole: 'viewer' },
      { db, now: NOW },
    )
    const after = db
      .select()
      .from(workspaceDomains)
      .all()
      .find((d) => d.id === domain.id)!
    expect(after.joinEnabled).toBe(true)
  })

  it('listWorkspaceInvites (members.invite)', () => {
    const { workspaceId, creatorId } = productWorkspace()
    const list = listWorkspaceInvites({ workspaceId, viewerId: creatorId }, { db })
    expect(list.pending).toEqual([])
    expect(list.expired).toEqual([])
  })
})

describe('the gate still refuses', () => {
  it('a member whose actor is found but whose role lacks the capability', () => {
    const { workspaceId } = productWorkspace()
    const viewer = addMember(workspaceId, 'viewer')
    expect(() =>
      changeWorkspaceSlug(
        { workspaceId, newSlug: `nope-${rand()}`, actorId: viewer.actorId },
        { db, now: NOW },
      ),
    ).toThrow(/your role does not include "settings.workspace"/)
  })

  it('an actor with no member row in the workspace', () => {
    const { workspaceId } = productWorkspace()
    expect(() => listWorkspaceInvites({ workspaceId, viewerId: `u-${rand()}` }, { db })).toThrow(
      /no member /,
    )
  })
})
