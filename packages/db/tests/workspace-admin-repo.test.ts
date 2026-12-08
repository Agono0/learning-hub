/**
 * Workspace admin repository guarantees (bundle 9 slice 9g, spec
 * 15.4/15.12/15.14):
 *
 *  - creation is one transaction: one owner, free plan, settings snapshot,
 *    and a forced failure leaves no rows (WCR-001 rules 3, 9 and 10)
 *  - a slug is unique across workspaces and live redirects (WCR-002 rules 2
 *    and 8)
 *  - role changes, removals and ownership transfers keep the one-owner
 *    invariant inside their transaction (ADX-001/003/004)
 *  - settings writes are typed, plan-gated and audited (ADX-005)
 *  - the two-step delete needs the fresh confirmation; the empty path is
 *    one step and frees the slug (ADX-006, WCR-004)
 *  - invite tokens are stored hashed, single use and bound to their
 *    address; the seat counts from acceptance (INV-001/002/003)
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { isWorkspaceEmpty } from '@learning-hub/core/workspace'
import { workspaceDeletions, workspaceDomains, workspaceLegalHolds } from '../src/schema'
import {
  acceptInvite,
  cancelWorkspaceDelete,
  changeMemberRole,
  changeWorkspaceSlug,
  confirmWorkspaceDelete,
  createCustomRole,
  createInvite,
  createWorkspace,
  deleteEmptyWorkspace,
  initDb,
  isSlugAvailable,
  joinViaDomain,
  listCustomRoles,
  listMembers,
  listWorkspaceAudit,
  markDomainVerified,
  registerDomain,
  removeMember,
  resendInvite,
  revokeInvite,
  scheduleWorkspaceDelete,
  setDomainJoinEnabled,
  setWorkspaceSetting,
  transferOwnership,
  workspaceEmptinessCounts,
  workspaces,
  workspaceAuditLog,
  workspaceMembers,
  workspaceRulesRepo,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

const NOW = '2026-01-10T12:00:00.000Z'

function setup(over: { slug?: string; creatorId?: string } = {}) {
  const created = createWorkspace(
    {
      name: 'Team',
      slug: over.slug ?? `team-${Math.random().toString(36).slice(2, 8)}`,
      // A fresh creator per fixture keeps the per-user creation rate limit
      // (WCR-001 rule 6) out of unrelated tests; the limit has its own test.
      creatorId: over.creatorId ?? `u-${Math.random().toString(36).slice(2, 8)}`,
      creatorEmail: 'owner@team.com',
      creatorLanguage: 'en',
    },
    { db, now: NOW },
  )
  const owner = db
    .select()
    .from(workspaceMembers)
    .all()
    .find((m) => m.workspaceId === created.workspaceId)!
  return { created, owner }
}

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-ws-admin-')), 'ws.db') })
})

describe('creation (WCR-001)', () => {
  it('creates one owner, a free plan, settings and an audit row in one transaction (rule 9)', () => {
    const { created } = setup()
    const ws = db
      .select()
      .from(workspaces)
      .all()
      .find((w) => w.id === created.workspaceId)!
    expect(ws.planId).toBe('free')
    expect(ws.createdWith).toMatchObject({ planId: 'free' })
    const members = listMembers(created.workspaceId, { db })
    expect(members).toHaveLength(1)
    expect(members[0]).toMatchObject({ role: 'owner', state: 'active', countsAsSeat: true })
    const audit = listWorkspaceAudit(created.workspaceId, { db })
    expect(audit.map((a) => a.action)).toContain('workspace.created')
  })

  it('rolls the whole creation back on a forced failure (rule 10)', () => {
    const before = db.select().from(workspaces).all().length
    expect(() =>
      createWorkspace(
        // The duplicate slug forces the failure inside availability checking.
        {
          name: 'Team',
          slug: db.select().from(workspaces).all()[0].slug,
          creatorId: 'u2',
          creatorEmail: 'x@y.com',
          creatorLanguage: 'en',
        },
        { db, now: NOW },
      ),
    ).toThrow(/taken/)
    expect(db.select().from(workspaces).all().length).toBe(before)
  })

  it('rate-limits a creator inside the window (rule 6)', () => {
    for (let i = 0; i < 5; i++) setup({ creatorId: 'u-limited' })
    expect(() =>
      createWorkspace(
        {
          name: 'Sixth',
          slug: 'sixth-ws',
          creatorId: 'u-limited',
          creatorEmail: 'owner@team.com',
          creatorLanguage: 'en',
        },
        { db, now: NOW },
      ),
    ).toThrow(/limited to 5 per 24 hours/)
  })
})

describe('slugs (WCR-002)', () => {
  it('checks availability against workspaces and live redirects (rules 2 and 8)', () => {
    const { created, owner } = setup()
    expect(isSlugAvailable(created.slug, NOW, db)).toBe(false)
    const changed = changeWorkspaceSlug(
      { workspaceId: created.workspaceId, newSlug: 'team-renamed', actorId: owner.id },
      { db, now: NOW },
    )
    expect(changed.redirectFrom).toBe(created.slug)
    // The old slug redirects, so it is not reusable while the redirect lives (rule 8).
    expect(isSlugAvailable(created.slug, NOW, db)).toBe(false)
    expect(isSlugAvailable('team-renamed', NOW, db)).toBe(false)
  })

  it('refuses a second slug change (rule 5)', () => {
    const { created, owner } = setup()
    changeWorkspaceSlug(
      { workspaceId: created.workspaceId, newSlug: 'team-once', actorId: owner.id },
      { db, now: NOW },
    )
    expect(() =>
      changeWorkspaceSlug(
        { workspaceId: created.workspaceId, newSlug: 'team-twice', actorId: owner.id },
        { db, now: NOW },
      ),
    ).toThrow(/already changed once/)
  })

  it('refuses a suspended workspace until the suspension is lifted (SUS-001 rule 7)', () => {
    const { created, owner } = setup()
    const id = created.workspaceId
    workspaceRulesRepo.suspendByOwnerRequest(
      { workspaceId: id, actorId: owner.id },
      { db, now: NOW },
    )

    let message = ''
    try {
      changeWorkspaceSlug(
        { workspaceId: id, newSlug: 'team-after-suspension', actorId: owner.id },
        { db, now: NOW },
      )
    } catch (error) {
      message = (error as Error).message
    }
    expect(message).toMatch(/suspended/i)
    // The sentence names the rename. A person renaming a suspended workspace was not refused a delete.
    expect(message).toMatch(/cannot be renamed/)
    expect(message).not.toMatch(/deleted/)
    expect(isSlugAvailable(created.slug, NOW, db)).toBe(false)

    workspaceRulesRepo.liftOwnerSuspension({ workspaceId: id, actorId: owner.id }, { db, now: NOW })
    const changed = changeWorkspaceSlug(
      { workspaceId: id, newSlug: 'team-after-suspension', actorId: owner.id },
      { db, now: NOW },
    )
    expect(changed.redirectFrom).toBe(created.slug)
  })

  it('refuses a rename under a legal hold, without naming the authority (SUS-002 rule 5)', () => {
    const { created, owner } = setup()
    const id = created.workspaceId
    // This row is inserted directly because nothing in the tree writes a legal hold yet - it has a
    // schema, readers and the retention path, and a migration or a direct write can produce the
    // state - so the guard is the only thing standing between that state and a rename. Seeded the
    // way the retention and delete-cascade tests seed it. What stays untested is the production
    // path that would create a hold; the guard's hold branch is covered here.
    db.insert(workspaceLegalHolds)
      .values({
        id: 'hold-admin-cascade',
        workspaceId: id,
        authorityRef: 'CASE-42',
        endsAtMs: null,
        openEnded: true,
        sinceMs: Date.parse(NOW),
        setBy: 'operator',
      })
      .run()

    let message = ''
    try {
      changeWorkspaceSlug(
        { workspaceId: id, newSlug: 'team-under-hold', actorId: owner.id },
        { db, now: NOW },
      )
    } catch (error) {
      message = (error as Error).message
    }
    expect(message).toMatch(/legal hold/i)
    expect(message).toMatch(/cannot be renamed/)
    // SUS-002 rule 5: the authority reference is the operator's view, not the owner's message.
    expect(message).not.toContain('CASE-42')
  })
})

describe('member admin (ADX-001/003/004)', () => {
  it('lets an admin lower their own role only while another admin remains (PRM-105)', () => {
    const { created, owner } = setup()
    const join = (email: string) => {
      const inv = createInvite(
        { workspaceId: created.workspaceId, actorId: owner.id, email, role: 'admin' },
        { db, now: NOW },
      )
      return acceptInvite(
        { token: inv.token, signedInEmail: email, acceptedBy: email },
        { db, now: NOW },
      ).memberId
    }
    const first = join('a1@x.com')
    const self = (memberId: string, newRole: string) =>
      changeMemberRole(
        { workspaceId: created.workspaceId, actorId: memberId, memberId, newRole },
        { db },
      )
    expect(() => self(first, 'editor')).toThrow(/last admin/)
    const second = join('a2@x.com')
    expect(() => self(first, 'owner')).toThrow(/lower your own role/)
    expect(self(first, 'editor')).toEqual({ memberId: first, role: 'editor' })
    expect(() => self(second, 'editor')).toThrow(/last admin/)
    const events = db
      .select()
      .from(workspaceAuditLog)
      .all()
      .filter((e) => e.workspaceId === created.workspaceId && e.action === 'member.self_demoted')
    expect(events).toHaveLength(1)
  })

  it('refuses self role change and last-owner demotion (ADX-001 rules 4 and 6)', () => {
    const { created, owner } = setup()
    expect(() =>
      changeMemberRole(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          memberId: owner.id,
          newRole: 'admin',
        },
        { db },
      ),
    ).toThrow(/your own role/)
    const other = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'm@x.com', role: 'editor' },
      { db, now: NOW },
    )
    const joined = acceptInvite(
      { token: other.token, signedInEmail: 'm@x.com', acceptedBy: 'm@x.com' },
      { db, now: NOW },
    )
    expect(() =>
      changeMemberRole(
        {
          workspaceId: created.workspaceId,
          actorId: joined.memberId,
          memberId: owner.id,
          newRole: 'admin',
        },
        { db },
      ),
    ).toThrow(/does not include/)
    // Make the other member an admin via the owner, then demote the last owner: refused.
    changeMemberRole(
      {
        workspaceId: created.workspaceId,
        actorId: owner.id,
        memberId: joined.memberId,
        newRole: 'admin',
      },
      { db },
    )
    expect(() =>
      changeMemberRole(
        {
          workspaceId: created.workspaceId,
          actorId: joined.memberId,
          memberId: owner.id,
          newRole: 'viewer',
        },
        { db },
      ),
    ).toThrow(/last owner/)
  })

  it('transfers ownership atomically and verifies the post-state (ADX-004 rule 10)', () => {
    const { created, owner } = setup()
    const invite = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'n@x.com', role: 'admin' },
      { db, now: NOW },
    )
    const joined = acceptInvite(
      { token: invite.token, signedInEmail: 'n@x.com', acceptedBy: 'n@x.com' },
      { db, now: NOW },
    )
    const result = transferOwnership(
      {
        workspaceId: created.workspaceId,
        actorId: owner.id,
        newOwnerId: joined.memberId,
        oldOwnerNewRole: 'admin',
      },
      { db, now: NOW },
    )
    expect(result.newOwnerId).toBe(joined.memberId)
    const members = listMembers(created.workspaceId, { db })
    expect(members.filter((m) => m.role === 'owner')).toHaveLength(1)
    expect(members.find((m) => m.id === owner.id)?.role).toBe('admin')
    const audit = listWorkspaceAudit(created.workspaceId, { db })
    expect(audit.find((a) => a.action === 'workspace.owner.changed')).toMatchObject({
      oldValue: { owner: owner.id },
      newValue: { owner: joined.memberId },
    })
  })

  it('removes a member with a branch and audit, and the seat count drops (ADX-003)', () => {
    const { created, owner } = setup()
    const invite = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 'r@x.com', role: 'editor' },
      { db, now: NOW },
    )
    const joined = acceptInvite(
      { token: invite.token, signedInEmail: 'r@x.com', acceptedBy: 'r@x.com' },
      { db, now: NOW },
    )
    expect(listMembers(created.workspaceId, { db }).filter((m) => m.countsAsSeat)).toHaveLength(2)
    removeMember(
      {
        workspaceId: created.workspaceId,
        actorId: owner.id,
        memberId: joined.memberId,
        branch: 'archive',
      },
      { db, now: NOW },
    )
    expect(listMembers(created.workspaceId, { db }).filter((m) => m.countsAsSeat)).toHaveLength(1)
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === joined.memberId)!
    expect(row).toMatchObject({ removedAt: expect.any(String), removalBranch: 'archive' })
  })

  it('removal never writes a state that would un-suspend someone on the way out', () => {
    const { created, owner } = setup()
    const invite = createInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, email: 's@x.com', role: 'editor' },
      { db, now: NOW },
    )
    const joined = acceptInvite(
      { token: invite.token, signedInEmail: 's@x.com', acceptedBy: 's@x.com' },
      { db, now: NOW },
    )
    db.update(workspaceMembers)
      .set({ state: 'suspended' })
      .where(eq(workspaceMembers.id, joined.memberId))
      .run()
    removeMember(
      {
        workspaceId: created.workspaceId,
        actorId: owner.id,
        memberId: joined.memberId,
        branch: 'archive',
      },
      { db, now: NOW },
    )
    const row = db
      .select()
      .from(workspaceMembers)
      .all()
      .find((m) => m.id === joined.memberId)!
    // This path used to write `state: 'active'`, which quietly restored a suspended member's state
    // as they were removed. Removal ends access through `removedAt` and the session revocation; the
    // state it leaves is `deleted`, and it is never `active` (PRM-101 rule 1).
    expect(row.state).toBe('deleted')
    expect(row.state).not.toBe('active')
    expect(row.removedAt).toEqual(expect.any(String))
  })
})

describe('invite resends (PRM-022 rule 3, PRM-024 rule 2)', () => {
  it('counts resends, not first sends, against the workspace daily cap (#7822)', () => {
    const { created, owner } = setup()
    // Twenty invites created today. Creation stamps `lastSentAt`, so a counter that read the invites
    // sent today saw twenty resends before this workspace had resent one, and refused the first real
    // resend with a message about twenty.
    const invites = Array.from({ length: 20 }, (_, i) =>
      createInvite(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          email: `bulk-${i}@x.com`,
          role: 'viewer',
        },
        { db, now: NOW, seatLimit: null },
      ),
    )
    const later = new Date(Date.parse(NOW) + 61 * 60 * 1000).toISOString()
    const resent = resendInvite(
      { workspaceId: created.workspaceId, actorId: owner.id, inviteId: invites[0]!.inviteId },
      { db, now: later },
    )
    expect(resent.inviteId).toBe(invites[0]!.inviteId)
    // The number it reads now is the audit log, which records the resend and not the creation.
    const resentRows = db
      .select()
      .from(workspaceAuditLog)
      .all()
      .filter((e) => e.workspaceId === created.workspaceId && e.action === 'invite.resent')
    expect(resentRows).toHaveLength(1)
  })
})

describe('settings (ADX-005)', () => {
  it('writes typed settings with old/new audit, and gates pro settings (rules 2 and 8)', () => {
    const { created, owner } = setup()
    setWorkspaceSetting(
      { workspaceId: created.workspaceId, actorId: owner.id, key: 'weekStart', value: 'sunday' },
      { db },
    )
    const audit = listWorkspaceAudit(created.workspaceId, { db })
    const entry = audit.find(
      (a) => a.action === 'workspace.settings.changed' && a.target === 'weekStart',
    )!
    expect(entry).toMatchObject({ newValue: 'sunday' })
    expect(() =>
      setWorkspaceSetting(
        { workspaceId: created.workspaceId, actorId: owner.id, key: 'weekStart', value: 'funday' },
        { db },
      ),
    ).toThrow(/weekStart/)
    expect(() =>
      setWorkspaceSetting(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          key: 'retentionExportArchivesDays',
          value: 60,
        },
        { db },
      ),
    ).toThrow(/pro plan/)
  })

  it('refuses a period the deletion policy fixes (#3811)', () => {
    const { created, owner } = setup()
    expect(() =>
      setWorkspaceSetting(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          key: 'retentionTrashDays',
          value: 90,
        },
        { db },
      ),
    ).toThrow(/fixed at 30 days/)
  })

  it('requires confirmation for a retention shortening (rule 5)', () => {
    const { created, owner } = setup()
    setWorkspaceSetting(
      {
        workspaceId: created.workspaceId,
        actorId: owner.id,
        key: 'auditRetentionDays',
        value: 200,
      },
      { db },
    )
    expect(() =>
      setWorkspaceSetting(
        {
          workspaceId: created.workspaceId,
          actorId: owner.id,
          key: 'auditRetentionDays',
          value: 30,
        },
        { db },
      ),
    ).toThrow(/confirm/)
    setWorkspaceSetting(
      {
        workspaceId: created.workspaceId,
        actorId: owner.id,
        key: 'auditRetentionDays',
        value: 30,
        confirmed: true,
      },
      { db },
    )
  })
})

describe('deletion may start (SUS-001 rule 7, SUS-002)', () => {
  // No repo function writes `workspace_legal_holds` yet (issue #5885): an operator puts a hold on
  // the row, so the fixture is a row in the shape the table stores.
  function placeHold(workspaceId: string) {
    db.insert(workspaceLegalHolds)
      .values({
        id: 'hold-admin-rename',
        workspaceId,
        authorityRef: 'CASE-2026-14',
        endsAtMs: null,
        openEnded: true,
        sinceMs: Date.parse(NOW),
        setBy: 'operator',
      })
      .run()
  }

  const workspaceRow = (id: string) =>
    db
      .select()
      .from(workspaces)
      .all()
      .find((w) => w.id === id)!
  const schedules = (id: string) =>
    db
      .select()
      .from(workspaceDeletions)
      .all()
      .filter((row) => row.workspaceId === id)

  it('refuses to schedule a delete for a suspended workspace, and schedules once it is lifted', () => {
    const { created, owner } = setup()
    workspaceRulesRepo.suspendByOwnerRequest(
      { workspaceId: created.workspaceId, actorId: owner.id },
      { db, now: NOW },
    )
    expect(() =>
      scheduleWorkspaceDelete(
        { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
        { db, now: NOW },
      ),
    ).toThrow(/suspended/)
    // Refused before anything was written: no schedule, and the workspace is not read-only-deleting.
    expect(schedules(created.workspaceId)).toHaveLength(0)
    expect(workspaceRow(created.workspaceId).state).toBe('active')
    // The guard is the state, not the function: lifting the suspension reopens the path.
    workspaceRulesRepo.liftOwnerSuspension(
      { workspaceId: created.workspaceId, actorId: owner.id },
      { db, now: NOW },
    )
    expect(
      scheduleWorkspaceDelete(
        { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
        { db, now: NOW },
      ).scheduledFor,
    ).toBeTruthy()
  })

  it('refuses to schedule a delete for a workspace on legal hold', () => {
    const { created, owner } = setup()
    placeHold(created.workspaceId)
    expect(() =>
      scheduleWorkspaceDelete(
        { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
        { db, now: NOW },
      ),
    ).toThrow(/legal hold/)
    expect(schedules(created.workspaceId)).toHaveLength(0)
    expect(workspaceRow(created.workspaceId).state).toBe('active')
  })

  it('refuses to confirm a delete when the workspace was suspended during the grace period', () => {
    const { created, owner } = setup()
    scheduleWorkspaceDelete(
      { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
      { db, now: NOW },
    )
    workspaceRulesRepo.suspendByOwnerRequest(
      { workspaceId: created.workspaceId, actorId: owner.id },
      { db, now: NOW },
    )
    expect(() =>
      confirmWorkspaceDelete(
        { workspaceId: created.workspaceId, actorId: owner.id, freshConfirmation: true },
        { db, now: '2026-03-01T12:00:00.000Z' },
      ),
    ).toThrow(/suspended/)
    // The deletion record is untouched and the workspace is not marked deleted.
    expect(schedules(created.workspaceId)[0].completedAt).toBeNull()
    expect(workspaceRow(created.workspaceId).deletedAt).toBeNull()
  })

  it('refuses to confirm a delete when a legal hold is placed during the grace period', () => {
    const { created, owner } = setup()
    scheduleWorkspaceDelete(
      { workspaceId: created.workspaceId, actorId: owner.id, typedName: 'Team' },
      { db, now: NOW },
    )
    placeHold(created.workspaceId)
    expect(() =>
      confirmWorkspaceDelete(
        { workspaceId: created.workspaceId, actorId: owner.id, freshConfirmation: true },
        { db, now: '2026-03-01T12:00:00.000Z' },
      ),
    ).toThrow(/legal hold/)
    expect(schedules(created.workspaceId)[0].completedAt).toBeNull()
    expect(workspaceRow(created.workspaceId).deletedAt).toBeNull()
  })
})
