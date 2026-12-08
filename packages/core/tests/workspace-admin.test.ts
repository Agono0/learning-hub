/**
 * Workspace tenancy and admin core tests (bundle 9 slice 9g):
 * WCR-001..004 (spec 15.12), ADX-001..006 (spec 15.4), INV-001..004
 * (spec 15.14).
 */
import { describe, expect, it } from 'vitest'
import { TRASH_RETENTION_DAYS } from '../src/history-rules/trash'
import { mayModerate } from '../src/online/moderation'
import {
  ALLOWLIST_ONLY_CAPABILITIES,
  BUILTIN_ROLES,
  BUILTIN_ROLE_CAPABILITIES,
  CAPABILITIES,
  INVITE_DEFAULT_EXPIRY_DAYS,
  INVITE_MAX_RESENDS_PER_INVITE,
  INVITE_TOKEN_PREFIX,
  PUBLIC_EMAIL_DOMAINS,
  REMOVAL_BRANCHES,
  ROLE_LADDER,
  WORKSPACE_SETTINGS,
  auditEntry,
  compareMembers,
  composeWorkspaceDefaults,
  decideCustomRoleCreate,
  decideDomainJoin,
  decideDomainRegister,
  decideEmptyWorkspaceDelete,
  decideInviteAccept,
  decideInviteCreate,
  decideInviteResend,
  decideInviteRevoke,
  decideJoinSwitch,
  decideMemberRemoval,
  decideOwnershipTransfer,
  decideRoleChange,
  decideSettingWrite,
  decideSlugChange,
  decideWorkspaceDeleteConfirm,
  decideWorkspaceDeleteSchedule,
  deriveSlug,
  effectiveCapabilities,
  explainEffectiveCapabilities,
  inviteAcceptPreview,
  isAllowlistOnly,
  isLatinName,
  isWorkspaceEmpty,
  maskAddress,
  planCapabilityRemoval,
  planSignupExpiryPause,
  planWorkspaceCreation,
  refuseOwnerLeave,
  resolveRoleCapabilities,
  resolveWorkspaceSetting,
  roleCan,
  roleChecklist,
  validateCustomRole,
  validateSlug,
  weekStartForLocale,
  workspaceCreatedResponse,
  workspaceSettingDef,
  type InviteForAccept,
  type MemberRow,
  type WorkspaceEmptiness,
} from '../src/workspace'

const NOW = '2026-01-10T12:00:00.000Z'

function member(over: Partial<MemberRow> = {}): MemberRow {
  return {
    id: 'm1',
    workspaceId: 'w1',
    email: 'a@example.com',
    displayName: 'A',
    role: 'admin',
    state: 'active',
    lastActivityDate: '2026-01-09',
    joinedAt: '2026-01-01T00:00:00.000Z',
    ...over,
  }
}

function invite(over: Partial<InviteForAccept> = {}): InviteForAccept {
  return {
    id: 'i1',
    workspaceId: 'w1',
    email: 'new@example.com',
    role: 'editor',
    expiresAt: '2026-01-17T12:00:00.000Z',
    acceptedAt: null,
    acceptedBy: null,
    revokedAt: null,
    inviterName: 'Owner',
    workspaceName: 'Team',
    workspaceDeleted: false,
    ...over,
  }
}

// ─── Capabilities and built-in roles (ADX-002) ─────────────────────────────

