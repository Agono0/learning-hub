/**
 * Who is asking (L5): every credential path, with a fake clock and an in-memory lookup. The point
 * of the suite is what must NOT authenticate: an unknown token, a stale one, a forged hint.
 */
import { describe, expect, it } from 'vitest'
import {
  CAP_ALL,
  claimMatches,
  generateSessionToken,
  hasCapability,
  hashSessionToken,
  intersectCapabilities,
  looksLikeSessionToken,
  resolvePrincipal,
  type AuthSession,
  type KeyLookup,
  type PrincipalLookup,
} from '../src/auth/index'

const NOW = Date.parse('2026-12-01T10:00:00.000Z')
const DAY = 86_400_000
const OWNER = 'owner_abc'

function session(over: Partial<AuthSession> = {}): AuthSession {
  return {
    id: 'sess1',
    actorId: OWNER,
    kind: 'browser',
    deviceLabel: 'Chrome',
    region: null,
    createdAt: new Date(NOW - DAY).toISOString(),
    lastSeenAt: new Date(NOW - DAY).toISOString(),
    absoluteExpiresAt: new Date(NOW + 29 * DAY).toISOString(),
    revokedAt: null,
    revokedReason: null,
    persistent: false,
    ...over,
  }
}

function lookup(opts: {
  owner?: string | null
  sessions?: Record<string, AuthSession>
  key?: KeyLookup
  belongs?: boolean
  /** What the key holder's seat carries. Absent means the seat holds nothing. */
  seat?: readonly string[]
}): PrincipalLookup & { touched: string[] } {
  const touched: string[] = []
  return {
    touched,
    sessionByTokenHash: (h) => opts.sessions?.[h] ?? null,
    touchSession: (id) => void touched.push(id),
    authenticateKey: () => opts.key ?? { ok: false, reason: 'unknown' },
    ownerActorId: () => (opts.owner === undefined ? OWNER : opts.owner),
    actorOwnsOrBelongs: () => opts.belongs ?? true,
    seatCapabilities: () => opts.seat ?? [],
  }
}

describe('session tokens', () => {
  it('are 256 random bits and only their hash identifies them', () => {
    const t = generateSessionToken()
    expect(looksLikeSessionToken(t)).toBe(true)
    expect(generateSessionToken()).not.toBe(t)
    expect(hashSessionToken(t)).toMatch(/^[0-9a-f]{64}$/)
    expect(hashSessionToken(t)).not.toBe(hashSessionToken(`${t}x`))
  })
  it('reject the wrong shape before any lookup', () => {
    expect(looksLikeSessionToken('abc')).toBe(false)
    expect(looksLikeSessionToken('lhs_short')).toBe(false)
  })
})

