/**
 * Principal states, limits and the access cache (spec 11 PRM-101, PRM-102,
 * PRM-106, PRM-107, PRM-108).
 */
import { describe, expect, it } from 'vitest'
import {
  ACCESS_CACHE_TTL_MS,
  checkGuestLimit,
  checkMemberLimit,
  decidePrincipalMerge,
  emailAuditToken,
  isCacheFresh,
  isDowngrade,
  limitsForPlan,
  memberUsage,
  normalizeEmail,
  normalizeHandle,
  principalStateAccess,
  principalStateOf,
  validateHandle,
} from '@learning-hub/core/workspace'
import { checkGrantCeiling, grantableRoles, roleRank } from '../src/access'

describe('PRM-101 principal identity', () => {
  it('normalizes the address to lowercase and trimmed', () => {
    expect(normalizeEmail('  Ada@Example.COM ')).toBe('ada@example.com')
  })

  it('normalizes a handle to lowercase', () => {
    expect(normalizeHandle('  Ada_Lovelace ')).toBe('ada_lovelace')
  })

  it('accepts 3 to 32 letters, digits and underscore', () => {
    expect(validateHandle('ada')).toBeNull()
    expect(validateHandle('a'.repeat(32))).toBeNull()
    expect(validateHandle('Ada_99')).toBeNull()
  })

  it('refuses a handle that is too short, too long or has other characters', () => {
    expect(validateHandle('')).toBe('Choose a handle')
    expect(validateHandle('ab')).toBe('A handle needs at least 3 characters')
    expect(validateHandle('a'.repeat(33))).toBe('A handle can be at most 32 characters')
    expect(validateHandle('ada-lovelace')).toBe(
      'Use only letters, digits and underscore in a handle',
    )
    expect(validateHandle('ada lovelace')).toBe(
      'Use only letters, digits and underscore in a handle',
    )
  })

  it('keeps one audit token per address, never the address itself', () => {
    const token = emailAuditToken('Ada@Example.com')
    expect(token).toBe(emailAuditToken('  ada@example.com '))
    expect(token.startsWith('e_')).toBe(true)
    expect(token).not.toContain('ada')
    expect(emailAuditToken('ada@example.com')).not.toBe(emailAuditToken('bob@example.com'))
  })
})

describe('PRM-101 identity merge', () => {
  const grant = (pageId: string | null, role: 'viewer' | 'editor') => ({ pageId, role })

  it('refuses a merge by anyone below admin', () => {
    expect(
      decidePrincipalMerge({
        actorRole: 'editor',
        from: { id: 'a', displayName: 'Ada', grants: [] },
        into: { id: 'b', displayName: 'A. Lovelace', grants: [] },
        listedGrantCount: 0,
      }),
    ).toEqual({ ok: false, reason: 'not_admin' })
  })

  it('refuses merging a principal into itself', () => {
    expect(
      decidePrincipalMerge({
        actorRole: 'owner',
        from: { id: 'a', displayName: 'Ada', grants: [] },
        into: { id: 'a', displayName: 'Ada', grants: [] },
        listedGrantCount: 0,
      }),
    ).toEqual({ ok: false, reason: 'same_principal' })
  })

  it('refuses a grant list that changed since the dialog opened', () => {
    expect(
      decidePrincipalMerge({
        actorRole: 'admin',
        from: { id: 'a', displayName: 'Ada', grants: [grant('p1', 'viewer')] },
        into: { id: 'b', displayName: 'A. Lovelace', grants: [] },
        listedGrantCount: 0,
      }),
    ).toEqual({ ok: false, reason: 'stale_grant_list' })
  })

  it('refuses two principals that hold grants on the same page', () => {
    const decision = decidePrincipalMerge({
      actorRole: 'admin',
      from: { id: 'a', displayName: 'Ada', grants: [grant('p1', 'viewer'), grant('p2', 'editor')] },
      into: { id: 'b', displayName: 'A. Lovelace', grants: [grant('p2', 'viewer')] },
      listedGrantCount: 3,
    })
    expect(decision).toEqual({ ok: false, reason: 'grant_conflict', conflictingPages: ['p2'] })
  })

  it('moves every grant when the pages do not collide', () => {
    const decision = decidePrincipalMerge({
      actorRole: 'owner',
      from: { id: 'a', displayName: 'Ada', grants: [grant('p1', 'viewer'), grant(null, 'editor')] },
      into: { id: 'b', displayName: 'A. Lovelace', grants: [grant('p3', 'viewer')] },
      listedGrantCount: 3,
    })
    expect(decision).toEqual({
      ok: true,
      movedGrants: [grant('p1', 'viewer'), grant(null, 'editor')],
    })
  })
})