describe('capabilities (ADX-002)', () => {
  it('keeps every capability held by at least one role and no role empty (rule 10)', () => {
    for (const cap of CAPABILITIES) {
      const holders = BUILTIN_ROLES.filter((r) => BUILTIN_ROLE_CAPABILITIES[r].includes(cap.id))
      // An allowlist-only capability is deliberately held by no role (rule 11); everything else
      // must ship inside a role so no capability is dead.
      if (isAllowlistOnly(cap.id)) {
        expect(holders, `allowlist-only capability ${cap.id} must not sit in a role`).toEqual([])
        continue
      }
      expect(holders.length, `capability ${cap.id} is dead`).toBeGreaterThan(0)
    }
    for (const role of BUILTIN_ROLES) {
      expect(BUILTIN_ROLE_CAPABILITIES[role].length, `role ${role} is empty`).toBeGreaterThan(0)
    }
  })

  it('grants moderation to nobody by default, not even the owner (rule 11)', () => {
    expect(CAPABILITIES.map((c) => c.id)).toContain('marketplace.moderate')
    expect(isAllowlistOnly('marketplace.moderate')).toBe(true)
    expect(roleCan({ baseRole: 'owner' }, 'marketplace.moderate')).toBe(false)
    expect(roleCan({ baseRole: 'admin' }, 'marketplace.moderate')).toBe(false)
    expect(mayModerate('someone', [])).toBe(false)
    expect(mayModerate('someone', ['someone'])).toBe(true)
    expect(mayModerate('', ['someone'])).toBe(false)
  })

  it('orders the ladder strictly from widest to narrowest', () => {
    for (let i = 0; i < ROLE_LADDER.length - 1; i++) {
      const wider = new Set(BUILTIN_ROLE_CAPABILITIES[ROLE_LADDER[i]])
      const narrower = BUILTIN_ROLE_CAPABILITIES[ROLE_LADDER[i + 1]]
      for (const cap of narrower)
        expect(wider.has(cap), `${ROLE_LADDER[i]} lacks ${cap}`).toBe(true)
    }
    // Owner holds everything a role can hold; the allowlist-only ones are not a role's to grant.
    expect(BUILTIN_ROLE_CAPABILITIES.owner.length).toBe(
      CAPABILITIES.length - ALLOWLIST_ONLY_CAPABILITIES.length,
    )
  })

  it('grants only owner the danger capabilities', () => {
    expect(roleCan({ baseRole: 'owner' }, 'danger.delete-workspace')).toBe(true)
    expect(roleCan({ baseRole: 'admin' }, 'danger.delete-workspace')).toBe(false)
    expect(roleCan({ baseRole: 'admin' }, 'members.role')).toBe(true)
    expect(roleCan({ baseRole: 'viewer' }, 'content.comment')).toBe(false)
    expect(roleCan({ baseRole: 'commenter' }, 'content.comment')).toBe(true)
    expect(roleCan({ baseRole: 'commenter' }, 'content.create')).toBe(false)
  })

  it('resolves a stored custom role against the CURRENT base set (rule 4)', () => {
    const resolved = resolveRoleCapabilities({
      baseRole: 'editor',
      capabilities: ['content.read', 'content.create', 'danger.delete-workspace', 'gone.cap'],
    })
    expect(resolved).toEqual(['content.read', 'content.create'])
  })

  it('refuses a custom role that exceeds base or creator (rule 2)', () => {
    const creator = resolveRoleCapabilities({ baseRole: 'editor' })
    expect(
      validateCustomRole({
        baseRole: 'editor',
        capabilities: ['content.read'],
        creatorCapabilities: creator,
      }),
    ).toBeNull()
    expect(
      validateCustomRole({
        baseRole: 'editor',
        capabilities: ['members.remove'],
        creatorCapabilities: creator,
      }),
    ).toMatch(/not in the editor role/)
    expect(
      validateCustomRole({
        baseRole: 'admin',
        capabilities: ['members.remove'],
        creatorCapabilities: creator,
      }),
    ).toMatch(/exceeds the creator/)
    expect(
      validateCustomRole({
        baseRole: 'admin',
        capabilities: ['nope'],
        creatorCapabilities: creator,
      }),
    ).toMatch(/unknown capability/)
  })

  it('combines grants by highest grant minus denies (rule 5)', () => {
    const eff = effectiveCapabilities(
      [{ baseRole: 'viewer' }, { baseRole: 'commenter' }],
      ['content.comment'],
    )
    expect(eff).toContain('content.read')
    expect(eff).not.toContain('content.comment')
  })

  it('generates the screen checklist from the catalog (rule 3)', () => {
    const checklist = roleChecklist()
    const listed = checklist.flatMap((g) => g.items.map((i) => i.id))
    // Every capability a role can hold is on the screen; an allowlist-only one is not, because a
    // checkbox that cannot be saved would be a lie (rule 11), and an unlabelled one is not, because
    // the screen asks an admin to subtract powers by name (#2736).
    // `'label' in c` is the narrowing the union needs: the catalog is `as const`, so a member
    // declared without a label does not have the property at all, and reading it off the union is
    // TS2339. The presence of the label is the rule (see `CapabilityDef.label`), so the filter says
    // it in the same words the catalog does.
    expect(listed.sort()).toEqual(
      CAPABILITIES.filter((c) => !isAllowlistOnly(c.id) && 'label' in c && c.label)
        .map((c) => c.id)
        .sort(),
    )
    expect(listed).not.toContain('marketplace.moderate')
    for (const group of checklist)
      for (const item of group.items) expect(item.label.length).toBeGreaterThan(0)
  })

  it('explains a member’s effective capabilities in one place (rule 6)', () => {
    const explained = explainEffectiveCapabilities([{ baseRole: 'editor' }])
    expect(explained.find((e) => e.id === 'content.create')?.from).toEqual(['editor'])
    expect(explained.find((e) => e.id === 'danger.delete-workspace')).toBeUndefined()
  })

  it('plans a capability removal across stored custom roles (rule 4)', () => {
    const plan = planCapabilityRemoval({
      capability: 'content.delete',
      roles: [
        {
          id: 'r1',
          workspaceId: 'w1',
          name: 'A',
          baseRole: 'editor',
          capabilities: ['content.delete'],
        },
        {
          id: 'r2',
          workspaceId: 'w1',
          name: 'B',
          baseRole: 'viewer',
          capabilities: ['content.read'],
        },
      ],
    })
    expect(plan.map((p) => p.roleId)).toEqual(['r1'])
    expect(plan[0].audit.reason).toMatch(/removed from the product/)
  })

  it('decides custom role creation with name rules', () => {
    const creator = resolveRoleCapabilities({ baseRole: 'admin' })
    expect(
      decideCustomRoleCreate({
        name: 'Support',
        baseRole: 'editor',
        capabilities: ['content.read'],
        creatorCapabilities: creator,
        existingNames: [],
      }).ok,
    ).toBe(true)
    expect(
      decideCustomRoleCreate({
        name: 'admin',
        baseRole: 'editor',
        capabilities: ['content.read'],
        creatorCapabilities: creator,
        existingNames: [],
      }),
    ).toMatchObject({ ok: false })
    expect(
      decideCustomRoleCreate({
        name: 'Support',
        baseRole: 'editor',
        capabilities: ['content.read'],
        creatorCapabilities: creator,
        existingNames: ['support'],
      }),
    ).toMatchObject({ ok: false })
    expect(
      decideCustomRoleCreate({
        name: 'Empty',
        baseRole: 'editor',
        capabilities: [],
        creatorCapabilities: creator,
        existingNames: [],
      }),
    ).toMatchObject({ ok: false })
  })
})

