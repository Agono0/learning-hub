/**
 * One gate, two surfaces (VRY-002 rule 2, INV-004 rule 6).
 *
 * The join switch in `domain-join.ts` and the gated-policy rule in `admin/domains.ts` both decide
 * whether an unverified domain can switch a policy on. They are the same rule, so they must not be
 * able to disagree: `decideJoinSwitch` asks `turnOnPolicy` rather than keeping its own copy.
 */
import { describe, expect, it } from 'vitest'
import { turnOnPolicy } from '../src/admin/domains'
import { decideJoinSwitch } from '../src/workspace/domain-join'

describe('the verified-domain gate', () => {
  it('refuses an unverified domain in both places', () => {
    const policy = turnOnPolicy({ policy: 'domain_restricted_joins', verified: false })
    const join = decideJoinSwitch({
      enable: true,
      verifiedAt: null,
      defaultRole: 'viewer',
    })
    expect(policy.allowed).toBe(false)
    expect(join.ok).toBe(false)
    // The join surface keeps its own words; the decision is the one the domain module made.
    expect(join.ok === false && join.reason).toContain('verify the domain')
  })

  it('allows a verified domain in both places', () => {
    expect(turnOnPolicy({ policy: 'domain_restricted_joins', verified: true }).allowed).toBe(true)
    expect(
      decideJoinSwitch({ enable: true, verifiedAt: '2026-01-01T00:00:00Z', defaultRole: 'viewer' })
        .ok,
    ).toBe(true)
  })

  it('still refuses a missing role and an owner grant, which are the join surface own rules', () => {
    expect(
      decideJoinSwitch({ enable: true, verifiedAt: '2026-01-01T00:00:00Z' }).ok,
    ).toBe(false)
    expect(
      decideJoinSwitch({ enable: true, verifiedAt: '2026-01-01T00:00:00Z', defaultRole: 'owner' })
        .ok,
    ).toBe(false)
  })
})
