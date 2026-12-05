/** Expiry is computed once from the issue date and the period (LMS-134). */
import { describe, expect, it } from 'vitest'
import { displayState, expiryFrom, validValidityMonths } from '../src/courses/certificates'

describe('expiryFrom', () => {
  it('returns null without a period, so the certificate never expires', () => {
    expect(expiryFrom('2026-01-10T00:00:00.000Z', null)).toBeNull()
    expect(expiryFrom('2026-01-10T00:00:00.000Z', 0)).toBeNull()
  })

  it('adds whole months and clamps to the end of a shorter month', () => {
    expect(expiryFrom('2026-01-10T00:00:00.000Z', 12)).toBe('2027-01-10T00:00:00.000Z')
    expect(expiryFrom('2026-01-31T00:00:00.000Z', 1)).toBe('2026-02-28T00:00:00.000Z')
    expect(expiryFrom('2028-01-31T00:00:00.000Z', 1)).toBe('2028-02-29T00:00:00.000Z')
    expect(expiryFrom('2026-11-30T00:00:00.000Z', 3)).toBe('2027-02-28T00:00:00.000Z')
  })
})

describe('displayState', () => {
  const exp = '2026-06-01T00:00:00.000Z'
  it('is expired from the instant of expiry, and revoked wins over expired', () => {
    expect(displayState('issued', exp, Date.parse(exp) - 1)).toBe('issued')
    expect(displayState('issued', exp, Date.parse(exp))).toBe('expired')
    expect(displayState('issued', null, Date.parse(exp) * 2)).toBe('issued')
    expect(displayState('revoked', exp, Date.parse(exp) * 2)).toBe('revoked')
  })
})

describe('validValidityMonths', () => {
  it('accepts 1 to 120 whole months only', () => {
    expect(validValidityMonths(1)).toBe(true)
    expect(validValidityMonths(120)).toBe(true)
    expect([0, 121, 1.5, '12', null, -3].some((v) => validValidityMonths(v))).toBe(false)
  })
})