// ─── Slugs (WCR-002) ────────────────────────────────────────────────────────

describe('slugs (WCR-002)', () => {
  it('derives from Latin names and asks for non-Latin ones (rule 1)', () => {
    expect(isLatinName('My Team 2026')).toBe(true)
    expect(deriveSlug('My Team 2026')).toBe('my-team-2026')
    expect(deriveSlug('  Spaces  and—dashes ')).toBe('spaces-and-dashes')
    expect(isLatinName('فريق العمل')).toBe(false)
    expect(deriveSlug('فريق العمل')).toBeNull()
  })

  it('validates shape and reserved words (rules 3 and 4)', () => {
    expect(validateSlug('ab')).toMatchObject({ ok: false })
    expect(validateSlug('a'.repeat(41))).toMatchObject({ ok: false })
    expect(validateSlug('-bad')).toMatchObject({ ok: false })
    expect(validateSlug('bad-')).toMatchObject({ ok: false })
    expect(validateSlug('Bad')).toMatchObject({ ok: false })
    expect(validateSlug('api')).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/reserved/),
    })
    expect(validateSlug('my-team')).toEqual({ ok: true, slug: 'my-team' })
  })

  it('allows the first change inside the window and refuses later ones (rule 5)', () => {
    const allowed = decideSlugChange({
      createdAt: '2026-01-01T00:00:00.000Z',
      priorChanges: 0,
      now: NOW,
    })
    expect(allowed.allowed).toBe(true)
    expect(allowed.redirectUntil).not.toBeNull()
    expect(
      decideSlugChange({ createdAt: '2026-01-01T00:00:00.000Z', priorChanges: 1, now: NOW })
        .allowed,
    ).toBe(false)
    expect(
      decideSlugChange({ createdAt: '2025-01-01T00:00:00.000Z', priorChanges: 0, now: NOW })
        .allowed,
    ).toBe(false)
  })
})

// ─── Defaults and creation (WCR-003, WCR-001) ───────────────────────────────

describe('first-run defaults (WCR-003)', () => {
  it('reads defaults from their owning tables (rule 1)', () => {
    const { defaults } = composeWorkspaceDefaults({ language: 'en' })
    const registry = Object.fromEntries(WORKSPACE_SETTINGS.map((s) => [s.key, s.default]))
    expect(defaults.retentionTrashDays).toBe(registry.retentionTrashDays)
    expect(defaults.retentionExportArchivesDays).toBe(registry.retentionExportArchivesDays)
    expect(defaults.planId).toBe('free')
  })

  it('follows the creator’s locale for language and week start (rules 2 and 3)', () => {
    const ar = composeWorkspaceDefaults({ language: 'ar-EG' })
    expect(ar.defaults.defaultLanguage).toBe('ar-EG')
    expect(ar.defaults.weekStart).toBe('saturday')
    expect(weekStartForLocale('en-US')).toBe('monday')
  })

  it('names the source of every default for the create screen (rule 6)', () => {
    const { defaults, sources } = composeWorkspaceDefaults({ language: 'en' })
    for (const key of Object.keys(defaults)) expect(sources[key], key).toBeTruthy()
  })
})

describe('workspace creation (WCR-001)', () => {
  it('plans a free-plan, owner-only creation and returns id/slug/role (rules 2 and 8)', () => {
    const plan = planWorkspaceCreation({
      name: 'My Team',
      creator: { id: 'u1', language: 'en' },
      now: NOW,
      recentCreationsByCreator: [],
    })
    expect(plan).toMatchObject({ ok: true, slug: 'my-team', ownerRole: 'owner' })
    if (plan.ok) expect(plan.defaults.planId).toBe('free')
    expect(workspaceCreatedResponse({ workspaceId: 'w1', slug: 'my-team' })).toEqual({
      workspaceId: 'w1',
      slug: 'my-team',
      role: 'owner',
    })
  })

  it('rate-limits creation per user (rule 6)', () => {
    const recentCreationsByCreator = Array.from({ length: 5 }, () => ({ createdAt: NOW }))
    const plan = planWorkspaceCreation({
      name: 'Another',
      creator: { id: 'u1', language: 'en' },
      now: NOW,
      recentCreationsByCreator,
    })
    expect(plan).toMatchObject({ ok: false })
    if (!plan.ok) expect(plan.reason).toMatch(/limited to 5 per 24 hours/)
  })

  it('asks for a slug when the name is not Latin (WCR-002 rule 1)', () => {
    const plan = planWorkspaceCreation({
      name: 'فريق العمل',
      creator: { id: 'u1', language: 'ar' },
      now: NOW,
      recentCreationsByCreator: [],
    })
    expect(plan).toMatchObject({ ok: false, needsSlug: true })
  })

  it('refuses reserved and invalid slugs before any write', () => {
    for (const slug of ['api', '-x', 'A'.repeat(41)]) {
      const plan = planWorkspaceCreation({
        name: 'x',
        slug,
        creator: { id: 'u1', language: 'en' },
        now: NOW,
        recentCreationsByCreator: [],
      })
      expect(plan.ok, slug).toBe(false)
    }
  })
})

