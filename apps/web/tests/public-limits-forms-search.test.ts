/**
 * The client address a public form route limits on is the entry the edge appended (the rightmost),
 * never one a visitor prepended, and the plain site search is counted per visitor.
 */
import { describe, expect, it } from 'vitest'
import { clientHashOf } from '@/server/handlers/forms/guard'
import { allowSearch, PUBLIC_LIMITS, resetPublicLimits } from '@/server/public-limits'

const req = (xff?: string) =>
  new Request('http://x.test/api/f/abc/submit', xff ? { headers: { 'x-forwarded-for': xff } } : {})

describe('clientHashOf', () => {
  it('uses the rightmost entry, so a prepended address changes nothing', () => {
    expect(clientHashOf(req('9.9.9.9, 203.0.113.7'))).toBe(
      clientHashOf(req('1.1.1.1, 203.0.113.7')),
    )
    expect(clientHashOf(req('9.9.9.9, 203.0.113.7'))).not.toBe(clientHashOf(req('203.0.113.8')))
  })
  it('has no address without a header', () => {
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
