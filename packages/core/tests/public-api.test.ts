import { describe, expect, it } from 'vitest'
import {
  API_LIMITS,
  ApiLimiter,
  ScopeError,
  apiError,
  assertCanMint,
  authorizeScopes,
  checkKey,
  decodeCursor,
  encodeCursor,
  expandScopes,
  generateKey,
  hashSecret,
  isWidening,
  notFound,
  pageAfter,
  parseKey,
  publicView,
  rateHeaders,
  unauthenticated,
  validateLabel,
  validateScopes,
  type ApiKeyRecord,
} from '../src/publicapi'

function record(over: Partial<ApiKeyRecord> = {}) {
  const k = generateKey()
  const rec: ApiKeyRecord = {
    id: 'k1',
    workspaceId: 'w',
    principalId: 'u',
    label: 'ci',
    prefix: k.prefix,
    hash: k.hash,
    scopes: ['row:write'],
    createdAt: 0,
    ...over,
  }
  return { k, rec }
}

describe('keys', () => {
  it('generates a parseable value whose hash matches only its secret', () => {
    const { k } = record()
    const p = parseKey(k.value)!
    expect(p.prefix).toBe(k.prefix)
    expect(hashSecret(p.secret)).toBe(k.hash)
    expect(parseKey('nope')).toBeNull()
    expect(generateKey().value).not.toBe(k.value)
  })
  it('accepts a good key and refuses revoked, expired, removed principal, unknown', () => {
    const { k, rec } = record()
    const ctx = { now: 1000, principalActive: true }
    expect(checkKey(k.value, rec, ctx)).toEqual({ ok: true })
    expect(checkKey(k.value, { ...rec, revokedAt: 5 }, ctx)).toEqual({
      ok: false,
      refusal: 'revoked',
    })
    expect(checkKey(k.value, { ...rec, expiresAt: 1000 }, ctx)).toEqual({
      ok: false,
      refusal: 'expired',
    })
    expect(checkKey(k.value, rec, { ...ctx, principalActive: false })).toEqual({
      ok: false,
      refusal: 'principal_removed',
    })
    expect(checkKey(k.value, null, ctx)).toEqual({ ok: false, refusal: 'unknown' })
    expect(checkKey(`${k.value}x`, rec, ctx).ok).toBe(false)
    expect(checkKey('garbage', rec, ctx)).toEqual({ ok: false, refusal: 'malformed' })
  })
  it('never exposes the hash or value in the public view', () => {
    const { k, rec } = record()
    const v = JSON.stringify(publicView(rec))
    expect(v).not.toContain(rec.hash)
    expect(v).not.toContain(k.value)
    expect(v).toContain(rec.prefix)
  })
  it('needs a session to mint and a sane label', () => {
    expect(() => assertCanMint({ kind: 'key' })).toThrow(/session/)
    expect(() => assertCanMint({ kind: 'session' })).not.toThrow()
    expect(() => validateLabel('  ')).toThrow()
    expect(validateLabel(' ci ')).toBe('ci')
  })
})

describe('scopes', () => {
  it('refuses unknown and admin scopes, dedupes', () => {
    expect(() => validateScopes(['nope:read'])).toThrow(ScopeError)
    expect(() => validateScopes(['key:write'])).toThrow(/not available/)
    expect(() => validateScopes([])).toThrow()
    expect(validateScopes(['row:read', 'row:read', 'page:read'])).toEqual(['page:read', 'row:read'])
  })
  it('write implies read', () => {
    expect([...expandScopes(['row:write'])].sort()).toEqual(['row:read', 'row:write'])
    expect(isWidening(['row:write'], ['row:read'])).toBe(false)
    expect(isWidening(['row:read'], ['row:write'])).toBe(true)
  })
  it('intersects key scopes with the role and names the first missing scope', () => {
    expect(() => authorizeScopes(['row:read'], ['row:read'], () => true)).not.toThrow()
    try {
      authorizeScopes(['row:read'], ['row:read', 'page:write', 'deck:write'], () => true)
      expect.fail()
    } catch (e) {
      expect((e as ScopeError).scope).toBe('page:write')
    }
    expect(() => authorizeScopes(['row:write'], ['row:write'], () => false)).toThrow(/role/)
  })
})

