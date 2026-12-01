/** The workspace design policy (MKT-501). */
import { describe, expect, it } from 'vitest'
import {
  DEFAULT_POLICY,
  EXCEPTION_MAX_DAYS,
  clampException,
  decide,
  exceptionApplies,
  fallbackOnPolicyChange,
  lockBadge,
  refusalMessage,
  type DesignPolicy,
  type PolicyException,
} from '../src/design-systems/policy'

const NOW = Date.parse('2026-12-01T00:00:00Z')

const locked: DesignPolicy = {
  defaultDesignId: 'brand',
  allowMemberTheme: false,
  allowSurfaceOverride: false,
  minContrast: 'AAA',
}

const request = {
  memberId: 'member-1',
  designId: 'calm-exams',
  surfaceOverride: false,
  contrast: 'AA' as const,
  now: NOW,
}

describe('defaults', () => {
  it('locks nothing until an admin sets something', () => {
    expect(DEFAULT_POLICY).toEqual({
      defaultDesignId: null,
      allowMemberTheme: true,
      allowSurfaceOverride: true,
      minContrast: 'AA',
    })
    expect(lockBadge(DEFAULT_POLICY)).toBe(null)
  })
})

describe('decisions', () => {
  it('lets a member theme when the policy allows it', () => {
    expect(decide(DEFAULT_POLICY, [], request)).toEqual({
      allowed: true,
      refusal: null,
      effectiveDesignId: 'calm-exams',
    })
  })

  it('refuses another design when member theming is off and returns the default', () => {
    expect(decide(locked, [], request)).toEqual({
      allowed: false,
      refusal: 'member_theme',
      effectiveDesignId: 'brand',
    })
  })

  it('lets the default design through even when theming is off', () => {
    expect(decide(locked, [], { ...request, designId: 'brand', contrast: 'AAA' }).allowed).toBe(
      true,
    )
  })

  it('refuses a surface override on its own', () => {
    const policy = { ...DEFAULT_POLICY, allowSurfaceOverride: false }
    expect(decide(policy, [], { ...request, surfaceOverride: true }).refusal).toBe(
      'surface_override',
    )
  })

  it('refuses a design that only reaches AA when the policy asks for AAA', () => {
    const policy = { ...DEFAULT_POLICY, minContrast: 'AAA' as const }
    expect(decide(policy, [], request).refusal).toBe('contrast')
    expect(decide(policy, [], { ...request, contrast: 'AAA' }).allowed).toBe(true)
  })
})

describe('exceptions', () => {
  const exception: PolicyException = {
    memberId: 'member-1',
    designId: 'calm-exams',
    expiresAt: NOW + 86_400_000,
  }

  it('lets an excepted member past the policy', () => {
    expect(decide(locked, [exception], request).allowed).toBe(true)
  })

  it('stops applying once the exception expired', () => {
    expect(exceptionApplies([exception], 'member-1', 'calm-exams', NOW + 2 * 86_400_000)).toBe(
      false,
    )
  })

  it('applies to one member and one design only', () => {
    expect(exceptionApplies([exception], 'member-2', 'calm-exams', NOW)).toBe(false)
    expect(exceptionApplies([exception], 'member-1', 'other', NOW)).toBe(false)
  })

  it('never grants more than ninety days', () => {
    const far = NOW + 365 * 86_400_000
    expect(clampException(far, NOW)).toBe(NOW + EXCEPTION_MAX_DAYS * 86_400_000)
    const soon = NOW + 86_400_000
    expect(clampException(soon, NOW)).toBe(soon)
  })
})

describe('messages and fallback', () => {
  it('names the admin role and never a person', () => {
    expect(refusalMessage('member_theme')).toEqual({
      key: 'design.policy.refused.member_theme',
      namesRole: 'admin',
      namesPerson: false,
    })
  })

  it('falls back to the default with a notice', () => {
    const decision = decide(locked, [], request)
    expect(fallbackOnPolicyChange(locked, 'calm-exams', decision)).toEqual({
      designId: 'brand',
      notice: true,
    })
  })

  it('says nothing when the design is still allowed', () => {
    const decision = decide(DEFAULT_POLICY, [], request)
    expect(fallbackOnPolicyChange(DEFAULT_POLICY, 'calm-exams', decision)).toEqual({
      designId: 'calm-exams',
      notice: false,
    })
  })

  it('shows a labelled lock once anything is set', () => {
    expect(lockBadge(locked)).toEqual({ icon: 'lock', labelKey: 'design.policy.locked' })
  })
})
