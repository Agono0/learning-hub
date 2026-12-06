/**
 * The admin console's rules (PRM-107, ADX-001, ADX-003, ADX-004, ADX-006, INV-004, ENT-002).
 *
 * Every assertion here is about the refusal a person sees BEFORE a request: which roles the
 * ceiling leaves, why a removal cannot be confirmed, why an ownership transfer is refused, the
 * date a scheduled delete lands on, and how current an entitlement answer is. The panel calls the
 * same core rules the server calls, so a test on this file is a test on the refusal text.
 */
import { describe, expect, it } from 'vitest'
import type { MemberListEntry } from '@learning-hub/core/workspace'
import {
  ADMIN_TABS,
  activeMembers,
  daysLeft,
  deleteScheduleCheck,
  domainRegisterProblem,
  emptyDeleteCheck,
  freshness,
  gracePeriodDays,
  isReduction,
  joinSwitchProblem,
  limitValueLabel,
  memberName,
  memberStateLabelKey,
  ownerCount,
  ownershipProblem,
  removalBranches,
  removalProblem,
  roleChangeProblem,
  roleChoices,
  successorRoleChoices,
  transferRecipients,
  verificationRecord,
} from '@/lib/workspace-admin-controller'

function member(over: Partial<MemberListEntry> = {}): MemberListEntry {
  return {
    id: 'm1',
    workspaceId: 'w1',
    email: 'a@example.com',
    displayName: 'A',
    role: 'owner',
    state: 'active',
    lastActivityDate: null,
    joinedAt: null,
    countsAsSeat: true,
    pendingInvite: null,
    ...over,
  }
}

const owner = member({ id: 'o1', role: 'owner', displayName: 'Owner' })
const admin = member({ id: 'a1', role: 'admin', displayName: 'Admin' })
const editor = member({ id: 'e1', role: 'editor', displayName: 'Editor' })
const viewer = member({ id: 'v1', role: 'viewer', displayName: 'Viewer' })
const invited = member({ id: 'i1', role: 'viewer', state: 'invited', displayName: 'Invited' })

describe('the console surface', () => {
  /**
   * Eight sections, and the last two are deliberate: `announcements` and `handover` arrived with the
   * c8 workspace-admin lane, after this assertion was written for six. Each one has its own branch
   * and its own mounted panel in WorkspaceAdminConsole.tsx, so the surface is right and the
   * assertion was stale. The console is the thing an owner sees: if the constant and the console
   * disagree again, the console is the one to read.
   */
  it('carries the eight sections the console renders, the danger zone last', () => {
    expect(ADMIN_TABS.map((tab) => tab.key)).toEqual([
      'members',
      'ownership',
      'domain',
      'plan',
      'policy',
      'announcements',
      'handover',
      'danger',
    ])
  })

  it('names a member by name, falling back to the address and never to an id', () => {
    expect(memberName({ displayName: 'Nour', email: 'n@example.com' })).toBe('Nour')
    expect(memberName({ displayName: '  ', email: 'n@example.com' })).toBe('n@example.com')
  })

  it('counts owners and active members from live rows only', () => {
    expect(ownerCount([owner, admin, invited])).toBe(1)
    expect(ownerCount([owner, member({ id: 'o2', role: 'owner' })])).toBe(2)
    expect(activeMembers([owner, invited]).map((m) => m.id)).toEqual(['o1'])
  })

  it('labels each member state', () => {
    expect(memberStateLabelKey('invited')).toBe('l7.admin.member.state.invited')
    expect(memberStateLabelKey('suspended')).toBe('l7.admin.member.state.suspended')
    expect(memberStateLabelKey('active')).toBe('l7.admin.member.state.active')
  })
})

describe('the grant ceiling (PRM-107)', () => {
  it('offers an owner everything except owner itself', () => {
    expect(roleChoices('owner')).toEqual(['admin', 'editor', 'commenter', 'viewer'])
  })

  it('offers an editor nothing above editor', () => {
    expect(roleChoices('editor')).toEqual(['editor', 'commenter', 'viewer'])
  })

  it('offers nothing to an unknown or missing role', () => {
    expect(roleChoices(null)).toEqual([])
    expect(roleChoices('not-a-role')).toEqual([])
  })

  it('refuses a role above the actor with a ceiling reason that names the role', () => {
    // The target's own role is at or below the actor, so the ceiling judges the role being granted.
    const reason = roleChangeProblem({ actor: editor, target: viewer, newRole: 'admin', owners: 1 })
    expect(reason).toMatch(/cannot grant admin/)
  })

  it('treats a member above the actor as read-only, and says so without blaming the grant', () => {
    const reason = roleChangeProblem({ actor: editor, target: admin, newRole: 'viewer', owners: 1 })
    expect(reason).toMatch(/above your own role/)
  })

  it('refuses granting owner through a role change, and says where ownership moves', () => {
    const reason = roleChangeProblem({ actor: owner, target: editor, newRole: 'owner', owners: 1 })
    expect(reason).toMatch(/ownership moves by transfer/)
  })

  it('allows a narrowing change inside the ceiling', () => {
    expect(
      roleChangeProblem({ actor: admin, target: editor, newRole: 'viewer', owners: 1 }),
    ).toBeNull()
  })

  it('refuses changing your own role', () => {
    const reason = roleChangeProblem({ actor: admin, target: admin, newRole: 'viewer', owners: 1 })
    expect(reason).toMatch(/your own role/)
  })

  it('refuses demoting the last owner', () => {
    const reason = roleChangeProblem({ actor: admin, target: owner, newRole: 'admin', owners: 1 })
    expect(reason).toMatch(/only an owner can change an owner role/)
  })

  it('refuses a role the member already has', () => {
    const reason = roleChangeProblem({ actor: admin, target: editor, newRole: 'editor', owners: 1 })
    expect(reason).toMatch(/already has the role/)
  })
})