describe('rate limits', () => {
  const key = { kind: 'key', keyId: 'k', workspaceId: 'w' } as const
  it('counts down, refuses with a retry hint equal to the reset', () => {
    const l = new ApiLimiter()
    let d = l.check(key, 'write', 0)
    expect(d.remaining).toBe(API_LIMITS.keyWrite - 1)
    for (let i = 1; i < API_LIMITS.keyWrite; i++) d = l.check(key, 'write', 10)
    expect(d.remaining).toBe(0)
    const r = l.check(key, 'write', 20_000)
    expect(r.allowed).toBe(false)
    expect(r.retryAfter).toBe(r.resetAt - 20)
    expect(rateHeaders(r)['retry-after']).toBe(String(r.retryAfter))
  })
  it('keeps reads and writes, and sessions and keys, independent', () => {
    const l = new ApiLimiter()
    for (let i = 0; i < API_LIMITS.keyWrite; i++) l.check(key, 'write', 0)
    expect(l.check(key, 'write', 1).allowed).toBe(false)
    expect(l.check(key, 'read', 1).allowed).toBe(true)
    expect(l.check({ kind: 'session', sessionId: 's', workspaceId: 'w' }, 'write', 1).allowed).toBe(
      true,
    )
  })
  it('resets after the window and grows it for a hammering client', () => {
    const l = new ApiLimiter()
    for (let i = 0; i < API_LIMITS.keyWrite; i++) l.check(key, 'write', 0)
    let grew = false
    for (let i = 0; i < API_LIMITS.hammerAfter + 2; i++)
      grew = grew || l.check(key, 'write', 100).windowGrew === true
    expect(grew).toBe(true)
    expect(l.check(key, 'write', 61_000).allowed).toBe(true) // the first window ended
    for (let i = 0; i < API_LIMITS.keyWrite; i++) l.check(key, 'write', 61_001)
    const r = l.check(key, 'write', 61_002)
    expect(r.resetAt - 61).toBeGreaterThan(60) // the new window is longer than a minute
  })
  it('applies the stricter workspace bucket', () => {
    const l = new ApiLimiter()
    let last = l.check({ kind: 'key', keyId: 'a', workspaceId: 'w' }, 'write', 0)
    for (let i = 0; i < 5; i++)
      last = l.check({ kind: 'key', keyId: `k${i}`, workspaceId: 'w2' }, 'write', 0)
    expect(last.remaining).toBeLessThanOrEqual(API_LIMITS.keyWrite)
  })
})

describe('errors and cursors', () => {
  it('shapes errors, hides server detail, equal not-found', () => {
    const e = apiError('validation', 'Bad', 'req_1', { field: 'title' })
    expect(e.status).toBe(422)
    expect(e.headers['x-request-id']).toBe('req_1')
    const s = apiError('boom', 'stack at /srv/app.ts', 'req_2', { field: 'x' })
    expect(s.status).toBe(500)
    expect(JSON.stringify(s.body)).not.toContain('/srv')
    expect(notFound('r').body.code).toBe('not_found')
    expect(unauthenticated('r').status).toBe(401)
  })
  it('round-trips cursors and pages stably', () => {
    const c = encodeCursor({ t: 5, id: 'a|b' })
    expect(decodeCursor(c)).toEqual({ t: 5, id: 'a|b' })
    expect(decodeCursor('!!')).toBeNull()
    const items = [1, 2, 3, 4, 5].map((n) => ({ id: `i${n}`, t: Math.ceil(n / 2) }))
    const p1 = pageAfter(items, undefined, 2) as { items: typeof items; next: string | null }
    expect(p1.items.map((i) => i.id)).toEqual(['i1', 'i2'])
    const p2 = pageAfter(items, p1.next!, 2) as { items: typeof items; next: string | null }
    expect(p2.items.map((i) => i.id)).toEqual(['i3', 'i4'])
    const p3 = pageAfter(items, p2.next!, 2) as { items: typeof items; next: string | null }
    expect(p3.items.map((i) => i.id)).toEqual(['i5'])
    expect(p3.next).toBeNull()
    expect(pageAfter(items, 'zzz', 2)).toEqual({ error: 'bad_cursor' })
  })
})
