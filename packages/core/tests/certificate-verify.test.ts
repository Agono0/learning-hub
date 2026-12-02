/** The public certificate check (LMS-133, LMS-233): what leaves, and the limits. */
import { describe, expect, it } from 'vitest'
import { createVerifyLimiter, publicVerifyBody } from '../src/courses/certificate-verify'

describe('publicVerifyBody', () => {
  it('copies only the allowed fields, so a score, a reason or an id cannot leave', () => {
    const body = publicVerifyBody({
      found: true,
      state: 'issued',
      courseTitle: 'Drawing',
      issuedAt: '2026-05-01T00:00:00.000Z',
      expiresAt: null,
      holderName: 'Sam',
      examScore: 0.9,
      revokeReason: 'x',
      userId: 'u1',
      courseId: 4,
    })
    expect(Object.keys(body).sort()).toEqual(
      ['courseTitle', 'expiresAt', 'found', 'holderName', 'issuedAt', 'state'].sort(),
    )
    expect(JSON.stringify(body)).not.toMatch(/0\.9|u1|revoke/)
  })

  it('omits a name the holder hid, shows a revoked one by state and title only', () => {
    expect(
      'holderName' in
        publicVerifyBody({ found: true, state: 'issued', courseTitle: 'x', issuedAt: 'd' }),
    ).toBe(false)
    expect(
      publicVerifyBody({
        found: true,
        state: 'revoked',
        courseTitle: 'x',
        issuedAt: 'd',
        holderName: 'Sam',
      }),
    ).toEqual({ found: true, state: 'revoked', courseTitle: 'x' })
  })

  it('gives the same short body for every miss', () => {
    expect(publicVerifyBody({ found: false })).toEqual({ found: false })
    expect(publicVerifyBody({ found: false, courseTitle: 'leak' })).toEqual({ found: false })
  })
})

describe('createVerifyLimiter', () => {
  it('limits per address, states the limit and frees it after the window', () => {
    const l = createVerifyLimiter({ perAddress: 3, global: 100, windowMs: 60_000 })
    for (let i = 0; i < 3; i++) expect(l.check('a', 1000 + i).allowed).toBe(true)
    const d = l.check('a', 1010)
    expect(d.allowed).toBe(false)
    if (!d.allowed) {
      expect(d.scope).toBe('address')
      expect(d.message).toContain('3 per minute')
      expect(d.retryAfterSec).toBeGreaterThan(0)
    }
    expect(l.check('b', 1010).allowed).toBe(true)
    expect(l.check('a', 62_000).allowed).toBe(true)
  })

  it('applies the overall limit even with no usable address', () => {
    const l = createVerifyLimiter({ perAddress: 5, global: 4, windowMs: 60_000 })
    for (let i = 0; i < 4; i++) expect(l.check(null, i).allowed).toBe(true)
    const d = l.check(null, 10)
    expect(d.allowed).toBe(false)
    if (!d.allowed) expect(d.scope).toBe('overall')
  })

  it('does not count a refused lookup against the address', () => {
    const l = createVerifyLimiter({ perAddress: 1, global: 100, windowMs: 1000 })
    expect(l.check('a', 0).allowed).toBe(true)
    for (let i = 1; i < 5; i++) expect(l.check('a', i).allowed).toBe(false)
    expect(l.check('a', 1001).allowed).toBe(true)
  })
})
