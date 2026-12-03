/**
 * The security surface's behaviour, end to end through the write path it uses.
 *
 * These are not the rule tests again: `admin-ip-allowlist`, `admin-password-policy`,
 * `admin-two-factor` and `workspace-security-settings` already pin the rules. What is pinned here is
 * that the screen's decisions and the settings registry agree: a value the panel builds is a value
 * the write path accepts, a refusal the panel shows is the refusal the write path would give, and
 * what the screen reads back is what the rule says about it.
 */
import { describe, expect, it } from 'vitest'
import { decideSettingWrite } from '../src/workspace/settings'
import {
  addressInCidr,
  allowListBoundary,
  decideAddEntry,
  decideRequest,
  type AllowListEntry,
} from '../src/workspace/ip-allow-list'
import {
  PASSWORD_POLICY_RULES,
  checkPassword,
  decidePasswordPolicy,
  policyScreenNotes,
  type PasswordPolicy,
} from '../src/workspace/password-policy'
import {
  TWO_FACTOR_GRACE_DAYS,
  decideTwoFactorOff,
  lostFactorPath,
  requireTwoFactor,
  twoFactorStatus,
} from '../src/workspace/two-factor-requirement'

const owner = { actorIsOwner: true, actorId: 'm-owner' }
const free = { planId: 'free' }
/** The allow-list is a pro-plan setting (ADX-005 rule 8), so its writes are checked on that plan. */
const pro = { planId: 'pro' }

