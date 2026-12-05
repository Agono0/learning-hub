import { describe, expect, it } from 'vitest'
import {
  DEFAULT_POLICY_STATE,
  POLICY_SWITCHES,
  decidePolicyAct,
  decidePolicyChange,
  parsePolicyState,
  policyRefusalText,
  switchForAct,
} from '../src/workspace/policy-switches'
import {
  END_DATE_WARNING_DAYS,
  decideSetEndDate,
  lapseEffect,
  lapseWarnings,
  membersDueToLapse,
  membersToWarn,
} from '../src/workspace/membership-end-date'
import {
  decideWorkspaceMute,
  isOwnerCriticalKind,
  isSecurityKind,
  mutableKinds,
  muteSwitchNote,
  shouldDeliverWorkspaceNotification,
} from '../src/notification-center/workspace-mute'
import { decidePause, decideResume } from '../src/billing/pause'
import {
  PAUSE_UNSUPPORTED_NOTE,
  failedResumeEffect,
  pauseOffer,
  resumeReminderDue,
} from '../src/billing/pause-subscription'

describe('workspace policy switches (WPS-001)', () => {
  it('starts with all three on, each named by what it stops', () => {
    expect(DEFAULT_POLICY_STATE).toEqual({ publishing: true, export: true, duplication: true })
    expect(POLICY_SWITCHES.export.settingKey).toBe('policyExport')
    expect(POLICY_SWITCHES.publishing.label).toMatch(/publicly/)
    expect(POLICY_SWITCHES.duplication.keepsWorking).toMatch(/inside this workspace/)
  })

  it('refuses the new act with the policy named', () => {
    const d = decidePolicyAct({
      act: 'publish',
      policies: { ...DEFAULT_POLICY_STATE, publishing: false },
      roleAllows: true,
    })
    expect(d).toEqual({
      allowed: false,
      blame: 'policy',
      governedBy: 'publishing',
      reason: "this workspace's owner has turned off public publishing",
    })
    expect(policyRefusalText('export')).toMatch(/turned off exporting/)
  })

  it('never refuses personal export or duplication inside the workspace', () => {
    const off = { publishing: false, export: false, duplication: false }
    expect(decidePolicyAct({ act: 'export-personal', policies: off, roleAllows: true })).toEqual({
      allowed: true,
      governedBy: null,
    })
    expect(
      decidePolicyAct({ act: 'duplicate-within', policies: off, roleAllows: true }).allowed,
    ).toBe(true)
    expect(
      decidePolicyAct({ act: 'export-workspace', policies: off, roleAllows: true }).allowed,
    ).toBe(false)
    expect(switchForAct('duplicate-out')).toBe('duplication')
  })

  it('blames the role, never the policy, when the role is what binds', () => {
    const d = decidePolicyAct({
      act: 'publish',
      policies: { ...DEFAULT_POLICY_STATE, publishing: false },
      roleAllows: false,
    })
    expect(d.allowed).toBe(false)
    expect(d.allowed === false && d.blame).toBe('role')
    expect(d.allowed === false && d.reason).toMatch(/your role/)
  })

  it('audits a flip with the old and new state, mails nobody, rewrites nothing', () => {
    const d = decidePolicyChange({
      actorIsOwner: true,
      actorId: 'u1',
      switchKey: 'export',
      current: DEFAULT_POLICY_STATE,
      next: false,
    })
    expect(d).toMatchObject({
      ok: true,
      audit: { action: 'policy.changed', switchKey: 'export', from: true, to: false },
      notifiesMembers: false,
      rewritesExisting: false,
    })
    expect(
      decidePolicyChange({
        actorIsOwner: false,
        actorId: 'u2',
        switchKey: 'export',
        current: DEFAULT_POLICY_STATE,
        next: false,
      }).ok,
    ).toBe(false)
    expect(
      decidePolicyChange({
        actorIsOwner: true,
        actorId: 'u1',
        switchKey: 'export',
        current: DEFAULT_POLICY_STATE,
        next: true,
      }).ok,
    ).toBe(false)
  })

  it('hardens a stored policy row to on', () => {
    expect(parsePolicyState(null)).toEqual(DEFAULT_POLICY_STATE)
    expect(parsePolicyState({ export: false, publishing: null })).toEqual({
      publishing: true,
      export: false,
      duplication: true,
    })
  })
})

