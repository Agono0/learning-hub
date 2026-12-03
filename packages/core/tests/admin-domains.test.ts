import { describe, expect, it } from 'vitest'
import {
  DOMAIN_CHECK_SCHEDULE,
  SITE_HOSTNAME_NOTE,
  checkDomain,
  checkProof,
  claimDomain,
  dnsProof,
  dnsRecord,
  normalizeDomain,
  policyStates,
  turnOffPolicy,
  turnOnPolicy,
} from '../src/admin/domains'

describe('verifying a domain for a workspace (VRY-001 and VRY-002)', () => {
  it('normalizes a pasted URL and a trailing dot, showing what it did', () => {
    const pasted = normalizeDomain('https://Atlas.Example.COM./')
    expect(pasted.domain).toBe('atlas.example.com')
    expect(pasted.normalizationShown).toContain('host')
    expect(pasted.normalizationShown).toContain('Trailing dot removed')
    const dotted = normalizeDomain('atlas.example.com.')
    expect(dotted.domain).toBe('atlas.example.com')
    expect(dotted.normalizationShown).toBe('Trailing dot removed.')
    expect(normalizeDomain('atlas.example.com').normalizationShown).toBeNull()
  })

  it('states the exact record, with a value unique to the workspace', () => {
    const record = dnsRecord('w_123', 'atlas.example.com')
    expect(record.type).toBe('TXT')
    expect(record.name).toBe('_learning-hub-workspace.atlas.example.com')
    expect(record.value).toBe('workspace-verify=w_123')
    expect(DOMAIN_CHECK_SCHEDULE).toContain('on demand')
  })

  it('verifies when the value is there, and lists the common mistakes when it is not', () => {
    const expected = 'workspace-verify=w_123'
    const verified = checkDomain({
      expectedValue: expected,
      foundValues: [expected],
      checkedAt: '2026-06-01T09:00:00Z',
    })
    expect(verified.state).toBe('verified')
    expect(verified.mistakes).toEqual([])
    const pending = checkDomain({
      expectedValue: expected,
      foundValues: [],
      checkedAt: '2026-06-01T09:05:00Z',
    })
    expect(pending.state).toBe('pending')
    expect(pending.seen).toContain('no TXT record')
    expect(pending.mistakes).toHaveLength(3)
    expect(pending.mistakes[1]).toContain('one level off')
    const wrong = checkDomain({
      expectedValue: expected,
      foundValues: ['workspace-verify=w_999'],
      checkedAt: '2026-06-01T09:06:00Z',
    })
    expect(wrong.state).toBe('failed')
  })

  it('refuses a domain already verified elsewhere and names the path', () => {
    const conflict = claimDomain({
      domain: 'atlas.example.com',
      verifiedByWorkspaceId: 'w_other',
      thisWorkspaceId: 'w_123',
    })
    expect(conflict.allowed).toBe(false)
    expect(conflict.reason).toContain('already verified')
    expect(conflict.resolution).toContain('release it')
    const mine = claimDomain({
      domain: 'atlas.example.com',
      verifiedByWorkspaceId: 'w_123',
      thisWorkspaceId: 'w_123',
    })
    expect(mine.allowed).toBe(true)
  })

  it('pauses a gated policy loudly when verification lapses, never drops it', () => {
    const states = policyStates([
      { policy: 'domain_restricted_joins', enabled: true, verified: false },
      { policy: 'sso_domain_mapping', enabled: true, verified: true },
      { policy: 'sso_domain_mapping', enabled: false, verified: false },
    ])
    expect(states[0]).toMatchObject({
      applying: false,
      label: 'paused until the domain is verified again',
    })
    expect(states[1]).toMatchObject({ applying: true, label: 'on' })
    expect(states[2]).toMatchObject({ applying: false, label: 'off' })
  })

  it('refuses a gated switch without verification and always allows turning it off', () => {
    const refused = turnOnPolicy({ policy: 'domain_restricted_joins', verified: false })
    expect(refused.allowed).toBe(false)
    expect(refused.reason).toContain('verified domain')
    expect(turnOnPolicy({ policy: 'domain_restricted_joins', verified: true }).allowed).toBe(true)
    expect(turnOffPolicy()).toEqual({ allowed: true })
  })

  it('says a verified domain does not touch a published site hostname', () => {
    expect(SITE_HOSTNAME_NOTE).toContain('custom hostname')
  })
})

describe('the two domain claims build their own record from one place', () => {
  it('names them far enough apart to tell in a DNS panel, and keeps both payloads', () => {
    const workspace = dnsProof({
      claim: 'workspace',
      domain: 'atlas.example.com',
      workspaceId: 'ws-1',
    })
    const join = dnsProof({ claim: 'join', domain: 'atlas.example.com', token: 'tok' })
    expect(workspace.name).toBe('_learning-hub-workspace.atlas.example.com')
    expect(join.name).toBe('_learning-hub-join.atlas.example.com')
    // Two claims, two records: neither name can be mistaken for the other.
    expect(workspace.name).not.toBe(join.name)
    // The payloads are what they were; only the names moved.
    expect(workspace.value).toBe('workspace-verify=ws-1')
    expect(join.value).toBe('lh-verify=tok')
  })

  it('still accepts the name each claim was published under before', () => {
    expect(
      dnsProof({ claim: 'workspace', domain: 'atlas.example.com', workspaceId: 'ws-1' })
        .previousNames,
    ).toEqual(['_learning-hub-verify.atlas.example.com'])
    expect(dnsProof({ claim: 'join', domain: 'atlas.example.com', token: 'tok' }).previousNames).toEqual([
      '_learning-hub.atlas.example.com',
    ])
  })
})

describe('the check accepts the name a record was published under before', () => {
  it('verifies when only the old name is published', () => {
    const proof = dnsProof({ claim: 'join', domain: 'atlas.example.com', token: 'tok' })
    const oldOnly = [
      { name: '_learning-hub.atlas.example.com', values: ['lh-verify=tok'] },
    ]
    expect(checkProof(proof, oldOnly, '2026-01-01T00:00:00Z').state).toBe('verified')
  })

  it('verifies on the current name too, and still fails when the value is wrong under either', () => {
    const proof = dnsProof({ claim: 'join', domain: 'atlas.example.com', token: 'tok' })
    expect(
      checkProof(
        proof,
        [{ name: '_learning-hub-join.atlas.example.com', values: ['lh-verify=tok'] }],
        'now',
      ).state,
    ).toBe('verified')
    expect(
      checkProof(
        proof,
        [{ name: '_learning-hub.atlas.example.com', values: ['lh-verify=other'] }],
        'now',
      ).state,
    ).toBe('failed')
  })
})
