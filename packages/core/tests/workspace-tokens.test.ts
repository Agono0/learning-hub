import { describe, expect, it } from 'vitest'
import {
  TOKEN_SCOPES,
  TOKEN_STALE_AFTER_DAYS,
  applySuspensionToToken,
  describeOwnerRevocation,
  evaluateTokenUse,
  mintToken,
  narrowTokenScopes,
  restoreAfterSuspension,
  revokeAllForRemoval,
  tokenListRow,
  type TokenOwner,
  type WorkspaceToken,
} from '../src/workspace/tokens'

const now = 1_766_000_000_000
const owner = (caps: string[], suspended = false, present = true): TokenOwner => ({
  id: 'm1',
  capabilities: caps,
  suspended,
  present,
})
const all = [...TOKEN_SCOPES] as string[]

const token = (over: Partial<WorkspaceToken> = {}): WorkspaceToken => ({
  id: 't1',
  memberId: 'm1',
  name: 'ci',
  scopes: ['workspace.read'],
  expiresAtMs: null,
  createdAtMs: now - 1000,
  lastUsedAtMs: null,
  revokedAtMs: null,
  disabledAtMs: null,
  ...over,
})

describe('minting (PAT-001 rules 1-3, 8)', () => {
  it('mints with a name, scopes, expiry and owner, and reports the secret shown once', () => {
    const r = mintToken({
      owner: owner(all),
      actorKind: 'session',
      name: ' ci ',
      scopes: ['workspace.read', 'workspace.export'],
      expiresAtMs: now + 86_400_000,
      nowMs: now,
      policy: { maxLifetimeDays: 90 },
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.token.name).toBe('ci')
    expect(r.token.memberId).toBe('m1')
    expect(r.secretShownOnce).toBe(true)
  })

  it('refuses a scope the member cannot exercise', () => {
    const r = mintToken({
      owner: owner(['workspace.read']),
      actorKind: 'session',
      name: 'ci',
      scopes: ['workspace.read', 'billing.read'],
      expiresAtMs: null,
      nowMs: now,
      policy: { maxLifetimeDays: null },
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.reason).toBe('scope-beyond-member')
  })

  it('refuses an expiry past the workspace maximum and requires one when the workspace does', () => {
    const base = {
      owner: owner(all),
      actorKind: 'session' as const,
      name: 'ci',
      scopes: ['workspace.read'],
      nowMs: now,
      policy: { maxLifetimeDays: 30 },
    }
    const tooLong = mintToken({ ...base, expiresAtMs: now + 31 * 86_400_000 })
    const missing = mintToken({ ...base, expiresAtMs: null })
    expect(tooLong.ok).toBe(false)
    expect(missing.ok).toBe(false)
    if (tooLong.ok || missing.ok) return
    expect(tooLong.reason).toBe('beyond-max-lifetime')
    expect(missing.reason).toBe('expiry-required')
  })

  it('refuses a token minting a token', () => {
    const r = mintToken({
      owner: owner(all),
      actorKind: 'token',
      name: 'second',
      scopes: ['workspace.read'],
      expiresAtMs: null,
      nowMs: now,
      policy: { maxLifetimeDays: null },
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.reason).toBe('token-cannot-mint')
  })
})

describe('use and role drops (PAT-001 rules 5 and 6)', () => {
  it('narrows at use time when the role drops, without touching the token', () => {
    const t = token({ scopes: ['workspace.read', 'billing.read'] })
    const v = evaluateTokenUse({ token: t, owner: owner(['workspace.read']), nowMs: now })
    expect(v.allowed).toBe(true)
    if (!v.allowed) return
    expect(v.scopes).toEqual(['workspace.read'])
    expect(t.scopes).toEqual(['workspace.read', 'billing.read'])
  })

  it('disables on suspension and restores without deleting', () => {
    const suspended = applySuspensionToToken(token(), now)
    expect(
      evaluateTokenUse({ token: suspended, owner: owner(all, true), nowMs: now }),
    ).toMatchObject({
      allowed: false,
      reason: 'disabled',
    })
    const restored = restoreAfterSuspension(suspended)
    expect(restored.disabledAtMs).toBeNull()
    expect(restored.revokedAtMs).toBeNull()
  })

  it('refuses an expired or revoked token, and one whose member left', () => {
    expect(
      evaluateTokenUse({ token: token({ expiresAtMs: now - 1 }), owner: owner(all), nowMs: now }),
    ).toMatchObject({ allowed: false, reason: 'expired' })
    expect(
      evaluateTokenUse({ token: token({ revokedAtMs: now }), owner: owner(all), nowMs: now }),
    ).toMatchObject({ allowed: false, reason: 'revoked' })
    expect(
      evaluateTokenUse({ token: token(), owner: owner(all, false, false), nowMs: now }),
    ).toMatchObject({ allowed: false, reason: 'member-absent' })
  })
})

describe('narrowing, removal and the owner list (PAT-001 rules 4, 7, 9; PAT-002 rule 2)', () => {
  it('allows narrowing and refuses widening', () => {
    const narrowed = narrowTokenScopes(token({ scopes: ['workspace.read', 'workspace.export'] }), [
      'workspace.read',
    ])
    expect(narrowed.ok).toBe(true)
    const widened = narrowTokenScopes(token(), ['workspace.read', 'billing.read'])
    expect(widened.ok).toBe(false)
    if (widened.ok) return
    expect(widened.reason).toBe('widening')
  })

  it('revokes every token on removal and names name and scopes, never a secret', () => {
    const revocations = revokeAllForRemoval([
      token({ id: 't1', name: 'ci' }),
      token({ id: 't2', name: 'laptop', revokedAtMs: now }),
    ])
    expect(revocations).toHaveLength(1)
    expect(revocations[0]).toMatchObject({
      tokenId: 't1',
      tokenName: 'ci',
      reason: 'member-removed',
    })
    expect(JSON.stringify(revocations)).not.toMatch(/secret/i)
  })

  it("requires a stated reason to revoke another member's token", () => {
    expect(() => describeOwnerRevocation({ token: token(), reason: 'because' })).toThrow(
      /stated reason/,
    )
    expect(describeOwnerRevocation({ token: token(), reason: 'policy' })).toMatchObject({
      reason: 'policy',
    })
  })

  it('marks a token unused for the stale window', () => {
    const fresh = tokenListRow(token({ lastUsedAtMs: now - 1000 }), now)
    const stale = tokenListRow(
      token({ lastUsedAtMs: now - (TOKEN_STALE_AFTER_DAYS + 1) * 86_400_000 }),
      now,
    )
    expect(fresh.stale).toBe(false)
    expect(stale.stale).toBe(true)
    expect(Object.keys(fresh)).not.toContain('secret')
  })
})