describe('PRM-108 principal states', () => {
  it('maps the stored spellings onto the four spec states', () => {
    expect(principalStateOf({ state: 'invited' })).toBe('pending')
    expect(principalStateOf({ state: 'active' })).toBe('active')
    expect(principalStateOf({ state: 'suspended' })).toBe('suspended')
    expect(principalStateOf({ state: 'deleted' })).toBe('deleted')
    // A removed row is deleted even before the column is rewritten.
    expect(principalStateOf({ state: 'active', removedAt: '2026-12-01T00:00:00.000Z' })).toBe(
      'deleted',
    )
  })

  it('denies access for pending, suspended and deleted principals', () => {
    expect(principalStateAccess('pending').canRead).toBe(false)
    expect(principalStateAccess('active').canRead).toBe(true)
    expect(principalStateAccess('suspended').canRead).toBe(false)
    expect(principalStateAccess('deleted').canRead).toBe(false)
  })

  it('keeps grants for a suspension and drops them for a deletion', () => {
    expect(principalStateAccess('suspended').keepsGrants).toBe(true)
    expect(principalStateAccess('deleted').keepsGrants).toBe(false)
  })

  it('never offers a suspended or deleted principal in a picker', () => {
    expect(principalStateAccess('active').selectable).toBe(true)
    expect(principalStateAccess('pending').selectable).toBe(true)
    expect(principalStateAccess('suspended').selectable).toBe(false)
    expect(principalStateAccess('deleted').selectable).toBe(false)
  })
})

describe('PRM-106 seat limits', () => {
  const caps = limitsForPlan('free')

  it('uses the proposal numbers and falls back to free for an unknown plan', () => {
    expect(caps).toEqual({ members: 5, guests: 5 })
    expect(limitsForPlan('paid')).toEqual({ members: 50, guests: 50 })
    expect(limitsForPlan('mystery')).toEqual({ members: 5, guests: 5 })
  })

  it('counts pending invites toward the member cap', () => {
    expect(checkMemberLimit({ members: 3, pendingInvites: 2, guests: 0, caps })).toEqual({
      ok: false,
      limit: 'members',
      count: 5,
      cap: 5,
    })
    expect(checkMemberLimit({ members: 3, pendingInvites: 1, guests: 0, caps })).toEqual({
      ok: true,
    })
  })

  it('frees a seat the moment a member is removed', () => {
    expect(memberUsage({ members: 5, pendingInvites: 0, guests: 0, caps })).toEqual({
      used: 5,
      cap: 5,
    })
    expect(memberUsage({ members: 4, pendingInvites: 0, guests: 0, caps })).toEqual({
      used: 4,
      cap: 5,
    })
  })

  it('names the guest cap when guests are full', () => {
    expect(checkGuestLimit({ members: 0, pendingInvites: 0, guests: 5, caps })).toEqual({
      ok: false,
      limit: 'guests',
      count: 5,
      cap: 5,
    })
  })
})

describe('PRM-107 grant ceiling', () => {
  it('never offers owner in a role select and caps at the actor role', () => {
    expect(grantableRoles('editor', ['owner', 'admin', 'editor', 'commenter', 'viewer'])).toEqual([
      'editor',
      'commenter',
      'viewer',
    ])
    expect(grantableRoles(null, ['viewer'])).toEqual([])
  })

  it('refuses a grant above the actor role with the ceiling code', () => {
    expect(
      checkGrantCeiling({
        actorRole: 'editor',
        actorCapabilities: ['sharing.invite'],
        actorIsServiceToken: false,
        targetRole: 'admin',
        existingRole: null,
      }),
    ).toEqual({ ok: false, reason: 'grant_ceiling' })
  })
})

describe('PRM-102 access cache', () => {
  it('keeps the TTL at a minute or less', () => {
    expect(ACCESS_CACHE_TTL_MS).toBeLessThanOrEqual(60_000)
  })

  it('treats a bumped revision as a miss even inside the window', () => {
    const entry = {
      role: 'editor',
      revision: 4,
      writtenAt: '2026-12-01T00:00:00.000Z',
      readAt: 1_000,
    }
    expect(isCacheFresh(entry, 1_500, 4)).toBe(true)
    expect(isCacheFresh(entry, 1_500, 5)).toBe(false)
    expect(isCacheFresh(entry, 1_000 + ACCESS_CACHE_TTL_MS, 4)).toBe(false)
  })

  it('tells a downgrade from a promotion', () => {
    expect(isDowngrade('editor', 'viewer', roleRank)).toBe(true)
    expect(isDowngrade('viewer', 'editor', roleRank)).toBe(false)
    expect(isDowngrade('editor', 'editor', roleRank)).toBe(false)
  })

  it('ranks roles so a downgrade can be told from a promotion', () => {
    expect(roleRank('editor')).toBeGreaterThan(roleRank('viewer'))
  })
})