describe('member removal (ADX-003)', () => {
  const members = [owner, admin, editor]

  it('offers the three branches and defaults none', () => {
    expect(removalBranches()).toEqual(['transfer', 'archive', 'delete'])
    const reason = removalProblem({
      actor: owner,
      target: editor,
      branch: null,
      recipientId: null,
      owners: 1,
      members,
    })
    expect(reason).toMatch(/transfer, archive or delete/)
  })

  it('needs a named recipient for a transfer', () => {
    const reason = removalProblem({
      actor: owner,
      target: editor,
      branch: 'transfer',
      recipientId: null,
      owners: 1,
      members,
    })
    expect(reason).toMatch(/recipient/)
  })

  it('accepts a transfer to another member of the workspace', () => {
    expect(
      removalProblem({
        actor: owner,
        target: editor,
        branch: 'transfer',
        recipientId: admin.id,
        owners: 1,
        members,
      }),
    ).toBeNull()
  })

  it('refuses a transfer to someone who is not a member', () => {
    const reason = removalProblem({
      actor: owner,
      target: editor,
      branch: 'transfer',
      recipientId: 'stranger',
      owners: 1,
      members,
    })
    expect(reason).toMatch(/not a member/)
  })

  it('refuses removing yourself and the last owner', () => {
    expect(
      removalProblem({
        actor: owner,
        target: owner,
        branch: 'archive',
        recipientId: null,
        owners: 1,
        members,
      }),
    ).toMatch(/cannot remove yourself/)
    expect(
      removalProblem({
        actor: admin,
        target: owner,
        branch: 'archive',
        recipientId: null,
        owners: 1,
        members,
      }),
    ).toMatch(/last owner/)
  })

  it('lists the other members as transfer recipients, never the one being removed', () => {
    expect(transferRecipients(members, editor).map((m) => m.id)).toEqual(['o1', 'a1'])
  })
})

describe('ownership transfer (ADX-004)', () => {
  it('refuses a single-member workspace with the reason and the fix', () => {
    const reason = ownershipProblem({
      actor: owner,
      target: editor,
      oldOwnerNewRole: 'admin',
      activeMemberCount: 1,
    })
    expect(reason).toMatch(/single member/)
  })

  it('refuses a target that is not active', () => {
    const reason = ownershipProblem({
      actor: owner,
      target: invited,
      oldOwnerNewRole: 'admin',
      activeMemberCount: 2,
    })
    expect(reason).toMatch(/active member/)
  })

  it('refuses keeping owner as the old owner role, and refuses transferring to yourself', () => {
    expect(
      ownershipProblem({
        actor: owner,
        target: editor,
        oldOwnerNewRole: 'owner',
        activeMemberCount: 2,
      }),
    ).toMatch(/non-owner role/)
    expect(
      ownershipProblem({
        actor: owner,
        target: owner,
        oldOwnerNewRole: 'admin',
        activeMemberCount: 2,
      }),
    ).toMatch(/to yourself/)
  })

  it('allows a transfer to an active member with a narrower role kept', () => {
    expect(
      ownershipProblem({
        actor: owner,
        target: editor,
        oldOwnerNewRole: 'admin',
        activeMemberCount: 2,
      }),
    ).toBeNull()
  })

  it('never offers owner as the role the old owner keeps', () => {
    expect(successorRoleChoices()).not.toContain('owner')
    expect(successorRoleChoices()).toEqual(['admin', 'editor', 'commenter', 'viewer'])
  })
})