// ─── Members (ADX-001) ──────────────────────────────────────────────────────

describe('member list and role changes (ADX-001)', () => {
  it('sorts by role then name (rule 8)', () => {
    const rows = [
      {
        ...member({ id: '1', displayName: 'Zed', role: 'viewer' }),
        countsAsSeat: false,
        pendingInvite: null,
      },
      {
        ...member({ id: '2', displayName: 'Ann', role: 'admin' }),
        countsAsSeat: true,
        pendingInvite: null,
      },
      {
        ...member({ id: '3', displayName: 'Bo', role: 'owner' }),
        countsAsSeat: true,
        pendingInvite: null,
      },
    ]
    expect(rows.sort(compareMembers).map((r) => r.id)).toEqual(['3', '2', '1'])
  })

  it('refuses changing your own role (rule 4)', () => {
    const m = member({ role: 'owner' })
    expect(
      decideRoleChange({ actor: m, target: m, newRole: 'admin', ownerCount: 2 }),
    ).toMatchObject({
      ok: false,
    })
  })

  it('lets an admin lower their own role only while another admin remains (PRM-105)', () => {
    const admin = member({ id: 'a', role: 'admin' })
    const ok = decideRoleChange({
      actor: admin,
      target: admin,
      newRole: 'editor',
      ownerCount: 1,
      otherAdminCount: 1,
    })
    expect(ok).toMatchObject({
      ok: true,
      audit: { action: 'member.self_demoted', self: true, oldRole: 'admin', newRole: 'editor' },
    })
    const last = decideRoleChange({ actor: admin, target: admin, newRole: 'editor', ownerCount: 1 })
    expect(last).toMatchObject({ ok: false })
    if (!last.ok) expect(last.reason).toMatch(/last admin/)
  })

  it('refuses self-promotion and an owner changing their own role (PRM-105)', () => {
    const admin = member({ id: 'a', role: 'admin' })
    expect(
      decideRoleChange({
        actor: admin,
        target: admin,
        newRole: 'owner',
        ownerCount: 1,
        otherAdminCount: 2,
      }),
    ).toMatchObject({ ok: false })
    const editor = member({ id: 'e', role: 'editor' })
    expect(
      decideRoleChange({ actor: editor, target: editor, newRole: 'admin', ownerCount: 1 }),
    ).toMatchObject({ ok: false })
  })

  it('refuses a change that strips the last owner, naming the fix (rule 6)', () => {
    const owner = member({ id: 'o', role: 'owner' })
    const admin = member({ id: 'a', role: 'admin' })
    const decision = decideRoleChange({
      actor: admin,
      target: owner,
      newRole: 'admin',
      ownerCount: 1,
    })
    expect(decision).toMatchObject({ ok: false })
    if (!decision.ok) expect(decision.reason).toMatch(/transfer ownership/)
  })

  it('allows a normal change and emits the audit payload (rules 5 and 10)', () => {
    const actor = member({ id: 'a', role: 'owner' })
    const target = member({ id: 't', role: 'editor' })
    const decision = decideRoleChange({ actor, target, newRole: 'viewer', ownerCount: 1 })
    expect(decision).toMatchObject({
      ok: true,
      audit: { action: 'member.role.changed', oldRole: 'editor', newRole: 'viewer' },
    })
  })
})

// ─── Removal (ADX-003) ──────────────────────────────────────────────────────

describe('member removal (ADX-003)', () => {
  it('refuses a missing branch: no default is preselected (rule 1)', () => {
    const decision = decideMemberRemoval({
      actor: member({ id: 'a', role: 'owner' }),
      target: member({ id: 't' }),
      branch: null,
      ownerCount: 1,
    })
    expect(decision).toMatchObject({ ok: false })
    if (!decision.ok) expect(decision.reason).toMatch(/choose what happens/)
    expect(REMOVAL_BRANCHES).toEqual(['transfer', 'archive', 'delete'])
  })

  it('requires a member recipient for transfer (rule 2)', () => {
    const base = {
      actor: member({ id: 'a', role: 'owner' }),
      target: member({ id: 't' }),
      ownerCount: 1,
    }
    expect(decideMemberRemoval({ ...base, branch: 'transfer' })).toMatchObject({ ok: false })
    expect(
      decideMemberRemoval({ ...base, branch: 'transfer', transferRecipientId: 't' }),
    ).toMatchObject({
      ok: false,
    })
    expect(
      decideMemberRemoval({
        ...base,
        branch: 'transfer',
        transferRecipientId: 'r',
        recipientIsMember: false,
      }),
    ).toMatchObject({ ok: false })
    expect(
      decideMemberRemoval({
        ...base,
        branch: 'transfer',
        transferRecipientId: 'r',
        recipientIsMember: true,
      }),
    ).toMatchObject({ ok: true, audit: { branch: 'transfer' } })
  })

  it('protects the last owner and completes for a member owning nothing (rule 10)', () => {
    const owner = member({ id: 'o', role: 'owner' })
    expect(
      decideMemberRemoval({
        actor: member({ id: 'a', role: 'admin' }),
        target: owner,
        branch: 'archive',
        ownerCount: 1,
      }),
    ).toMatchObject({ ok: false })
    expect(
      decideMemberRemoval({
        actor: member({ id: 'a', role: 'admin' }),
        target: member({ id: 't' }),
        branch: 'archive',
        ownerCount: 2,
      }),
    ).toMatchObject({ ok: true })
  })
})

