import { describe, expect, it } from 'vitest'
import {
  LINK_TOKEN_BYTES,
  audienceWidens,
  checkGrantCeiling,
  checkLinkRole,
  decideMove,
  expiryFromChoice,
  grantableRoles,
  hashLinkToken,
  linkStateKey,
  newLinkToken,
  remainingLabel,
  resolveLink,
  type Audience,
} from '../src/access'

describe('grant ceiling (PRM-107)', () => {
  const base = {
    actorRole: 'admin' as const,
    actorCapabilities: ['members.role'],
    actorIsServiceToken: false,
    targetRole: 'editor' as const,
    existingRole: null,
  }
  it('lets an admin grant editor and refuses owner', () => {
    expect(checkGrantCeiling(base)).toEqual({ ok: true })
    expect(checkGrantCeiling({ ...base, targetRole: 'owner' })).toEqual({
      ok: false,
      reason: 'owner_not_grantable',
    })
  })
  it('refuses a role above the actor with grant_ceiling', () => {
    expect(
      checkGrantCeiling({
        ...base,
        actorRole: 'editor',
        actorCapabilities: ['sharing.invite'],
        targetRole: 'admin',
      }),
    ).toEqual({ ok: false, reason: 'grant_ceiling' })
  })
  it('refuses editing a grant that is already above the actor', () => {
    expect(
      checkGrantCeiling({
        ...base,
        actorRole: 'editor',
        actorCapabilities: ['sharing.invite'],
        targetRole: 'viewer',
        existingRole: 'admin',
      }),
    ).toEqual({ ok: false, reason: 'grant_ceiling' })
  })
  it('refuses a service token and an actor without the capability', () => {
    expect(checkGrantCeiling({ ...base, actorIsServiceToken: true }).ok).toBe(false)
    expect(checkGrantCeiling({ ...base, actorCapabilities: ['content.edit'] })).toEqual({
      ok: false,
      reason: 'no_capability',
    })
    expect(checkGrantCeiling({ ...base, actorRole: null })).toEqual({
      ok: false,
      reason: 'no_capability',
    })
  })
  it('lists the roles the dialog may offer', () => {
    const all = ['owner', 'admin', 'editor', 'commenter', 'viewer'] as const
    expect(grantableRoles('editor', all)).toEqual(['editor', 'commenter', 'viewer'])
    expect(grantableRoles('owner', all)).toEqual(['admin', 'editor', 'commenter', 'viewer'])
    expect(grantableRoles(null, all)).toEqual([])
  })
})

describe('share links (PRM-010, PRM-011)', () => {
  it('never lets a link carry editor or above', () => {
    expect(checkLinkRole('viewer')).toEqual({ ok: true, role: 'viewer' })
    expect(checkLinkRole('commenter')).toEqual({ ok: true, role: 'commenter' })
    for (const r of ['editor', 'admin', 'owner', '']) {
      expect(checkLinkRole(r)).toEqual({ ok: false, error: 'link_role_not_allowed' })
    }
  })
  it('computes expiry from the server clock', () => {
    expect(expiryFromChoice('never', 5)).toBeNull()
    expect(expiryFromChoice('1d', 1000)).toBe(1000 + 86_400_000)
    expect(expiryFromChoice('7d', 0)).toBe(7 * 86_400_000)
    expect(expiryFromChoice('30d', 0)).toBe(30 * 86_400_000)
  })
  it('mints an unpadded url safe token of 256 bits and stores only a hash', async () => {
    const t = newLinkToken((n) => new Uint8Array(n).fill(251))
    expect(t).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(t.length).toBe(Math.ceil((LINK_TOKEN_BYTES * 4) / 3))
    const h = await hashLinkToken(t)
    expect(h).toMatch(/^[0-9a-f]{64}$/)
    expect(h).not.toContain(t)
  })
  it('answers the same for unknown, revoked and expired links', async () => {
    const token = 'tok-1'
    const tokenHash = await hashLinkToken(token)
    const live = { tokenHash, role: 'viewer' as const, expiresAtMs: 200, revokedAtMs: null }
    expect(await resolveLink(token, [live], 100)).toEqual({ active: true, role: 'viewer' })
    const unknown = await resolveLink('other', [live], 100)
    const revoked = await resolveLink(token, [{ ...live, revokedAtMs: 50 }], 100)
    const expired = await resolveLink(token, [live], 200)
    expect(unknown).toEqual({ active: false })
    expect(revoked).toEqual(unknown)
    expect(expired).toEqual(unknown)
  })
  it('keeps the same token when the role changes', async () => {
    const token = 'tok-2'
    const tokenHash = await hashLinkToken(token)
    const row = { tokenHash, role: 'viewer' as const, expiresAtMs: null, revokedAtMs: null }
    expect(await resolveLink(token, [row], 1)).toEqual({ active: true, role: 'viewer' })
    expect(await resolveLink(token, [{ ...row, role: 'commenter' }], 2)).toEqual({
      active: true,
      role: 'commenter',
    })
  })
  it('states the link state and the remaining time in words', () => {
    expect(linkStateKey(false)).toBe('access.link.off')
    expect(linkStateKey(true)).toBe('access.link.on')
    expect(remainingLabel(null, 0)).toEqual({ unit: 'never', n: 0 })
    expect(remainingLabel(10, 10)).toEqual({ unit: 'expired', n: 0 })
    expect(remainingLabel(6 * 86_400_000 + 5, 0)).toEqual({ unit: 'days', n: 6 })
    expect(remainingLabel(5 * 3_600_000, 0)).toEqual({ unit: 'hours', n: 5 })
    expect(remainingLabel(1000, 0)).toEqual({ unit: 'minutes', n: 1 })
  })
})

describe('moving a page (PRM-015)', () => {
  const aud = (people: [string, 'viewer' | 'editor'][], linkOn = false): Audience => ({
    people: new Map(people),
    linkOn,
  })
  it('widens when a person gains access, a higher role, or a link is added', () => {
    expect(
      audienceWidens(
        aud([['a', 'viewer']]),
        aud([
          ['a', 'viewer'],
          ['b', 'viewer'],
        ]),
      ),
    ).toBe(true)
    expect(audienceWidens(aud([['a', 'viewer']]), aud([['a', 'editor']]))).toBe(true)
    expect(audienceWidens(aud([['a', 'viewer']]), aud([['a', 'viewer']], true))).toBe(true)
  })
  it('does not widen when access narrows or stays equal', () => {
    expect(
      audienceWidens(
        aud([
          ['a', 'editor'],
          ['b', 'viewer'],
        ]),
        aud([['a', 'viewer']]),
      ),
    ).toBe(false)
    expect(audienceWidens(aud([['a', 'viewer']], true), aud([['a', 'viewer']]))).toBe(false)
  })
  it('needs a confirmation only when widening, and refuses another workspace', () => {
    const before = aud([['a', 'viewer']])
    const wider = aud([
      ['a', 'viewer'],
      ['b', 'viewer'],
    ])
    expect(decideMove({ fromWorkspaceId: 'w', toWorkspaceId: 'w', before, after: wider })).toEqual({
      ok: true,
      widens: true,
      needsConfirm: true,
    })
    expect(
      decideMove({ fromWorkspaceId: 'w', toWorkspaceId: 'w', before: wider, after: before }),
    ).toEqual({
      ok: true,
      widens: false,
      needsConfirm: false,
    })
    expect(decideMove({ fromWorkspaceId: 'w', toWorkspaceId: 'x', before, after: wider })).toEqual({
      ok: false,
      error: 'cross_workspace_move',
    })
  })
})