describe('the scheduled delete (ADX-006)', () => {
  const now = '2026-12-02T00:00:00.000Z'

  it('schedules thirty days out, from the constant the rule uses', () => {
    const check = deleteScheduleCheck({
      actorIsOwner: true,
      typedName: 'Studio',
      workspaceName: 'Studio',
      now,
      alreadyScheduled: false,
    })
    expect(check.reason).toBeNull()
    expect(gracePeriodDays()).toBe(30)
    expect(check.scheduledFor).toBe('2027-01-01T00:00:00.000Z')
    expect(daysLeft(check.scheduledFor as string, now)).toBe(30)
  })

  it('refuses a name that does not match, a non-owner, and a second schedule', () => {
    const base = {
      actorIsOwner: true,
      typedName: 'Studi',
      workspaceName: 'Studio',
      now,
      alreadyScheduled: false,
    }
    expect(deleteScheduleCheck(base).reason).toMatch(/type the workspace name/)
    expect(
      deleteScheduleCheck({ ...base, typedName: 'Studio', actorIsOwner: false }).reason,
    ).toMatch(/only an owner/)
    expect(
      deleteScheduleCheck({ ...base, typedName: 'Studio', alreadyScheduled: true }).reason,
    ).toMatch(/already scheduled/)
  })

  it('offers the one-step delete only for a workspace with nothing in it', () => {
    const empty = {
      pages: 0,
      cards: 0,
      formResponses: 0,
      membersBeyondOwner: 0,
      uploads: 0,
      exportArchives: 0,
      everHadContent: false,
    }
    expect(
      emptyDeleteCheck({
        actorIsOwner: true,
        typedName: 'Studio',
        workspaceName: 'Studio',
        counts: empty,
      }),
    ).toBeNull()
    expect(
      emptyDeleteCheck({
        actorIsOwner: true,
        typedName: 'Studio',
        workspaceName: 'Studio',
        counts: { ...empty, pages: 3 },
      }),
    ).toMatch(/grace period/)
    expect(
      emptyDeleteCheck({
        actorIsOwner: true,
        typedName: 'Studio',
        workspaceName: 'Studio',
        counts: { ...empty, everHadContent: true },
      }),
    ).toMatch(/grace period/)
  })
})

describe('domain join (INV-004)', () => {
  it('refuses a public email provider with the reason, not a generic error', () => {
    expect(domainRegisterProblem('gmail.com')).toMatch(/public email provider/)
    expect(domainRegisterProblem('not a domain')).toMatch(/not a domain name/)
    expect(domainRegisterProblem('studio.example')).toBeNull()
  })

  it('refuses turning the switch on before verification, or with owner, or with no role', () => {
    expect(joinSwitchProblem({ enable: true, verifiedAt: null, defaultRole: 'viewer' })).toMatch(
      /verify the domain/,
    )
    expect(
      joinSwitchProblem({ enable: true, verifiedAt: '2026-12-01', defaultRole: 'owner' }),
    ).toMatch(/never grant owner/)
    expect(
      joinSwitchProblem({ enable: true, verifiedAt: '2026-12-01', defaultRole: null }),
    ).toMatch(/choose the role/)
    expect(
      joinSwitchProblem({ enable: true, verifiedAt: '2026-12-01', defaultRole: 'viewer' }),
    ).toBeNull()
  })

  it('always allows turning the switch off', () => {
    expect(joinSwitchProblem({ enable: false, verifiedAt: null, defaultRole: null })).toBeNull()
  })

  it('states the record for each verification method', () => {
    expect(verificationRecord('dns-txt', 'studio.example', 'abc')).toEqual({
      name: '_learning-hub-join.studio.example',
      value: 'lh-verify=abc',
      previousName: '_learning-hub.studio.example',
    })
    expect(verificationRecord('well-known-file', 'studio.example', 'abc').name).toBe(
      'https://studio.example/.well-known/learning-hub-verify.txt',
    )
  })
})

describe('plan and limits', () => {
  it('treats an answer past the cache window as stale, and never as live truth', () => {
    expect(
      freshness({
        source: 'fresh',
        resolvedAt: '2026-12-02T00:00:00.000Z',
        now: '2026-12-02T00:00:10.000Z',
        cacheWindowSeconds: 60,
      }).stale,
    ).toBe(false)
    expect(
      freshness({
        source: 'cached',
        resolvedAt: '2026-12-02T00:00:00.000Z',
        now: '2026-12-02T00:00:10.000Z',
        cacheWindowSeconds: 60,
      }).stale,
    ).toBe(true)
    expect(
      freshness({
        source: 'fresh',
        resolvedAt: '2026-12-02T00:00:00.000Z',
        now: '2026-12-02T00:05:00.000Z',
        cacheWindowSeconds: 60,
      }).stale,
    ).toBe(true)
  })

  it('renders the unlimited sentinel as a word, not a number', () => {
    expect(limitValueLabel(5)).toBe('5')
    expect(limitValueLabel('unlimited')).toBe('unlimited')
  })

  it('marks a limit change as a reduction only when the value actually falls', () => {
    expect(isReduction(10, 5)).toBe(true)
    expect(isReduction('unlimited', 5)).toBe(true)
    expect(isReduction(5, 10)).toBe(false)
    expect(isReduction(5, 'unlimited')).toBe(false)
    expect(isReduction(5, 5)).toBe(false)
  })
})