// ─── Ownership (ADX-004) ────────────────────────────────────────────────────

describe('ownership transfer (ADX-004)', () => {
  const actor = member({ id: 'o', role: 'owner' })
  const target = member({ id: 't', role: 'admin' })

  it('transfers atomically with the audit naming both roles (rule 8)', () => {
    const decision = decideOwnershipTransfer({
      actor,
      target,
      oldOwnerNewRole: 'admin',
      activeMemberCount: 3,
    })
    expect(decision).toMatchObject({
      ok: true,
      audit: {
        action: 'workspace.owner.changed',
        oldOwner: { id: 'o' },
        newOwner: { id: 't' },
        oldOwnerNewRole: 'admin',
      },
    })
  })

  it('refuses an inactive target (rule 2) and a single-member workspace (rule 9)', () => {
    expect(
      decideOwnershipTransfer({
        actor,
        target: member({ id: 't', state: 'suspended' }),
        oldOwnerNewRole: 'admin',
        activeMemberCount: 3,
      }),
    ).toMatchObject({ ok: false })
    expect(
      decideOwnershipTransfer({ actor, target, oldOwnerNewRole: 'admin', activeMemberCount: 1 }),
    ).toMatchObject({ ok: false })
  })

  it('refuses an owner leave before transfer, with the pointer (rule 4)', () => {
    expect(refuseOwnerLeave(member({ role: 'owner' }), 1)).toMatch(/transfer ownership/)
    expect(refuseOwnerLeave(member({ role: 'owner' }), 2)).toBeNull()
    expect(refuseOwnerLeave(member({ role: 'admin' }), 1)).toBeNull()
  })
})

// ─── Settings (ADX-005) ─────────────────────────────────────────────────────

describe('workspace settings (ADX-005)', () => {
  it('gives every setting a type, a default and a stated effect (rule 1)', () => {
    for (const s of WORKSPACE_SETTINGS) {
      expect(s.type).toBeTruthy()
      expect(s.default).not.toBeUndefined()
      expect(s.effect.length, s.key).toBeGreaterThan(10)
    }
  })

  it('refuses invalid values with the field named (rule 10)', () => {
    expect(
      decideSettingWrite({
        key: 'weekStart',
        value: 'funday',
        currentValue: 'monday',
        planId: 'free',
      }),
    ).toMatchObject({
      allowed: false,
    })
    expect(
      decideSettingWrite({ key: 'retentionTrashDays', value: 0, currentValue: 90, planId: 'free' }),
    ).toMatchObject({ allowed: false })
    expect(
      decideSettingWrite({ key: 'nope', value: 1, currentValue: null, planId: 'free' }),
    ).toMatchObject({
      allowed: false,
    })
  })

  it('gates plan-locked settings with the reason named (rule 8)', () => {
    const decision = decideSettingWrite({
      key: 'retentionExportArchivesDays',
      value: 60,
      currentValue: 30,
      planId: 'free',
    })
    expect(decision).toMatchObject({ allowed: false })
    expect(decision.reason).toMatch(/pro plan/)
  })

  it('flags a retention shortening for confirmation, never a lengthening (rule 5)', () => {
    expect(
      decideSettingWrite({
        key: 'auditRetentionDays',
        value: 30,
        currentValue: 90,
        planId: 'free',
      }),
    ).toMatchObject({ allowed: true, needsConfirmation: true })
    expect(
      decideSettingWrite({
        key: 'auditRetentionDays',
        value: 200,
        currentValue: 90,
        planId: 'free',
      }),
    ).toMatchObject({ allowed: true, needsConfirmation: false })
  })

  it('refuses a period the deletion policy fixes, and names the policy (#3811)', () => {
    const decision = decideSettingWrite({
      key: 'retentionTrashDays',
      value: 90,
      currentValue: 30,
      planId: 'free',
    })
    expect(decision.allowed).toBe(false)
    expect(decision.reason).toMatch(/fixed at 30 days/)
    // The number a workspace reads is the one the purge and the restore window use, so the registry
    // cannot drift from the constant that does the work.
    expect(workspaceSettingDef('retentionTrashDays')?.default).toBe(TRASH_RETENTION_DAYS)
    expect(workspaceSettingDef('retentionTrashDays')?.fixedByPolicy).toBe(true)
  })

  it('lets a member’s own choice win over the workspace default (rule 3)', () => {
    expect(
      resolveWorkspaceSetting({ key: 'defaultLanguage', workspaceValue: 'ar', memberValue: 'en' }),
    ).toBe('en')
    expect(
      resolveWorkspaceSetting({
        key: 'defaultLanguage',
        workspaceValue: 'ar',
        memberValue: undefined,
      }),
    ).toBe('ar')
    expect(
      resolveWorkspaceSetting({
        key: 'defaultLanguage',
        workspaceValue: undefined,
        memberValue: undefined,
      }),
    ).toBe('en')
  })
})

// ─── Workspace delete (ADX-006, WCR-004) ────────────────────────────────────