describe('resolvePrincipal', () => {
  it('refuses when nothing was presented', () => {
    const r = resolvePrincipal({}, lookup({}), NOW)
    expect(r).toEqual({ ok: false, refusal: 'no_credentials' })
  })

  it('accepts a live session and touches it', () => {
    const token = generateSessionToken()
    const l = lookup({ sessions: { [hashSessionToken(token)]: session() } })
    const r = resolvePrincipal({ sessionToken: token }, l, NOW)
    expect(r.ok && r.principal.actorId).toBe(OWNER)
    expect(r.ok && r.principal.via).toBe('session')
    expect(r.ok && r.principal.capabilities).toEqual([CAP_ALL])
    expect(l.touched).toEqual(['sess1'])
  })

  it('refuses an unknown, revoked, idle-expired and absolute-expired session', () => {
    const token = generateSessionToken()
    const h = hashSessionToken(token)
    expect(resolvePrincipal({ sessionToken: token }, lookup({}), NOW)).toEqual({
      ok: false,
      refusal: 'session_unknown',
    })
    const revoked = lookup({
      sessions: { [h]: session({ revokedAt: new Date(NOW).toISOString() }) },
    })
    expect(resolvePrincipal({ sessionToken: token }, revoked, NOW)).toEqual({
      ok: false,
      refusal: 'session_revoked',
    })
    const idle = lookup({
      sessions: { [h]: session({ lastSeenAt: new Date(NOW - 15 * DAY).toISOString() }) },
    })
    expect(resolvePrincipal({ sessionToken: token }, idle, NOW)).toEqual({
      ok: false,
      refusal: 'session_expired',
    })
    const absolute = lookup({
      sessions: { [h]: session({ absoluteExpiresAt: new Date(NOW - 1).toISOString() }) },
    })
    expect(resolvePrincipal({ sessionToken: token }, absolute, NOW)).toEqual({
      ok: false,
      refusal: 'session_expired',
    })
    expect(idle.touched).toEqual([])
  })

  it('does not touch a refused session, so a dead session never gets its clock moved', () => {
    const token = generateSessionToken()
    const l = lookup({
      sessions: { [hashSessionToken(token)]: session({ revokedAt: new Date(NOW).toISOString() }) },
    })
    resolvePrincipal({ sessionToken: token }, l, NOW)
    expect(l.touched).toEqual([])
  })

  it('admits a session that belongs to someone other than the owner, carrying its seat capabilities', () => {
    const token = generateSessionToken()
    const l = lookup({
      seat: ['content.read'],
      sessions: {
        [hashSessionToken(token)]: session({ actorId: 'someone', workspaceId: 'ws1' }),
      },
    })
    const r = resolvePrincipal({ sessionToken: token }, l, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.principal.actorId).toBe('someone')
    // What the actor may DO comes from the seat they hold in the workspace the session was started
    // in, and from nothing else: this used to be empty for every non-owner, so a member route that
    // named a capability refused the member one line after `allowMember` let them in (#2860).
    expect(r.principal.capabilities).toEqual(['content.read'])
    expect(hasCapability(r.principal, 'content.read')).toBe(true)
    expect(hasCapability(r.principal, 'content.edit')).toBe(false)
    expect(l.touched).toHaveLength(1)
  })

  it('admits a member session with no seat, and it carries nothing', () => {
    const token = generateSessionToken()
    const l = lookup({
      sessions: { [hashSessionToken(token)]: session({ actorId: 'someone', workspaceId: 'ws1' }) },
    })
    const r = resolvePrincipal({ sessionToken: token }, l, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.principal.capabilities).toEqual([])
    expect(hasCapability(r.principal, 'content.read')).toBe(false)
  })

  it('still gives the owner every capability', () => {
    const token = generateSessionToken()
    const l = lookup({ sessions: { [hashSessionToken(token)]: session({ actorId: OWNER }) } })
    const r = resolvePrincipal({ sessionToken: token }, l, NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.principal.capabilities).toEqual([CAP_ALL])
  })

  it('refuses every session before an owner exists', () => {
    const token = generateSessionToken()
    const l = lookup({ owner: null, sessions: { [hashSessionToken(token)]: session() } })
    expect(resolvePrincipal({ sessionToken: token }, l, NOW).ok).toBe(false)
  })

  it('a bad cookie is never rescued by a good bearer header', () => {
    const l = lookup({
      key: { ok: true, actorId: OWNER, workspaceId: 'ws', scopes: ['pages:read'], keyId: 'k' },
    })
    const r = resolvePrincipal({ sessionToken: 'lhs_nope', bearerToken: 'lhk_x_y' }, l, NOW)
    expect(r.ok).toBe(false)
  })

  describe('in-process', () => {
    it('speaks for the owner once the device is set up', () => {
      const r = resolvePrincipal({ inProcess: true }, lookup({}), NOW)
      expect(r.ok && r.principal.via).toBe('in_process')
      expect(r.ok && r.principal.actorId).toBe(OWNER)
    })
    it('is refused, not defaulted to local, before an owner exists', () => {
      expect(resolvePrincipal({ inProcess: true }, lookup({ owner: null }), NOW)).toEqual({
        ok: false,
        refusal: 'owner_uninitialized',
      })
    })
  })

  describe('bearer keys', () => {
    it('are narrowed to their scopes, listed in the emitted sorted order, and pinned to their workspace', () => {
      const l = lookup({
        key: { ok: true, actorId: OWNER, workspaceId: 'ws1', scopes: ['page:read'], keyId: 'k1' },
      })
      const r = resolvePrincipal({ bearerToken: 'lhk_a_b' }, l, NOW)
      // A scope is translated to the capabilities a route asks for (SCOPE_CAPABILITIES).
      expect(r.ok && r.principal.capabilities).toEqual(['capture.read', 'content.read'])
      expect(r.ok && r.principal.workspaceId).toBe('ws1')
      expect(r.ok && hasCapability(r.principal, 'content.edit')).toBe(false)
    })
    it('an unknown scope string grants nothing (fails closed)', () => {
      const l = lookup({
        key: { ok: true, actorId: OWNER, workspaceId: 'ws1', scopes: ['pages:read'], keyId: 'k1' },
      })
      const r = resolvePrincipal({ bearerToken: 'lhk_a_b' }, l, NOW)
      expect(r.ok && r.principal.capabilities).toEqual([])
    })
    it('never widen: a member key holds nothing when the seat holds nothing', () => {
      const l = lookup({
        key: { ok: true, actorId: 'member', workspaceId: 'ws1', scopes: ['*'], keyId: 'k2' },
      })
      const r = resolvePrincipal({ bearerToken: 'lhk_a_b' }, l, NOW)
      expect(r.ok && r.principal.capabilities).toEqual([])
    })
    it('an owner-issued key is never the owner', () => {
      const l = lookup({
        key: { ok: true, actorId: OWNER, workspaceId: 'ws1', scopes: ['page:read'], keyId: 'k1' },
      })
      const r = resolvePrincipal({ bearerToken: 'lhk_a_b' }, l, NOW)
      expect(r.ok && r.principal.isOwner).toBe(false)
      expect(r.ok && r.principal.capabilities).toEqual(['capture.read', 'content.read'])
    })
    it('an owner session remains the owner', () => {
      const token = generateSessionToken()
      const l = lookup({ sessions: { [hashSessionToken(token)]: session({ actorId: OWNER }) } })
      const r = resolvePrincipal({ sessionToken: token }, l, NOW)
      expect(r.ok && r.principal.isOwner).toBe(true)
    })
    it('a member key holds what its scopes grant inside its seat (#2861)', () => {
      // Before this, every non-owner key held nothing at all: the bound was owner-or-nothing, so a
      // key holding `page:read` was refused for `content.read` with a message naming `page:read`.
      const l = lookup({
        seat: ['capture.read', 'content.edit', 'content.read'],
        key: {
          ok: true,
          actorId: 'member',
          workspaceId: 'ws1',
          scopes: ['page:read'],
          keyId: 'k2',
        },
      })
      const r = resolvePrincipal({ bearerToken: 'lhk_a_b' }, l, NOW)
      expect(r.ok && r.principal.capabilities).toEqual(['capture.read', 'content.read'])
      expect(r.ok && hasCapability(r.principal, 'content.read')).toBe(true)
      // The seat is wider than the scopes, and the key still does not reach past its own scopes.
      expect(r.ok && hasCapability(r.principal, 'content.edit')).toBe(false)
    })
    it('a member key cannot reach past its seat', () => {
      const l = lookup({
        seat: ['capture.read'],
        key: {
          ok: true,
          actorId: 'member',
          workspaceId: 'ws1',
          scopes: ['page:read'],
          keyId: 'k2',
        },
      })
      const r = resolvePrincipal({ bearerToken: 'lhk_a_b' }, l, NOW)
      expect(r.ok && r.principal.capabilities).toEqual(['capture.read'])
    })
    it('die with the seat: a removed principal is refused', () => {
      const l = lookup({
        belongs: false,
        key: { ok: true, actorId: OWNER, workspaceId: 'ws1', scopes: ['*'], keyId: 'k3' },
      })
      expect(resolvePrincipal({ bearerToken: 'lhk_a_b' }, l, NOW)).toMatchObject({
        ok: false,
        refusal: 'key_refused',
      })
    })
    it('surface the key refusal', () => {
      expect(resolvePrincipal({ bearerToken: 'lhk_a_b' }, lookup({}), NOW)).toMatchObject({
        ok: false,
        refusal: 'key_refused',
        detail: 'unknown',
      })
    })
  })
})

describe('capabilities', () => {
  it('intersect: only what both sides allow', () => {
    expect(intersectCapabilities(['*'], ['a', 'b'])).toEqual(['a', 'b'])
    expect(intersectCapabilities(['a', 'c'], ['a', 'b'])).toEqual(['a'])
    expect(intersectCapabilities(['pages:*'], ['pages:read', 'forms:read'])).toEqual(['pages:read'])
    expect(intersectCapabilities(['a'], [])).toEqual([])
  })
  it('match by exact name or area wildcard', () => {
    expect(hasCapability({ capabilities: ['pages:*'] }, 'pages:write')).toBe(true)
    expect(hasCapability({ capabilities: ['pages:*'] }, 'forms:write')).toBe(false)
    expect(hasCapability({ capabilities: [] }, 'x')).toBe(false)
  })
})

describe('claimMatches', () => {
  it('accepts an absent claim and an equal claim, refuses a different one', () => {
    expect(claimMatches({ actorId: OWNER }, undefined)).toBe(true)
    expect(claimMatches({ actorId: OWNER }, '')).toBe(true)
    expect(claimMatches({ actorId: OWNER }, OWNER)).toBe(true)
    expect(claimMatches({ actorId: OWNER }, 'local')).toBe(false)
  })
})
