import { describe, expect, it } from 'vitest'
import {
  TWO_FACTOR_GRACE_DAYS,
  decideTwoFactorOff,
  lostFactorPath,
  requireTwoFactor,
  twoFactorStatus,
} from '../src/workspace/two-factor-requirement'
import {
  DEFAULT_PASSWORD_POLICY,
  PASSWORD_POLICY_RULES,
  checkPassword,
  decidePasswordPolicy,
  policyScreenNotes,
} from '../src/workspace/password-policy'
import {
  SESSION_TIMEOUT_HOURS,
  decideSessionTimeout,
  sessionTimeoutNote,
  sessionsToEnd,
  timeoutEndingKind,
} from '../src/workspace/session-timeout'
import {
  addressInCidr,
  allowListBoundary,
  decideAddEntry,
  decideRequest,
  isValidCidr,
  parseCidr,
  travelLockoutPath,
} from '../src/workspace/ip-allow-list'

describe('requiring two-factor sign-in (TWN-001 to TWN-003)', () => {
  const base = {
    actorIsOwner: true,
    actorId: 'u1',
    actorHasFactor: true,
    graceDays: 14,
    today: '2026-06-01',
    membersWithoutFactor: 3,
  }

  it('turns on with a stated grace period, announced before the flip', () => {
    const d = requireTwoFactor(base)
    expect(d).toMatchObject({
      ok: true,
      required: true,
      graceDays: 14,
      graceEndsOn: '2026-06-15',
      announcedBeforeFlip: true,
      membersWithoutFactor: 3,
      changesWhatJoiningMeans: true,
      audit: { action: 'workspace.two_factor.required', graceDays: 14 },
    })
    expect(TWO_FACTOR_GRACE_DAYS).toContain(30)
  })

  it('refuses a non-owner, an owner without a factor, and an unstated grace', () => {
    expect(requireTwoFactor({ ...base, actorIsOwner: false }).ok).toBe(false)
    const noFactor = requireTwoFactor({ ...base, actorHasFactor: false })
    expect(noFactor.ok).toBe(false)
    expect(noFactor.ok === false && noFactor.reason).toMatch(/your own second factor/)
    expect(requireTwoFactor({ ...base, graceDays: 5 }).ok).toBe(false)
  })

  it('shows the gap during the grace and after it', () => {
    const during = twoFactorStatus({
      required: true,
      graceEndsOn: '2026-06-15',
      today: '2026-06-10',
      membersWithoutFactor: 2,
    })
    expect(during.state).toBe('grace')
    expect(during.settingsRow?.line).toMatch(/grace period ends on 2026-06-15/)
    const after = twoFactorStatus({
      required: true,
      graceEndsOn: '2026-06-15',
      today: '2026-06-16',
      membersWithoutFactor: 2,
    })
    expect(after.state).toBe('enforcing')
    expect(
      twoFactorStatus({
        required: false,
        graceEndsOn: '',
        today: '2026-06-10',
        membersWithoutFactor: 0,
      }).state,
    ).toBe('not-required')
  })

  it('sends a lost factor to account recovery, not break-glass', () => {
    expect(lostFactorPath()).toMatchObject({ path: 'account-recovery', usesBreakGlass: false })
    expect(decideTwoFactorOff({ actorIsOwner: true, actorId: 'u1' })).toMatchObject({
      ok: true,
      audit: { action: 'workspace.two_factor.removed' },
    })
    expect(decideTwoFactorOff({ actorIsOwner: false, actorId: 'u2' }).ok).toBe(false)
  })
})