describe('workspace delete (ADX-006)', () => {
  it('schedules only for an owner with the typed name (rules 1 and 2)', () => {
    expect(
      decideWorkspaceDeleteSchedule({
        actorIsOwner: false,
        typedName: 'Team',
        workspaceName: 'Team',
        now: NOW,
        alreadyScheduled: false,
      }),
    ).toMatchObject({ ok: false })
    expect(
      decideWorkspaceDeleteSchedule({
        actorIsOwner: true,
        typedName: 'team',
        workspaceName: 'Team',
        now: NOW,
        alreadyScheduled: false,
      }),
    ).toMatchObject({ ok: false })
    const ok = decideWorkspaceDeleteSchedule({
      actorIsOwner: true,
      typedName: 'Team',
      workspaceName: 'Team',
      now: NOW,
      alreadyScheduled: false,
    })
    expect(ok).toMatchObject({ ok: true })
    if (ok.ok) expect(Date.parse(ok.scheduledFor)).toBeGreaterThan(Date.parse(NOW))
  })

  it('runs the second step only after the date with a fresh confirmation (rule 4)', () => {
    const due = { scheduledFor: '2026-01-01T00:00:00.000Z', canceledAt: null, now: NOW }
    expect(
      decideWorkspaceDeleteConfirm({ ...due, actorIsOwner: true, freshConfirmation: true }),
    ).toMatchObject({
      ok: true,
    })
    const refused = decideWorkspaceDeleteConfirm({
      ...due,
      actorIsOwner: true,
      freshConfirmation: false,
    })
    expect(refused).toMatchObject({ ok: false })
    if (!refused.ok) expect(refused.reason).toMatch(/did not run/)
    expect(
      decideWorkspaceDeleteConfirm({
        ...due,
        scheduledFor: '2027-01-01T00:00:00.000Z',
        actorIsOwner: true,
        freshConfirmation: true,
      }),
    ).toMatchObject({ ok: false })
    expect(
      decideWorkspaceDeleteConfirm({
        ...due,
        canceledAt: NOW,
        actorIsOwner: true,
        freshConfirmation: true,
      }),
    ).toMatchObject({ ok: false })
  })
})

describe('empty workspace delete (WCR-004)', () => {
  const emptyCounts: WorkspaceEmptiness = {
    pages: 0,
    cards: 0,
    formResponses: 0,
    membersBeyondOwner: 0,
    uploads: 0,
    exportArchives: 0,
    everHadContent: false,
  }

  it('defines emptiness by the listed checks (rule 1)', () => {
    expect(isWorkspaceEmpty(emptyCounts)).toBe(true)
    expect(isWorkspaceEmpty({ ...emptyCounts, pages: 1 })).toBe(false)
    expect(isWorkspaceEmpty({ ...emptyCounts, membersBeyondOwner: 1 })).toBe(false)
  })

  it('treats a workspace that was ever non-empty as ineligible (rule 3)', () => {
    expect(isWorkspaceEmpty({ ...emptyCounts, everHadContent: true })).toBe(false)
    const decision = decideEmptyWorkspaceDelete({
      actorIsOwner: true,
      typedName: 'Team',
      workspaceName: 'Team',
      counts: { ...emptyCounts, everHadContent: true },
    })
    expect(decision).toMatchObject({ ok: false })
    if (!decision.ok) expect(decision.reason).toMatch(/scheduled delete/)
  })

  it('frees the slug immediately on the one-step path (rule 5)', () => {
    expect(
      decideEmptyWorkspaceDelete({
        actorIsOwner: true,
        typedName: 'Team',
        workspaceName: 'Team',
        counts: emptyCounts,
      }),
    ).toMatchObject({ ok: true, freesSlugImmediately: true })
  })
})

// ─── Invites (INV-001/002/003) ──────────────────────────────────────────────

describe('invites (INV-001)', () => {
  it('masks addresses for the wrong-account refusal (rule 3)', () => {
    expect(maskAddress('jane@example.com')).toBe('j***@e***.com')
    expect(maskAddress('a@b.co')).toBe('a***@b***.co')
  })

  it('refuses owner invites and already-member invites with the specific reason (rules 5 and 6)', () => {
    expect(
      decideInviteCreate({
        email: 'x@y.com',
        role: 'owner',
        now: NOW,
        existingMember: null,
        pendingInvite: false,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/owner cannot be invited/) })
    expect(
      decideInviteCreate({
        email: 'x@y.com',
        role: 'editor',
        now: NOW,
        existingMember: { state: 'active' },
        pendingInvite: false,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/already a member/) })
    expect(
      decideInviteCreate({
        email: 'x@y.com',
        role: 'editor',
        now: NOW,
        existingMember: null,
        pendingInvite: true,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/already pending/) })
  })

  it('bounds the expiry and never silently renews (rule 4)', () => {
    const ok = decideInviteCreate({
      email: 'x@y.com',
      role: 'editor',
      now: NOW,
      existingMember: null,
      pendingInvite: false,
    })
    expect(ok).toMatchObject({ ok: true })
    if (ok.ok) {
      const days = (Date.parse(ok.expiresAt) - Date.parse(NOW)) / 86400000
      expect(days).toBe(INVITE_DEFAULT_EXPIRY_DAYS)
    }
    expect(
      decideInviteCreate({
        email: 'x@y.com',
        role: 'editor',
        expiryDays: 31,
        now: NOW,
        existingMember: null,
        pendingInvite: false,
      }),
    ).toMatchObject({ ok: false })
  })

  it('uses the lhi. token prefix so a leak grep has one pattern (rule 8)', () => {
    expect(INVITE_TOKEN_PREFIX).toBe('lhi.')
    expect(INVITE_TOKEN_PREFIX).not.toBe('lh2.')
  })
})

