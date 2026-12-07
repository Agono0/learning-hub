/**
 * The client address a public form route limits on is the entry the edge appended (the rightmost),
 * never one a visitor prepended, and the plain site search is counted per visitor.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { clientHashOf } from '@/server/handlers/forms/guard'
import { allowSearch, PUBLIC_LIMITS, resetPublicLimits } from '@/server/public-limits'

const req = (xff?: string) =>
  new Request('http://x.test/api/f/abc/submit', xff ? { headers: { 'x-forwarded-for': xff } } : {})

describe('clientHashOf', () => {
  const saved = process.env.LH_TRUSTED_PROXIES
  afterEach(() => {
    if (saved === undefined) delete process.env.LH_TRUSTED_PROXIES
    else process.env.LH_TRUSTED_PROXIES = saved
  })
  it('ignores X-Forwarded-For when no proxy is named, so a caller cannot pick its own bucket', () => {
    delete process.env.LH_TRUSTED_PROXIES
    expect(clientHashOf(req('9.9.9.9'))).toBeNull()
    expect(clientHashOf(req('9.9.9.9, 203.0.113.7'))).toBeNull()
  })
  it('uses the last hop the named proxy did not append, so a prepended address changes nothing', () => {
    process.env.LH_TRUSTED_PROXIES = '10.0.0.1'
    expect(clientHashOf(req('9.9.9.9, 203.0.113.7, 10.0.0.1'))).toBe(
      clientHashOf(req('1.1.1.1, 203.0.113.7, 10.0.0.1')),
    )
    expect(clientHashOf(req('203.0.113.7, 10.0.0.1'))).not.toBe(
      clientHashOf(req('203.0.113.8, 10.0.0.1')),
    )
  })
  it('has no address without a header', () => {
    process.env.LH_TRUSTED_PROXIES = '10.0.0.1'
    expect(clientHashOf(req())).toBeNull()
  })
})

describe('site search limit', () => {
  it('refuses after the per-visitor count and keeps other visitors', () => {
    resetPublicLimits()
    const now = Date.now()
    for (let i = 0; i < PUBLIC_LIMITS.searchesPerAddressPerMinute; i += 1)
      expect(allowSearch('a', now)).toBe(true)
    expect(allowSearch('a', now)).toBe(false)
    expect(allowSearch('b', now)).toBe(true)
    expect(allowSearch('a', now + 61_000)).toBe(true)
  })
})