describe('a password policy per workspace (PWC-001 to PWC-003)', () => {
  it('offers only the closed rule set, each with its reason', () => {
    expect(Object.keys(PASSWORD_POLICY_RULES)).toEqual([
      'min-length',
      'breach-check',
      'reuse-horizon',
    ])
    expect(PASSWORD_POLICY_RULES['min-length'].reason).toMatch(/Length is the only rule/)
    const d = decidePasswordPolicy({
      actorIsOwner: true,
      actorId: 'u1',
      next: { minLength: 12, breachCheck: true, reuseHorizon: 3 },
    })
    expect(d).toMatchObject({
      ok: true,
      offersCompositionRules: false,
      bitesAt: 'next-password-change',
      appliesToSsoMembers: false,
      audit: { action: 'workspace.password_policy.changed' },
    })
  })

  it('refuses a non-owner and values outside the stated bounds', () => {
    expect(
      decidePasswordPolicy({ actorIsOwner: false, actorId: 'u2', next: DEFAULT_PASSWORD_POLICY })
        .ok,
    ).toBe(false)
    expect(
      decidePasswordPolicy({
        actorIsOwner: true,
        actorId: 'u1',
        next: { ...DEFAULT_PASSWORD_POLICY, minLength: 4 },
      }).ok,
    ).toBe(false)
    expect(
      decidePasswordPolicy({
        actorIsOwner: true,
        actorId: 'u1',
        next: { ...DEFAULT_PASSWORD_POLICY, reuseHorizon: 40 },
      }).ok,
    ).toBe(false)
  })

  it('carries the catalog key and the bounds with every refusal (#4229)', () => {
    // The screen renders the key, so the refusal arrives in the reader's language; the English
    // sentence stays on `reason` for the CLI, MCP and the headless server.
    const nonOwner = decidePasswordPolicy({
      actorIsOwner: false,
      actorId: 'u2',
      next: DEFAULT_PASSWORD_POLICY,
    })
    expect(nonOwner).toMatchObject({
      ok: false,
      reasonKey: 's39.pw.refusal.owner-only',
      params: {},
    })
    const short = decidePasswordPolicy({
      actorIsOwner: true,
      actorId: 'u1',
      next: { ...DEFAULT_PASSWORD_POLICY, minLength: 4 },
    })
    expect(short).toMatchObject({
      ok: false,
      reasonKey: 's39.pw.refusal.min-length',
      params: {
        min: PASSWORD_POLICY_RULES['min-length'].min,
        max: PASSWORD_POLICY_RULES['min-length'].max,
      },
    })
    const reuse = decidePasswordPolicy({
      actorIsOwner: true,
      actorId: 'u1',
      next: { ...DEFAULT_PASSWORD_POLICY, reuseHorizon: 40 },
    })
    expect(reuse).toMatchObject({
      ok: false,
      reasonKey: 's39.pw.refusal.reuse-horizon',
      params: {
        min: PASSWORD_POLICY_RULES['reuse-horizon'].min,
        max: PASSWORD_POLICY_RULES['reuse-horizon'].max,
      },
    })
    expect(short.ok === false && short.reason).toBe('the minimum length is between 8 and 64')
  })

  it('checks length, breaches and reuse with the member’s own history', () => {
    const policy = { minLength: 10, breachCheck: true, reuseHorizon: 2 }
    expect(
      checkPassword({ candidate: 'short', policy, previousPasswords: [], knownBreached: false }).ok,
    ).toBe(false)
    const breach = checkPassword({
      candidate: 'averylongpassword',
      policy,
      previousPasswords: [],
      knownBreached: true,
    })
    expect(breach.ok === false && breach.failures[0]?.rule).toBe('breach-check')
    const reuse = checkPassword({
      candidate: 'averylongpassword',
      policy,
      previousPasswords: ['older', 'averylongpassword'],
      knownBreached: false,
    })
    expect(reuse.ok === false && reuse.failures[0]?.rule).toBe('reuse-horizon')
    expect(
      checkPassword({
        candidate: 'averylongpassword',
        policy,
        previousPasswords: ['other'],
        knownBreached: false,
      }),
    ).toEqual({ ok: true })
  })

  it('states the SSO exclusion and its honest limits', () => {
    expect(policyScreenNotes().ssoExclusion).toMatch(/identity provider/)
    expect(policyScreenNotes().honestLimits[0]).toMatch(/phished/)
  })
})