describe('the allow-list screen (IPW-001 to IPW-003)', () => {
  it('adds a labelled network and the write path accepts exactly what the rule returned', () => {
    const decision = decideAddEntry({
      ...owner,
      cidr: '203.0.113.0/24',
      label: 'Cairo office',
      existing: [],
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    const stored = { entries: [decision.entry] }
    expect(
      decideSettingWrite({
        key: 'security.ipAllowlist',
        value: stored,
        currentValue: null,
        ...pro,
      }),
    ).toEqual({ allowed: true, reason: null, needsConfirmation: false })
    // On the free plan the same entry is refused for the plan, not for its shape.
    expect(
      decideSettingWrite({
        key: 'security.ipAllowlist',
        value: stored,
        currentValue: null,
        ...free,
      }).reason,
    ).toContain('pro plan')
    expect(decision.audit.action).toBe('workspace.ip_allow_list.changed')
    expect(decision.gatesWorkspaceDataOnly).toBe(true)
  })

  it('refuses a network with no label, and the registry refuses the same entry', () => {
    const decision = decideAddEntry({
      ...owner,
      cidr: '203.0.113.0/24',
      label: '   ',
      existing: [],
    })
    expect(decision.ok).toBe(false)
    if (decision.ok) return
    expect(decision.reason).toContain('label')
    const unlabelled = { entries: [{ cidr: '203.0.113.0/24' }] }
    const written = decideSettingWrite({
      key: 'security.ipAllowlist',
      value: unlabelled,
      currentValue: null,
      ...pro,
    })
    expect(written.allowed).toBe(false)
    expect(written.reason).toContain('label')
  })

  it('refuses a second copy of a network and a bare address the device parser would reject', () => {
    const existing: AllowListEntry[] = [{ cidr: '203.0.113.0/24', label: 'Cairo office' }]
    const duplicate = decideAddEntry({
      ...owner,
      cidr: '203.0.113.0/24',
      label: 'again',
      existing,
    })
    expect(duplicate.ok).toBe(false)
    const noPrefix = decideAddEntry({ ...owner, cidr: '203.0.113.4', label: 'one host', existing })
    expect(noPrefix.ok).toBe(false)
    const written = decideSettingWrite({
      key: 'security.ipAllowlist',
      value: { entries: [{ cidr: '203.0.113.4', label: 'one host' }] },
      currentValue: null,
      ...pro,
    })
    expect(written.allowed).toBe(false)
    expect(written.reason).toContain('CIDR')
  })

  it('answers the address check the screen shows, and states what the list does not gate', () => {
    const entries: AllowListEntry[] = [{ cidr: '203.0.113.0/24', label: 'Cairo office' }]
    expect(decideRequest({ clientAddress: '203.0.113.7', entries })).toEqual({ allowed: true })
    expect(addressInCidr('203.0.113.7', entries[0].cidr)).toBe(true)
    const outside = decideRequest({ clientAddress: '198.51.100.9', entries })
    expect(outside.allowed).toBe(false)
    expect(decideRequest({ clientAddress: '198.51.100.9', entries: [] })).toEqual({ allowed: true })
    const boundary = allowListBoundary()
    expect(boundary.gates).toEqual(['this workspace’s data'])
    expect(boundary.doesNotGate).toContain('signing in')
  })
})

describe('the password screen (PWC-001 to PWC-003)', () => {
  it('accepts a policy inside the closed set, and the write path accepts the same object', () => {
    const next: PasswordPolicy = {
      minLength: PASSWORD_POLICY_RULES['min-length'].min,
      breachCheck: true,
      reuseHorizon: PASSWORD_POLICY_RULES['reuse-horizon'].max,
    }
    const decision = decidePasswordPolicy({ ...owner, next })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.bitesAt).toBe('next-password-change')
    expect(decision.appliesToSsoMembers).toBe(false)
    expect(
      decideSettingWrite({
        key: 'security.passwordPolicy',
        value: decision.policy,
        currentValue: null,
        ...free,
      }).allowed,
    ).toBe(true)
  })

  it('refuses a length below the rule floor, and the registry refuses it too', () => {
    const tooShort: PasswordPolicy = { minLength: 4, breachCheck: false, reuseHorizon: 0 }
    const decision = decidePasswordPolicy({ ...owner, next: tooShort })
    expect(decision.ok).toBe(false)
    expect(
      decideSettingWrite({
        key: 'security.passwordPolicy',
        value: tooShort,
        currentValue: null,
        ...free,
      }).allowed,
    ).toBe(false)
  })

  it('runs the candidate the person typed through the stored policy', () => {
    const policy: PasswordPolicy = { minLength: 12, breachCheck: true, reuseHorizon: 3 }
    const short = checkPassword({
      candidate: 'short',
      policy,
      previousPasswords: [],
      knownBreached: false,
    })
    expect(short.ok).toBe(false)
    if (short.ok) return
    expect(short.failures[0].message).toContain('12 characters')
    const breached = checkPassword({
      candidate: 'a-long-enough-password',
      policy,
      previousPasswords: [],
      knownBreached: true,
    })
    expect(breached.ok).toBe(false)
    const reused = checkPassword({
      candidate: 'a-long-enough-password',
      policy,
      previousPasswords: ['a-long-enough-password'],
      knownBreached: false,
    })
    expect(reused.ok).toBe(false)
    expect(
      checkPassword({
        candidate: 'a-long-enough-password',
        policy,
        previousPasswords: [],
        knownBreached: false,
      }).ok,
    ).toBe(true)
    expect(policyScreenNotes().ssoExclusion).toContain('identity provider')
  })
})

describe('the second-factor screen (TWN-001 to TWN-003)', () => {
  it('refuses to require of the workspace what the person setting it does not have', () => {
    const refused = requireTwoFactor({
      ...owner,
      actorHasFactor: false,
      graceDays: 14,
      today: '2026-12-03',
      membersWithoutFactor: 4,
    })
    expect(refused.ok).toBe(false)
    if (refused.ok) return
    expect(refused.reason).toContain('your own second factor')
    expect(lostFactorPath().usesBreakGlass).toBe(false)
  })

  it('records the day the grace ends, and the write path accepts that record', () => {
    const decision = requireTwoFactor({
      ...owner,
      actorHasFactor: true,
      graceDays: 7,
      today: '2026-12-03',
      membersWithoutFactor: 4,
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    expect(decision.graceEndsOn).toBe('2026-12-10')
    expect(decision.changesWhatJoiningMeans).toBe(true)
    const stored = {
      required: true,
      graceDays: decision.graceDays,
      graceEndsOn: decision.graceEndsOn,
      setBy: 'm-owner',
    }
    expect(
      decideSettingWrite({ key: 'security.twoFactor', value: stored, currentValue: null, ...free }),
    ).toEqual({ allowed: true, reason: null, needsConfirmation: false })
    // The registry refuses the same object when the day the grace ends is missing.
    expect(
      decideSettingWrite({
        key: 'security.twoFactor',
        value: { required: true, graceDays: 7 },
        currentValue: null,
        ...free,
      }).allowed,
    ).toBe(false)
  })

  it('reads the row back as a grace window, then as enforcement, and off as off', () => {
    const grace = twoFactorStatus({
      required: true,
      graceEndsOn: '2026-12-10',
      today: '2026-12-03',
      membersWithoutFactor: 4,
    })
    expect(grace.state).toBe('grace')
    if (grace.state === 'not-required') return
    expect(grace.settingsRow.line).toContain('4')
    expect(grace.settingsRow.line).toContain('2026-12-10')
    const enforcing = twoFactorStatus({
      required: true,
      graceEndsOn: '2026-12-10',
      today: '2026-12-11',
      membersWithoutFactor: 2,
    })
    expect(enforcing.state).toBe('enforcing')
    expect(
      twoFactorStatus({
        required: false,
        graceEndsOn: '',
        today: '2026-12-11',
        membersWithoutFactor: 0,
      }),
    ).toEqual({ state: 'not-required', settingsRow: null })
    expect(decideTwoFactorOff({ actorIsOwner: false, actorId: 'm-admin' }).ok).toBe(false)
    expect(decideTwoFactorOff(owner).audit?.action).toBe('workspace.two_factor.removed')
    expect(TWO_FACTOR_GRACE_DAYS).toContain(14)
  })
})