describe('membership with an end date (MXP-001)', () => {
  it('sets a future date and schedules the warning pair', () => {
    const d = decideSetEndDate({
      actorIsOwner: true,
      targetIsOwner: false,
      ownerCount: 2,
      targetEndsAt: null,
      nextEndsAt: '2026-07-01',
      today: '2026-06-01',
    })
    expect(d.ok).toBe(true)
    expect(d.ok && d.change).toBe('set')
    expect(d.ok && d.warnings.memberOn).toBe('2026-06-24')
    expect(d.ok && d.warnings.ownerOn).toBe(d.ok && d.warnings.memberOn)
    expect(d.ok && d.warnsMember).toBe(false)
    expect(END_DATE_WARNING_DAYS).toBe(7)
  })

  it('extends quietly and shortening warns the member', () => {
    const base = {
      actorIsOwner: true,
      targetIsOwner: false,
      ownerCount: 2,
      today: '2026-06-01',
    }
    const ext = decideSetEndDate({ ...base, targetEndsAt: '2026-07-01', nextEndsAt: '2026-09-01' })
    expect(ext.ok && ext.change).toBe('extended')
    expect(ext.ok && ext.warnsMember).toBe(false)
    const cut = decideSetEndDate({ ...base, targetEndsAt: '2026-09-01', nextEndsAt: '2026-06-20' })
    expect(cut.ok && cut.change).toBe('shortened')
    expect(cut.ok && cut.warnsMember).toBe(true)
    expect(cut.ok && cut.audit.from).toBe('2026-09-01')
  })

  it('refuses a past date, a bad day key, the last owner and a non-owner', () => {
    const base = {
      actorIsOwner: true,
      targetIsOwner: false,
      ownerCount: 2,
      targetEndsAt: null,
      today: '2026-06-01',
    }
    expect(decideSetEndDate({ ...base, nextEndsAt: '2026-06-01' }).ok).toBe(false)
    expect(decideSetEndDate({ ...base, nextEndsAt: '01/07/2026' }).ok).toBe(false)
    expect(decideSetEndDate({ ...base, nextEndsAt: null }).ok).toBe(false)
    const lastOwner = decideSetEndDate({
      ...base,
      targetIsOwner: true,
      ownerCount: 1,
      nextEndsAt: '2026-07-01',
    })
    expect(lastOwner.ok === false && lastOwner.reason).toMatch(/last owner/)
    expect(decideSetEndDate({ ...base, actorIsOwner: false, nextEndsAt: '2026-07-01' }).ok).toBe(
      false,
    )
  })

  it('warns today rather than late when the date is inside the window', () => {
    const w = lapseWarnings({ endsAt: '2026-06-03', today: '2026-06-01' })
    expect(w.memberOn).toBe('2026-06-01')
    expect(w.ownerOn).toBe('2026-06-01')
  })

  it('lapses exactly like a removal, with the date as the cause', () => {
    const e = lapseEffect()
    expect(e).toMatchObject({
      keepsWork: true,
      workRule: 'adx-003-removal',
      tokensRevoked: true,
      audit: { action: 'member.lapsed', cause: 'end-date' },
      rejoin: 'new-invite',
      requiresAnActor: false,
    })
    expect(
      membersDueToLapse(
        [
          { id: 'm1', endsAt: '2026-06-01' },
          { id: 'm2', endsAt: '2026-08-01' },
          { id: 'm3', endsAt: null },
        ],
        '2026-06-02',
      ),
    ).toEqual(['m1'])
    const warns = membersToWarn([{ id: 'm2', endsAt: '2026-06-08' }], '2026-06-01')
    expect(warns).toEqual([
      { id: 'm2', endsAt: '2026-06-08', forWhom: 'member' },
      { id: 'm2', endsAt: '2026-06-08', forWhom: 'owner' },
    ])
  })
})

describe('muting a workspace (PWM-001)', () => {
  it('silences routine kinds and lets the security kinds through', () => {
    const base = { muted: true, isOwner: false, categoryEnabled: true }
    expect(shouldDeliverWorkspaceNotification({ ...base, kind: 'response_digest' })).toEqual({
      deliver: false,
      reason: 'workspace-muted',
    })
    for (const kind of [
      'access_revoked',
      'role_changed',
      'new_device_signin',
      'own_lapse_warning',
    ] as const) {
      expect(shouldDeliverWorkspaceNotification({ ...base, kind })).toEqual({
        deliver: true,
        passedBy: 'security',
      })
      expect(isSecurityKind(kind)).toBe(true)
    }
  })

  it('keeps the owner’s billing and plan warnings out of the mute', () => {
    expect(
      shouldDeliverWorkspaceNotification({
        kind: 'plan_warning',
        muted: true,
        isOwner: true,
        categoryEnabled: true,
      }),
    ).toEqual({ deliver: true, passedBy: 'owner-critical' })
    expect(isOwnerCriticalKind('billing')).toBe(true)
    expect(muteSwitchNote({ isOwner: true })).toMatch(/Billing and plan warnings always arrive/)
    expect(muteSwitchNote({ isOwner: false })).toMatch(/security notices always arrive/)
    expect(mutableKinds()).not.toContain('billing')
  })

  it('is self-only, instant and unlogged, and leaves category settings alone', () => {
    const d = decideWorkspaceMute({
      actorId: 'u1',
      subjectUserId: 'u1',
      workspaceId: 'w1',
      muted: true,
    })
    expect(d).toMatchObject({
      ok: true,
      audit: false,
      notifiesAnyone: false,
      row: { workspaceId: 'w1', userId: 'u1', muted: true },
      leavesCategoryPrefsAlone: true,
    })
    expect(
      decideWorkspaceMute({ actorId: 'u2', subjectUserId: 'u1', workspaceId: 'w1', muted: true })
        .ok,
    ).toBe(false)
    expect(
      decideWorkspaceMute({ actorId: 'u1', subjectUserId: 'u1', workspaceId: ' ', muted: true }).ok,
    ).toBe(false)
  })

  it('never overrides a category the member turned off', () => {
    expect(
      shouldDeliverWorkspaceNotification({
        kind: 'access_revoked',
        muted: false,
        isOwner: false,
        categoryEnabled: false,
      }),
    ).toEqual({ deliver: false, reason: 'category-off' })
  })
})

