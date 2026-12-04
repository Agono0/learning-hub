/**
 * WS-1 / spec 15.95 (PAT-001, PAT-002): the workspace's side of a personal access token - who may
 * mint one, what the workspace can see and revoke, and what happens when a member's role drops, is
 * suspended or leaves. The token itself is `core/permissions/tokens`; these are the workspace
 * rules on top.
 */
import { describe, expect, it } from 'vitest'
import {
  REVOCATION_REASONS,
  TOKEN_MAX_LIFETIME_DAYS,
  mintDecision,
  narrowScopes,
  removalRevocation,
  revokeDecision,
  revokedTokenError,
  scopesAtUse,
  tokenCanMintToken,
  type WorkspaceTokenFacts,
} from '../src/workspace/tokens'

const member = ['pages.read', 'pages.write', 'decks.read']

describe('minting (PAT-001 rules 1 to 3)', () => {
  it('lets a member mint within their own permissions', () => {
    expect(
      mintDecision({
        isMember: true,
        requestedScopes: ['pages.read'],
        memberPermissions: member,
        lifetimeDays: 30,
        workspaceMaxLifetimeDays: null,
      }),
    ).toEqual({ ok: true })
  })

  it('refuses a non-member', () => {
    const r = mintDecision({
      isMember: false,
      requestedScopes: ['pages.read'],
      memberPermissions: member,
      lifetimeDays: 30,
      workspaceMaxLifetimeDays: null,
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.code).toBe('not_a_member')
  })

  it('refuses a scope the member does not hold', () => {
    const r = mintDecision({
      isMember: true,
      requestedScopes: ['pages.read', 'admin.export'],
      memberPermissions: member,
      lifetimeDays: 30,
      workspaceMaxLifetimeDays: null,
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.code).toBe('token_scope_too_broad')
    expect(r.reason).toContain('admin.export')
  })

  it('caps the lifetime at the workspace maximum and states the limit', () => {
    const r = mintDecision({
      isMember: true,
      requestedScopes: ['pages.read'],
      memberPermissions: member,
      lifetimeDays: 90,
      workspaceMaxLifetimeDays: 30,
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.code).toBe('token_lifetime_capped')
    expect(r.reason).toContain('30')
  })

  it('never exceeds the platform maximum', () => {
    const r = mintDecision({
      isMember: true,
      requestedScopes: ['pages.read'],
      memberPermissions: member,
      lifetimeDays: TOKEN_MAX_LIFETIME_DAYS + 1,
      workspaceMaxLifetimeDays: null,
    })
    expect(r.ok).toBe(false)
  })
})

describe('narrowing and widening (PAT-001 rule 4)', () => {
  it('narrows in place', () => {
    expect(narrowScopes(['pages.read', 'pages.write'], ['pages.read'])).toEqual({
      ok: true,
      scopes: ['pages.read'],
    })
  })

  it('refuses widening and asks for a new token', () => {
    const r = narrowScopes(['pages.read'], ['pages.read', 'decks.read'])
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.code).toBe('token_scope_widening')
  })
})

describe('live evaluation at use time (PAT-001 rules 5 and 6)', () => {
  it('intersects the stored scopes with the permissions the member holds now', () => {
    const r = scopesAtUse({
      memberSuspended: false,
      tokenScopes: ['pages.read', 'admin.export'],
      memberPermissions: ['pages.read'],
    })
    expect(r.disabled).toBe(false)
    expect(r.effectiveScopes).toEqual(['pages.read'])
  })

  it('disables a suspended member’s tokens without deleting them', () => {
    const r = scopesAtUse({
      memberSuspended: true,
      tokenScopes: ['pages.read'],
      memberPermissions: ['pages.read'],
    })
    expect(r.disabled).toBe(true)
    expect(r.effectiveScopes).toEqual([])
  })
})

describe('removal (PAT-001 rule 7)', () => {
  const tokens: WorkspaceTokenFacts[] = [
    { name: 'ci', scopes: ['pages.read'], expiresAt: null, revokedAt: null },
    { name: 'old', scopes: ['decks.read'], expiresAt: null, revokedAt: '2026-01-01' },
  ]

  it('revokes the live tokens and audits by name and scope, never by secret', () => {
    const r = removalRevocation(tokens)
    expect(r.revoke).toEqual(['ci'])
    expect(r.auditEntries).toEqual([
      { tokenName: 'ci', scopes: ['pages.read'], namesSecret: false },
    ])
  })
})

describe('a token cannot mint a token (PAT-001 rule 8)', () => {
  it('is false, always', () => {
    expect(tokenCanMintToken()).toBe(false)
  })
})

describe('revocation by an owner (PAT-002)', () => {
  it('needs a reason from the closed list when it is another member’s token', () => {
    const r = revokeDecision({
      actorIsOwner: true,
      actorIsTokenOwner: false,
      reason: 'because',
    })
    expect(r.ok).toBe(false)
    if (r.ok) return
    expect(r.code).toBe('reason_required')
  })

  it('revokes with a stated reason and notifies the member', () => {
    const r = revokeDecision({
      actorIsOwner: true,
      actorIsTokenOwner: false,
      reason: REVOCATION_REASONS[0],
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.notifyMember).toBe(true)
    expect(r.audit.namesSecret).toBe(false)
  })

  it('an owner revoking another owner’s token passes the same reason step', () => {
    const r = revokeDecision({
      actorIsOwner: true,
      actorIsTokenOwner: false,
      reason: 'policy',
    })
    expect(r.ok).toBe(true)
  })

  it('a member revoking their own token needs no reason and sends no notice', () => {
    const r = revokeDecision({
      actorIsOwner: false,
      actorIsTokenOwner: true,
      reason: '',
    })
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.notifyMember).toBe(false)
  })

  it('a plain member cannot revoke another member’s token', () => {
    const r = revokeDecision({
      actorIsOwner: false,
      actorIsTokenOwner: false,
      reason: 'policy',
    })
    expect(r.ok).toBe(false)
  })

  it('the caller afterwards sees a plain invalid-token error', () => {
    expect(revokedTokenError()).toEqual({ error: 'invalid_token', saysRevoked: false })
  })
})
