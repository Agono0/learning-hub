/**
 * Personal API tokens (PRM-125, PRM-126): the scope is a subset of the creator's, four capabilities
 * are held back, the expiry is required and capped, the secret is stored as a salted hash, rotation
 * overlaps for 24 hours, last use is written once a minute, and an unused token is flagged rather
 * than revoked.
 */
import { describe, expect, it } from 'vitest'
import {
  TOKEN_MAX_DAYS,
  TOKEN_OVERLAP_HOURS,
  TOKEN_RESERVED_CAPABILITIES,
  TOKEN_UNUSED_DAYS,
  generateSalt,
  generateTokenSecret,
  hashTokenSecret,
  offerableCapabilities,
  overlapEndsAt,
  shouldTouchLastUsed,
  tokenDaysLeft,
  tokenSecretMatches,
  tokenState,
  validateTokenRequest,
} from '../src/permissions/tokens'

const NOW = Date.parse('2026-06-30T12:00:00.000Z')
const DAY = 86_400_000
const HOUR = 3_600_000
const MIN = 60_000
const at = (msAhead: number) => new Date(NOW + msAhead).toISOString()

const creator = ['content.read', 'content.edit', 'sharing.invite', 'billing.view']

const request = (over: Partial<Parameters<typeof validateTokenRequest>[0]> = {}) => ({
  label: 'Nightly export',
  capabilities: ['content.read'],
  creatorCapabilities: creator,
  expiresAt: at(30 * DAY),
  nowMs: NOW,
  ...over,
})

describe('the scope', () => {
  it('accepts a subset of what the creator holds', () => {
    expect(validateTokenRequest(request())).toMatchObject({
      ok: true,
      capabilities: ['content.read'],
    })
  })

  it('refuses a capability the creator does not hold', () => {
    expect(
      validateTokenRequest(request({ capabilities: ['content.read', 'settings.roles'] })),
    ).toEqual({
      ok: false,
      error: 'token_scope_too_broad',
    })
  })

  it('refuses an empty scope, since a token that can do nothing is a mistake', () => {
    expect(validateTokenRequest(request({ capabilities: [] }))).toEqual({
      ok: false,
      error: 'token_scope_too_broad',
    })
  })

  it('refuses a reserved capability even when the creator holds it', () => {
    expect(TOKEN_RESERVED_CAPABILITIES).toContain('billing.manage')
    expect(
      validateTokenRequest(
        request({ capabilities: ['billing.manage'], creatorCapabilities: ['billing.manage'] }),
      ),
    ).toEqual({ ok: false, error: 'token_scope_reserved' })
  })

  it('removes duplicates and keeps the order', () => {
    expect(
      validateTokenRequest(
        request({ capabilities: ['content.read', 'content.read', 'content.edit'] }),
      ),
    ).toMatchObject({ ok: true, capabilities: ['content.read', 'content.edit'] })
  })

  it('offers only what may be handed over', () => {
    expect(offerableCapabilities(['content.read', 'billing.manage'])).toEqual(['content.read'])
  })
})

describe('the expiry', () => {
  it('is required', () => {
    expect(validateTokenRequest(request({ expiresAt: null }))).toEqual({
      ok: false,
      error: 'token_expiry_required',
    })
  })

  it('cannot be in the past', () => {
    expect(validateTokenRequest(request({ expiresAt: at(-DAY) }))).toEqual({
      ok: false,
      error: 'token_expiry_required',
    })
  })

  it('is capped at a year', () => {
    expect(TOKEN_MAX_DAYS).toBe(365)
    expect(validateTokenRequest(request({ expiresAt: at(400 * DAY) }))).toEqual({
      ok: false,
      error: 'token_expiry_too_long',
    })
  })

  it('is capped by the workspace policy when that is shorter', () => {
    expect(validateTokenRequest(request({ expiresAt: at(30 * DAY), maxSessionDays: 7 }))).toEqual({
      ok: false,
      error: 'token_expiry_too_long',
    })
    expect(validateTokenRequest(request({ expiresAt: at(5 * DAY), maxSessionDays: 7 })).ok).toBe(
      true,
    )
  })
})

describe('the label', () => {
  it('is required and short', () => {
    expect(validateTokenRequest(request({ label: '  ' }))).toEqual({
      ok: false,
      error: 'token_label',
    })
    expect(validateTokenRequest(request({ label: 'x'.repeat(61) }))).toEqual({
      ok: false,
      error: 'token_label',
    })
    expect(validateTokenRequest(request({ label: 'x'.repeat(60) })).ok).toBe(true)
  })
})

describe('the secret', () => {
  it('is 32 bytes in base64url and differs every time', () => {
    const a = generateTokenSecret()
    const b = generateTokenSecret()
    expect(a).not.toBe(b)
    expect(a).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(a.length).toBeGreaterThanOrEqual(42)
  })

  it('is stored as a salted hash and matches only itself', async () => {
    const secret = generateTokenSecret()
    const salt = generateSalt()
    const hash = await hashTokenSecret(secret, salt)
    expect(hash).not.toContain(secret)
    expect(await tokenSecretMatches(secret, salt, hash)).toBe(true)
    expect(await tokenSecretMatches(`${secret}x`, salt, hash)).toBe(false)
  })

  it('hashes the same secret differently under another salt', async () => {
    const secret = generateTokenSecret()
    const first = await hashTokenSecret(secret, generateSalt())
    const second = await hashTokenSecret(secret, generateSalt())
    expect(first).not.toBe(second)
  })
})

describe('the state', () => {
  const token = (over: Partial<Parameters<typeof tokenState>[0]> = {}) => ({
    expiresAt: at(30 * DAY),
    lastUsedAt: at(-1 * HOUR),
    ...over,
  })

  it('is active while it is used and unexpired', () => {
    expect(tokenState(token(), NOW)).toBe('active')
  })

  it('is revoked before anything else', () => {
    expect(tokenState(token({ revokedAt: at(-DAY) }), NOW)).toBe('revoked')
  })

  it('is expired once the date passes', () => {
    expect(tokenState(token({ expiresAt: at(-1) }), NOW)).toBe('expired')
  })

  it('says it is overlapping inside the rotation window', () => {
    expect(tokenState(token({ overlapEndsAt: at(12 * HOUR) }), NOW)).toBe('overlapping')
    expect(tokenState(token({ overlapEndsAt: at(-1) }), NOW)).toBe('active')
  })

  it('flags an unused token instead of revoking it', () => {
    expect(TOKEN_UNUSED_DAYS).toBe(30)
    expect(tokenState(token({ lastUsedAt: null }), NOW)).toBe('unused')
    expect(tokenState(token({ lastUsedAt: at(-31 * DAY) }), NOW)).toBe('unused')
  })
})

describe('rotation and last use', () => {
  it('overlaps for 24 hours', () => {
    expect(TOKEN_OVERLAP_HOURS).toBe(24)
    expect(overlapEndsAt(NOW)).toBe(at(24 * HOUR))
  })

  it('writes last use at most once a minute', () => {
    expect(shouldTouchLastUsed(null, NOW)).toBe(true)
    expect(shouldTouchLastUsed(at(-30_000), NOW)).toBe(false)
    expect(shouldTouchLastUsed(at(-MIN), NOW)).toBe(true)
  })

  it('counts the days left', () => {
    expect(tokenDaysLeft(at(3 * DAY), NOW)).toBe(3)
    expect(tokenDaysLeft(at(-DAY), NOW)).toBe(0)
  })
})