describe('invite resend and revoke (PRM-022, PRM-024)', () => {
  it('allows a resend at most twice, an hour apart (PRM-022 rule 3, PRM-024 rule 2)', () => {
    expect(
      decideInviteResend({
        resendCount: INVITE_MAX_RESENDS_PER_INVITE,
        resendsTodayInWorkspace: 0,
        now: NOW,
        lastSentAt: null,
        revokedAt: null,
        acceptedAt: null,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/maximum of 2/) })
    expect(
      decideInviteResend({
        resendCount: 0,
        resendsTodayInWorkspace: 20,
        now: NOW,
        lastSentAt: null,
        revokedAt: null,
        acceptedAt: null,
      }),
    ).toMatchObject({ ok: false })
    // Within the hour the same invite cannot be resent, even under the counts.
    expect(
      decideInviteResend({
        resendCount: 0,
        resendsTodayInWorkspace: 0,
        now: NOW,
        lastSentAt: NOW,
        revokedAt: null,
        acceptedAt: null,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/less than 60 minutes/) })
  })

  it('keeps the expiry from the first send on a resend (PRM-024 rule 1)', () => {
    const decision = decideInviteResend({
      resendCount: 0,
      resendsTodayInWorkspace: 0,
      now: NOW,
      lastSentAt: null,
      revokedAt: null,
      acceptedAt: null,
    })
    expect(decision).toMatchObject({ ok: true })
    // No new expiry comes back: the resend sends the same token and the clock
    // keeps running from the first send.
    if (decision.ok) expect('newExpiresAt' in decision).toBe(false)
  })

  it('revokes once, frees the seat, and never touches an accepted invite (rules 3, 4 and 5)', () => {
    expect(decideInviteRevoke({ revokedAt: null, acceptedAt: null })).toMatchObject({
      ok: true,
      freesSeatImmediately: true,
    })
    expect(decideInviteRevoke({ revokedAt: NOW, acceptedAt: null })).toMatchObject({ ok: false })
    const accepted = decideInviteRevoke({ revokedAt: null, acceptedAt: NOW })
    expect(accepted).toMatchObject({ ok: false })
    if (!accepted.ok) expect(accepted.reason).toMatch(/member removal/)
  })
})

describe('invite acceptance (INV-002)', () => {
  it('joins an existing account without a second one (rule 2)', () => {
    const decision = decideInviteAccept({
      invite: invite(),
      signedInEmail: 'new@example.com',
      now: NOW,
      alreadyMemberUnderAnotherAddress: false,
    })
    expect(decision).toMatchObject({
      ok: true,
      outcome: 'joined-existing-account',
      audit: { action: 'member.joined' },
    })
  })

  it('joins a new account with the invited address verified by the invite (rules 3 and 4)', () => {
    const decision = decideInviteAccept({
      invite: invite(),
      signedInEmail: null,
      now: NOW,
      alreadyMemberUnderAnotherAddress: false,
    })
    expect(decision).toMatchObject({ ok: true, outcome: 'joined-new-account' })
  })

  it('grants nothing to a different address on a used invite and says who joined (INV-001 rule 2)', () => {
    const decision = decideInviteAccept({
      invite: invite({ acceptedAt: NOW, acceptedBy: 'first@example.com' }),
      signedInEmail: 'stranger@example.com',
      now: NOW,
      alreadyMemberUnderAnotherAddress: false,
    })
    expect(decision).toMatchObject({ ok: false, alreadyJoinedBy: 'first@example.com' })
  })

  it('lets the same account accept twice and returns the same grant (PRM-021 rule 5)', () => {
    const decision = decideInviteAccept({
      invite: invite({
        acceptedAt: NOW,
        acceptedBy: 'new@example.com',
        acceptedByActorId: 'actor-1',
      }),
      signedInEmail: 'new@example.com',
      callerActorId: 'actor-1',
      now: NOW,
      alreadyMemberUnderAnotherAddress: false,
    })
    expect(decision).toMatchObject({ ok: true, outcome: 'already-accepted', audit: null })
  })

  it('refuses another account on a used invite even when it sends the invited address (#7844)', () => {
    const decision = decideInviteAccept({
      invite: invite({
        acceptedAt: NOW,
        acceptedBy: 'new@example.com',
        acceptedByActorId: 'actor-1',
      }),
      // The address in the body is the invited one. It is not what decides: the account is, because
      // the account is what the route issues a member session for.
      signedInEmail: 'new@example.com',
      callerActorId: 'actor-2',
      now: NOW,
      alreadyMemberUnderAnotherAddress: false,
    })
    expect(decision).toMatchObject({ ok: false, alreadyJoinedBy: 'new@example.com' })
  })

  it('refuses a different signed-in address with the invited one masked (INV-001 rule 3)', () => {
    const decision = decideInviteAccept({
      invite: invite(),
      signedInEmail: 'other@example.com',
      now: NOW,
      alreadyMemberUnderAnotherAddress: false,
    })
    expect(decision).toMatchObject({ ok: false })
    if (!decision.ok) {
      expect(decision.reason).toContain('n***@e***.com')
      expect(decision.reason).not.toContain('new@example.com')
    }
  })

  it('creates nothing when the workspace was deleted meanwhile (rule 7)', () => {
    expect(
      decideInviteAccept({
        invite: invite({ workspaceDeleted: true }),
        signedInEmail: null,
        now: NOW,
        alreadyMemberUnderAnotherAddress: false,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/no longer exists/) })
  })

  it('refuses a second membership under another address (rule 8)', () => {
    expect(
      decideInviteAccept({
        invite: invite(),
        signedInEmail: 'new@example.com',
        now: NOW,
        alreadyMemberUnderAnotherAddress: true,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/already a member/) })
  })

  it('pauses the expiry while the sign-up form is open (rule 3)', () => {
    const soon = invite({ expiresAt: '2026-01-10T12:30:00.000Z' })
    expect(Date.parse(planSignupExpiryPause(soon, NOW))).toBeGreaterThan(Date.parse(soon.expiresAt))
    const later = invite({ expiresAt: '2026-01-20T00:00:00.000Z' })
    expect(planSignupExpiryPause(later, NOW)).toBe(later.expiresAt)
  })

  it('previews workspace, role and inviter before committing (rule 1)', () => {
    expect(inviteAcceptPreview(invite())).toEqual({
      workspaceName: 'Team',
      role: 'editor',
      inviterName: 'Owner',
      expiresAt: '2026-01-17T12:00:00.000Z',
    })
  })
})

