/**
 * Who a public route counts (PGS-294 rule 8).
 *
 * The header is only read when the install declares a proxy, the visitor is the rightmost hop the
 * install does not trust, and with no proxy configured every caller shares one bucket.
 */
import { describe, expect, it, beforeEach } from 'vitest'
import {
  DIRECT_BUCKET,
  PUBLIC_LIMITS,
  allowRead,
  allowReport,
  clientAddress,
  clientKey,
  isTrustedHop,
  resetPublicLimits,
  trustedProxies,
} from '@/server/public-limits'

const req = (forwarded?: string) =>
  new Request('http://localhost:3000/api/public/pages/x', {
    headers: forwarded === undefined ? {} : { 'x-forwarded-for': forwarded },
  })

describe('the address a public route counts', () => {
  it('ignores X-Forwarded-For entirely when no proxy is configured', () => {
    expect(trustedProxies({})).toBeNull()
    expect(clientAddress(req('203.0.113.7'), {})).toBeNull()
    expect(clientKey(null)).toBe(DIRECT_BUCKET)
  })

  it('takes the rightmost hop the install does not trust, never the leftmost', () => {
    const env = { LH_TRUSTED_PROXIES: '10.0.0.1' }
    // The visitor prepended a fake address; the trusted proxy appended the real one last.
    expect(clientAddress(req('1.2.3.4, 203.0.113.7, 10.0.0.1'), env)).toBe('203.0.113.7')
  })

  it('honours a CIDR block and a wildcard', () => {
    expect(isTrustedHop('10.1.2.3', trustedProxies({ LH_TRUSTED_PROXIES: '10.0.0.0/8' }))).toBe(
      true,
    )
    expect(isTrustedHop('11.1.2.3', trustedProxies({ LH_TRUSTED_PROXIES: '10.0.0.0/8' }))).toBe(
      false,
    )
    expect(clientAddress(req('198.51.100.9, 10.1.2.3'), { LH_TRUSTED_PROXIES: '*' })).toBe(
      '198.51.100.9',
    )
  })

  it('falls back to the leftmost hop when every hop is trusted', () => {
    expect(clientAddress(req('198.51.100.9, 10.0.0.1'), { LH_TRUSTED_PROXIES: '10.0.0.1' })).toBe(
      '198.51.100.9',
    )
  })
})

describe('the limits themselves', () => {
  beforeEach(() => resetPublicLimits())

  it('caps reads per address and, with no proxy, across the install', () => {
    const now = 1_000_000
    for (let i = 0; i < PUBLIC_LIMITS.readsPerAddressPerMinute; i += 1) {
      expect(allowRead('203.0.113.7', now + i)).toBe(true)
    }
    expect(allowRead('203.0.113.7', now + 1)).toBe(false)
  })

  it('caps the shared direct bucket lower than a known address', () => {
    const now = 1_000_000
    let allowed = 0
    for (let i = 0; i < PUBLIC_LIMITS.directReadsPerMinute + 5; i += 1) {
      if (allowRead(DIRECT_BUCKET, now + i)) allowed += 1
    }
    // The per-address cap is higher than the direct cap, so the direct cap is what stops it.
    expect(allowed).toBeLessThanOrEqual(PUBLIC_LIMITS.directReadsPerMinute)
  })

  it('counts report attempts, so an unknown address cannot be probed for free', () => {
    const now = 1_000_000
    for (let i = 0; i < PUBLIC_LIMITS.reportsPerAddressPerHour; i += 1) {
      expect(allowReport('203.0.113.7', now + i)).toBe(true)
    }
    expect(allowReport('203.0.113.7', now + 1)).toBe(false)
  })
})
