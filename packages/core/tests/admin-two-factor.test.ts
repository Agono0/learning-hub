import { describe, expect, it } from 'vitest'
import {
  TWO_FACTOR_GRACE_DAYS_OPTIONS,
  completeReset,
  graceRow,
  noFactorRoute,
  recoveryPaths,
  requestFactorReset,
  requirementOffAudit,
  requirementSwitch,
  signInGate,
  voidResetBySignIn,
} from '../src/admin/two-factor'

const base = {
  actorRole: 'owner',
  actorId: 'owner-1',
  actorHasFactor: true,
  graceDays: 14,
  setupLink: '/account/security/2fa',
  at: '2026-06-01T09:00:00Z',
}

describe('requiring two-factor sign-in (TWN-001 to TWN-003)', () => {
  it('refuses to turn the requirement on when the owner has no factor, and links setup', () => {
    const refused = requirementSwitch({ ...base, actorHasFactor: false })
    expect(refused.ok).toBe(false)
    if (refused.ok) throw new Error('expected a refusal')
    expect(refused.reason).toContain('Turn on your own second factor first')
    expect(refused.setupLink).toBe('/account/security/2fa')
  })

  it('is owner-only and takes a grace period from the stated set', () => {
    const refused = requirementSwitch({ ...base, actorRole: 'admin' })
    expect(refused.ok).toBe(false)
    const accepted = requirementSwitch(base)
    expect(accepted.ok).toBe(true)
    if (!accepted.ok) throw new Error('expected success')
    expect(accepted.graceDays).toBe(14)
    expect(accepted.audit.action).toBe('workspace.2fa.required')
    const odd = requirementSwitch({ ...base, graceDays: 45 })
    expect(odd.ok).toBe(false)
    expect(TWO_FACTOR_GRACE_DAYS_OPTIONS).toContain(14)
  })

  it('shows the gap and the end date during the grace period', () => {
    const row = graceRow({ membersWithoutFactor: 3, graceEndsAt: '2026-06-15' })
    expect(row.membersWithoutFactor).toBe(3)
    expect(row.line).toContain('3 members still without a second factor')
    expect(row.line).toContain('2026-06-15')
  })

  it('audits turning the requirement off as its own event', () => {
    const audit = requirementOffAudit({ actorId: 'owner-1', at: '2026-07-01T09:00:00Z' })
    expect(audit.action).toBe('workspace.2fa.unrequired')
    expect(audit.line).toContain('lowering the bar')
  })

  it('prompts during grace with the workspace named and the days left, and gates only after it', () => {
    const during = signInGate({
      workspaceName: 'Nile Study',
      requirementOn: true,
      graceEndsAt: '2026-06-15T00:00:00Z',
      memberHasFactor: false,
      now: '2026-06-05T00:00:00Z',
    })
    expect(during.gated).toBe(false)
    expect(during.dismissible).toBe(true)
    expect(during.daysLeft).toBe(10)
    expect(during.prompt).toContain('Nile Study requires a second factor')
    expect(during.prompt).toContain('10 days')

    const after = signInGate({
      workspaceName: 'Nile Study',
      requirementOn: true,
      graceEndsAt: '2026-06-15T00:00:00Z',
      memberHasFactor: false,
      now: '2026-06-16T00:00:00Z',
    })
    expect(after.gated).toBe(true)
    expect(after.dismissible).toBe(false)
    expect(after.otherWorkspacesReachable).toBe(true)
    expect(after.noDataRiskLine).toContain('never what exists')
  })

  it('lets a member with a factor straight through', () => {
    const gate = signInGate({
      workspaceName: 'Nile Study',
      requirementOn: true,
      graceEndsAt: '2026-06-15T00:00:00Z',
      memberHasFactor: true,
      now: '2026-07-01T00:00:00Z',
    })
    expect(gate.gated).toBe(false)
    expect(gate.prompt).toBeNull()
  })

  it('names a route to the owner for a member with no usable factor type', () => {
    expect(noFactorRoute().action).toContain('Ask the workspace owner')
    expect(noFactorRoute().ownerSees).toContain('accessibility')
  })

  it('starts a reset with a stated wait, two notifications and audit rows', () => {
    const reset = requestFactorReset({
      requestedAt: '2026-06-01T00:00:00Z',
      waitHours: 48,
      workspaceName: 'Nile Study',
    })
    expect(reset.completesAt).toBe('2026-06-03T00:00:00.000Z')
    expect(reset.notifications).toHaveLength(2)
    expect(reset.notifications[0]).toContain('has started')
    expect(reset.notifications[1]).toContain('is complete')
    expect(reset.audited).toContain('requested')
    expect(reset.audited).toContain('completed')
  })

  it('voids a reset when the member signs in with the factor mid-wait, and tells the owner', () => {
    const voided = voidResetBySignIn({ workspaceName: 'Nile Study' })
    expect(voided.voided).toBe(true)
    expect(voided.ownerNotified).toBe(true)
    expect(voided.line).toContain('cancelled the reset')
  })

  it('puts recovery codes first, keeps break-glass separate, and removes rather than reveals', () => {
    const paths = recoveryPaths()
    expect(paths[0].path).toBe('Your recovery codes')
    expect(paths[1].detail).toContain('never shows it')
    expect(paths[2].path).toBe('Break-glass access')
    expect(paths[2].detail).toContain('not the everyday path')
    expect(completeReset()).toEqual({
      factorRemoved: true,
      mustSetNewFactor: true,
      revealed: false,
    })
  })
})