// ─── Domain join (INV-004) ──────────────────────────────────────────────────

describe('domain join (INV-004)', () => {
  const domain = {
    domain: 'team.com',
    joinEnabled: true,
    verifiedAt: '2026-01-01T00:00:00.000Z',
    verificationOk: true,
    defaultRole: 'editor',
  }

  it('refuses public email domains with the reason (rule 3)', () => {
    for (const d of PUBLIC_EMAIL_DOMAINS) {
      expect(decideDomainRegister(d), d).toMatchObject({ ok: false })
    }
    expect(decideDomainRegister('team.com')).toMatchObject({ ok: true })
    expect(decideDomainRegister('not a domain')).toMatchObject({ ok: false })
  })

  it('cannot turn on unverified, and never grants owner (rules 1 and 2)', () => {
    expect(
      decideJoinSwitch({ enable: true, verifiedAt: null, defaultRole: 'editor' }),
    ).toMatchObject({ ok: false })
    expect(decideJoinSwitch({ enable: true, verifiedAt: NOW, defaultRole: 'owner' })).toMatchObject(
      { ok: false },
    )
    expect(
      decideJoinSwitch({ enable: true, verifiedAt: NOW, defaultRole: 'editor' }),
    ).toMatchObject({ ok: true })
    expect(decideJoinSwitch({ enable: false, verifiedAt: null })).toMatchObject({
      ok: true,
      audit: { action: 'domain.join_disabled' },
    })
  })

  it('stops a join at the seat limit with a stated reason (rule 5)', () => {
    const decision = decideDomainJoin({
      email: 'p@team.com',
      domain,
      confirmedByJoiner: true,
      seatsUsed: 5,
      seatLimit: 5,
      alreadyMember: false,
    })
    expect(decision).toMatchObject({ ok: false })
    if (!decision.ok) expect(decision.reason).toMatch(/seat limit of 5/)
  })

  it('is never silent: the joiner confirms the role (rule 4)', () => {
    expect(
      decideDomainJoin({
        email: 'p@team.com',
        domain,
        confirmedByJoiner: false,
        seatsUsed: 0,
        seatLimit: null,
        alreadyMember: false,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/confirm the join/) })
    expect(
      decideDomainJoin({
        email: 'p@team.com',
        domain,
        confirmedByJoiner: true,
        seatsUsed: 0,
        seatLimit: null,
        alreadyMember: false,
      }),
    ).toMatchObject({ ok: true, role: 'editor', audit: { via: 'domain' } })
  })

  it('pauses joins when the domain stops verifying (rule 8)', () => {
    expect(
      decideDomainJoin({
        email: 'p@team.com',
        domain: { ...domain, verificationOk: false },
        confirmedByJoiner: true,
        seatsUsed: 0,
        seatLimit: null,
        alreadyMember: false,
      }),
    ).toMatchObject({ ok: false, reason: expect.stringMatching(/paused/) })
  })
})

// ─── Audit (ADX-001 rule 10) ────────────────────────────────────────────────

describe('workspace audit (ADX-001 rule 10)', () => {
  it('records actor, target and old/new values', () => {
    const entry = auditEntry({
      workspaceId: 'w1',
      actor: 'm1',
      action: 'workspace.settings.changed',
      target: 'weekStart',
      oldValue: 'monday',
      newValue: 'sunday',
      at: NOW,
    })
    expect(entry).toEqual({
      workspaceId: 'w1',
      actor: 'm1',
      action: 'workspace.settings.changed',
      target: 'weekStart',
      oldValue: 'monday',
      newValue: 'sunday',
      at: NOW,
    })
  })
})