describe('pausing a subscription (SPA-001)', () => {
  const base = {
    actorIsOwner: true,
    reauthenticated: true,
    nextChargeAt: '2026-06-01T00:00:00.000Z',
    period: 'month' as const,
    periods: 1,
    alreadyPaused: false,
    providerSupportsPause: true,
    providerMaxPauseDays: 90,
    now: '2026-06-01T00:00:00.000Z',
  }

  it('offers no control when the provider has no pause', () => {
    expect(pauseOffer({ providerSupportsPause: false })).toEqual({
      offerControl: false,
      note: PAUSE_UNSUPPORTED_NOTE,
    })
    const d = decidePause({ ...base, providerSupportsPause: false })
    expect(d.allowed).toBe(true)
    expect(d.allowed && d.mechanism).toBe('app-skips-the-charge')
  })

  it('pauses as a stated downgrade: free limits, nothing deleted, retention untouched', () => {
    const d = decidePause(base)
    expect(d.allowed).toBe(true)
    expect(d.allowed && d).toMatchObject({
      resumeAt: '2026-07-01T00:00:00.000Z',
      limitsWhilePaused: 'free',
      deletesStoredOrPublished: false,
      refusesNewOverLimitWrites: true,
      retentionKeepsOwnSchedule: true,
      reminderOn: '2026-06-28',
    })
    expect(d.allowed && d.retentionLine).toMatch(/retention schedule/)
  })

  it('never outruns the provider’s own maximum', () => {
    const d = decidePause({ ...base, providerMaxPauseDays: 14 })
    expect(d.allowed).toBe(false)
    expect(!d.allowed && d.reason).toMatch(/at most 14 days/)
    expect(decidePause({ ...base, providerMaxPauseDays: 0 }).allowed).toBe(false)
    expect(decidePause({ ...base, providerMaxPauseDays: 31 }).allowed).toBe(true)
  })

  it('reminds the billing contact before the resume, once inside the window', () => {
    expect(
      resumeReminderDue({ resumeOn: '2026-07-01', today: '2026-06-01', resumesAmountMinor: 1900 })
        .due,
    ).toBe(false)
    const r = resumeReminderDue({
      resumeOn: '2026-07-01',
      today: '2026-06-28',
      resumesAmountMinor: 1900,
    })
    expect(r.due).toBe(true)
    expect(r.lines[0]).toMatch(/resumes on 2026-07-01/)
    expect(
      resumeReminderDue({ resumeOn: '2026-07-01', today: '2026-07-01', resumesAmountMinor: 1900 })
        .due,
    ).toBe(false)
  })

  it('resumes early in one action and states the proration', () => {
    expect(
      decideResume({
        now: '2026-06-10T00:00:00.000Z',
        resumeAt: '2026-07-01T00:00:00.000Z',
        early: { actorIsOwner: true, reauthenticated: true },
        providerProrates: true,
      }),
    ).toMatchObject({ resume: true, kind: 'early', prorated: true, audited: true })
    expect(
      decideResume({
        now: '2026-06-10T00:00:00.000Z',
        resumeAt: '2026-07-01T00:00:00.000Z',
        early: { actorIsOwner: true, reauthenticated: true },
      }),
    ).toMatchObject({ resume: true, prorated: false })
    expect(
      decideResume({
        now: '2026-06-10T00:00:00.000Z',
        resumeAt: '2026-07-01T00:00:00.000Z',
      }).resume,
    ).toBe(false)
  })

  it('a failed resume payment locks nobody out of their own data', () => {
    expect(failedResumeEffect()).toEqual({
      locksOwnData: false,
      limits: 'free',
      retryAllowed: true,
      dunningStarts: true,
    })
  })
})