describe('a session timeout policy (STO-001 to STO-003)', () => {
  const sessions = [
    { signedInAt: '2026-05-30T00:00:00Z' },
    { signedInAt: '2026-06-01T06:00:00Z' },
    { signedInAt: '2026-06-01T09:00:00Z' },
  ]

  it('sets a stated maximum, off by default, and announces what it will end', () => {
    const d = decideSessionTimeout({
      actorIsOwner: true,
      maxAgeHours: 24,
      sessions,
      now: '2026-06-01T10:00:00Z',
    })
    expect(d).toMatchObject({
      ok: true,
      maxAgeHours: 24,
      announceBeforeEnforce: { sessionsAffected: 1, willBeEnded: true },
      countsFrom: 'sign-in',
      idleTimeout: false,
    })
    expect(SESSION_TIMEOUT_HOURS).toContain(168)
    expect(
      decideSessionTimeout({
        actorIsOwner: true,
        maxAgeHours: null,
        sessions,
        now: '2026-06-01T10:00:00Z',
      }),
    ).toMatchObject({ ok: true, off: true })
  })

  it('refuses a non-owner and a duration outside the stated set', () => {
    expect(
      decideSessionTimeout({ actorIsOwner: false, maxAgeHours: 24, sessions, now: 't' }).ok,
    ).toBe(false)
    expect(
      decideSessionTimeout({
        actorIsOwner: true,
        maxAgeHours: 5,
        sessions,
        now: '2026-06-01T10:00:00Z',
      }).ok,
    ).toBe(false)
  })

  it('counts from sign-in and names the ending as a timeout', () => {
    expect(sessionsToEnd({ sessions, maxAgeHours: 24, now: '2026-06-01T10:00:00Z' })).toHaveLength(
      1,
    )
    expect(sessionsToEnd({ sessions, maxAgeHours: 1, now: '2026-06-01T10:00:00Z' })).toHaveLength(2)
    expect(sessionTimeoutNote({ maxAgeHours: 24 })).toMatch(
      /counted from sign-in rather than from last activity/,
    )
    expect(sessionTimeoutNote({ maxAgeHours: null })).toMatch(/do not expire on a schedule/)
    expect(timeoutEndingKind()).toEqual({ kind: 'session-timeout', attributedToAPerson: false })
  })
})

describe('an IP allow-list (IPW-001 to IPW-003)', () => {
  const entries = [
    { cidr: '203.0.113.0/24', label: 'Cairo office' },
    { cidr: '198.51.100.7/32', label: 'Finance laptop' },
  ]

  it('parses CIDR and matches addresses inside it', () => {
    expect(parseCidr('203.0.113.0/24')).toMatchObject({ prefix: 24 })
    expect(isValidCidr('203.0.113.0/24')).toBe(true)
    expect(isValidCidr('203.0.113.0/33')).toBe(false)
    expect(isValidCidr('203.0.113.300/24')).toBe(false)
    expect(isValidCidr('nonsense')).toBe(false)
    expect(addressInCidr('203.0.113.42', '203.0.113.0/24')).toBe(true)
    expect(addressInCidr('203.0.114.42', '203.0.113.0/24')).toBe(false)
    expect(addressInCidr('198.51.100.7', '198.51.100.7/32')).toBe(true)
    expect(addressInCidr('198.51.100.8', '198.51.100.7/32')).toBe(false)
  })

  it('needs a label, a valid network, an owner, and refuses a duplicate', () => {
    const d = decideAddEntry({
      actorIsOwner: true,
      actorId: 'u1',
      cidr: '192.0.2.0/24',
      label: ' Lab ',
      existing: entries,
    })
    expect(d).toMatchObject({
      ok: true,
      entry: { cidr: '192.0.2.0/24', label: 'Lab' },
      gatesWorkspaceDataOnly: true,
    })
    expect(
      decideAddEntry({
        actorIsOwner: true,
        actorId: 'u1',
        cidr: '192.0.2.0/24',
        label: ' ',
        existing: entries,
      }).ok,
    ).toBe(false)
    expect(
      decideAddEntry({
        actorIsOwner: true,
        actorId: 'u1',
        cidr: 'bad',
        label: 'x',
        existing: entries,
      }).ok,
    ).toBe(false)
    expect(
      decideAddEntry({
        actorIsOwner: false,
        actorId: 'u2',
        cidr: '192.0.2.0/24',
        label: 'x',
        existing: entries,
      }).ok,
    ).toBe(false)
    expect(
      decideAddEntry({
        actorIsOwner: true,
        actorId: 'u1',
        cidr: '203.0.113.0/24',
        label: 'x',
        existing: entries,
      }).ok,
    ).toBe(false)
  })

  it('refuses with one shape and allows an empty list', () => {
    expect(decideRequest({ clientAddress: '203.0.113.9', entries })).toEqual({ allowed: true })
    expect(decideRequest({ clientAddress: '192.0.2.9', entries })).toEqual({
      allowed: false,
      reason: 'not-on-allow-list',
      refusalShape: 'err-001',
      leaksWhetherWorkspaceExists: false,
    })
    expect(decideRequest({ clientAddress: null, entries }).allowed).toBe(false)
    expect(decideRequest({ clientAddress: '192.0.2.9', entries: [] })).toEqual({ allowed: true })
  })

  it('gates workspace data only and has an everyday way out of a travel lockout', () => {
    expect(allowListBoundary().doesNotGate).toContain('signing in')
    expect(allowListBoundary().doesNotGate).toContain('other workspaces')
    expect(travelLockoutPath()).toMatchObject({ usesBreakGlass: false })
  })
})
