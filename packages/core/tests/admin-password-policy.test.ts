import { describe, expect, it } from 'vitest'
import {
  NO_ROTATION,
  POLICY_RULES,
  breachMechanism,
  checkPassword,
  combinedLine,
  inviteRulesLine,
  limitsNote,
  policyScreen,
  tighten,
  validatePolicy,
  type PasswordPolicy,
} from '../src/admin/password-policy'

const policy: PasswordPolicy = { minLength: 12, breachCheck: true, reuseHorizon: 5 }

describe('password policy per workspace (PWC-001 to PWC-003)', () => {
  it('offers a closed rule set with a reason on each rule', () => {
    const screen = policyScreen(policy)
    expect(screen.rules.map((r) => r.key)).toEqual(['minLength', 'breachCheck', 'reuseHorizon'])
    for (const rule of screen.rules) {
      expect(rule.reason.length).toBeGreaterThan(10)
    }
    expect(screen.rules[0].value).toContain('at least 12 characters')
    expect(POLICY_RULES).toHaveLength(3)
  })

  it('excludes SSO members and states the exclusion', () => {
    expect(policyScreen(policy).ssoExclusion).toContain('identity provider')
    expect(policyScreen(policy).ssoExclusion).toContain('does not apply to them')
  })

  it('offers no rotation and says why', () => {
    const screen = policyScreen(policy)
    expect(screen.noRotation.offered).toBe(false)
    expect(screen.noRotation.why).toContain('backfire')
    expect(NO_ROTATION.offered).toBe(false)
  })

  it('refuses a policy outside the stated bounds', () => {
    expect(validatePolicy({ minLength: 6, breachCheck: true, reuseHorizon: 3 }).ok).toBe(false)
    expect(validatePolicy({ minLength: 12, breachCheck: true, reuseHorizon: 40 }).ok).toBe(false)
    expect(validatePolicy(policy).ok).toBe(true)
  })

  it('names the failed rule on each refusal', () => {
    const short = checkPassword({
      password: 'short',
      policy,
      breached: false,
      previousPasswords: [],
    })
    expect(short.ok).toBe(false)
    if (short.ok) throw new Error('expected a refusal')
    expect(short.failedRule).toBe('minLength')
    expect(short.line).toContain('12 characters')

    const breached = checkPassword({
      password: 'a-long-but-breached-password',
      policy,
      breached: true,
      previousPasswords: [],
    })
    expect(breached.ok).toBe(false)
    if (breached.ok) throw new Error('expected a refusal')
    expect(breached.failedRule).toBe('breachCheck')
    expect(breached.line).toContain('known breach list')

    const reused = checkPassword({
      password: 'a-long-previous-password',
      policy,
      breached: false,
      previousPasswords: ['a-long-previous-password'],
    })
    expect(reused.ok).toBe(false)
    if (reused.ok) throw new Error('expected a refusal')
    expect(reused.failedRule).toBe('reuseHorizon')
  })

  it('accepts a password that meets every rule', () => {
    expect(
      checkPassword({
        password: 'correct horse battery staple',
        policy,
        breached: false,
        previousPasswords: ['something else entirely'],
      }).ok,
    ).toBe(true)
  })

  it('graces on tightening by default and says an immediate change signs people out', () => {
    const graced = tighten({
      membersBelow: 4,
      graceEndsAt: '2026-07-01',
      forceImmediate: false,
      sessionsEnded: 0,
    })
    expect(graced.signsOut).toBe(false)
    expect(graced.count).toBe(4)
    expect(graced.line).toContain('Nobody is signed out')

    const forced = tighten({
      membersBelow: 4,
      graceEndsAt: '2026-07-01',
      forceImmediate: true,
      sessionsEnded: 6,
    })
    expect(forced.signsOut).toBe(true)
    expect(forced.line).toContain('signs 6 sessions out')
  })

  it('states the breach mechanism and the invite rules line', () => {
    expect(breachMechanism().line).toContain('hash prefix')
    expect(breachMechanism().line).toContain('never leaves the service in the clear')
    const invite = inviteRulesLine(policy).line
    expect(invite).toContain('at least 12 characters')
    expect(invite).toContain('breached')
    expect(invite).toContain('last 5 passwords')
  })

  it('puts the honest limit above the rules and links the stronger control', () => {
    const note = limitsNote()
    expect(note.placement).toBe('above the rules')
    expect(note.line).toContain('does nothing against a stolen password')
    expect(note.effects).toHaveLength(2)
    expect(note.link.to).toBe('workspace-security/two-factor')
    expect(note.link.line).toContain('second factor')
    expect(note.line).not.toContain('prevent')
  })

  it('reads as one line when both controls are on', () => {
    expect(combinedLine({ passwordPolicyOn: true, twoFactorOn: true })).toContain(
      'every member signs in with a second factor',
    )
    expect(combinedLine({ passwordPolicyOn: true, twoFactorOn: false })).toContain(
      'A second factor is not required',
    )
    expect(combinedLine({ passwordPolicyOn: false, twoFactorOn: true })).toContain(
      'No password rules are set',
    )
  })
})
