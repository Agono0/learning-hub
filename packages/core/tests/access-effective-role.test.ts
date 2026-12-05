import { describe, expect, it } from 'vitest'
import {
  MAX_ANCESTOR_DEPTH,
  effectiveRole,
  groupNameKey,
  guestGrantAllowed,
  roleRank,
  rootGrantAllowed,
  type EffectiveRoleInput,
  type PageGrant,
} from '../src/access'

const NOW = 1_000_000
function g(p: Partial<PageGrant> & Pick<PageGrant, 'id'>): PageGrant {
  return {
    scope: 'page',
    pageId: 'p',
    principalKind: 'user',
    principalId: 'u1',
    role: 'viewer',
    effect: 'allow',
    expiresAtMs: null,
    ...p,
  }
}
function input(p: Partial<EffectiveRoleInput> = {}): EffectiveRoleInput {
  return {
    principalId: 'u1',
    groupIds: [],
    workspaceRole: 'editor',
    pageId: 'p',
    ancestorIds: ['parent', 'root'],
    grants: [],
    nowMs: NOW,
    ...p,
  }
}

describe('effectiveRole (PRM-004, PRM-005, PRM-006)', () => {
  it('falls back to the workspace role and names the source', () => {
    expect(effectiveRole(input())).toEqual({
      role: 'editor',
      source: 'workspace',
      grantId: null,
      denied: false,
    })
  })

  it('returns none for a non member with no grant', () => {
    expect(effectiveRole(input({ workspaceRole: null }))).toMatchObject({
      role: null,
      source: 'none',
    })
  })

  it('a page grant can lower the inherited role', () => {
    const r = effectiveRole(input({ grants: [g({ id: 'g1', role: 'viewer' })] }))
    expect(r).toMatchObject({ role: 'viewer', source: 'page', grantId: 'g1' })
  })

  it('the nearest tree grant beats a farther one', () => {
    const r = effectiveRole(
      input({
        grants: [
          g({ id: 'far', scope: 'tree', pageId: 'root', role: 'admin' }),
          g({ id: 'near', scope: 'tree', pageId: 'parent', role: 'commenter' }),
        ],
      }),
    )
    expect(r).toMatchObject({ role: 'commenter', source: 'tree', grantId: 'near' })
  })

  it('a page grant beats a tree grant', () => {
    const r = effectiveRole(
      input({
        grants: [
          g({ id: 't', scope: 'tree', pageId: 'parent', role: 'admin' }),
          g({ id: 'pg', role: 'viewer' }),
        ],
      }),
    )
    expect(r).toMatchObject({ source: 'page', role: 'viewer' })
  })

  it('a page deny beats a workspace allow', () => {
    const r = effectiveRole(input({ grants: [g({ id: 'd', effect: 'deny' })] }))
    expect(r).toEqual({ role: null, source: 'page', grantId: 'd', denied: true })
  })

  it('a same scope deny beats a same scope allow', () => {
    const r = effectiveRole(
      input({ grants: [g({ id: 'a', role: 'editor' }), g({ id: 'd', effect: 'deny' })] }),
    )
    expect(r).toMatchObject({ denied: true, grantId: 'd' })
  })

  it('a tree deny denies descendants that set no grant of their own', () => {
    const r = effectiveRole(
      input({ grants: [g({ id: 'td', scope: 'tree', pageId: 'parent', effect: 'deny' })] }),
    )
    expect(r).toMatchObject({ role: null, denied: true, source: 'tree' })
  })

  it('a descendant allow overrides an ancestor tree deny', () => {
    const r = effectiveRole(
      input({
        grants: [
          g({ id: 'td', scope: 'tree', pageId: 'root', effect: 'deny' }),
          g({ id: 'pa', role: 'viewer' }),
        ],
      }),
    )
    expect(r).toMatchObject({ role: 'viewer', source: 'page' })
  })

  it('ignores an expired grant without a cleanup job', () => {
    const r = effectiveRole(input({ grants: [g({ id: 'x', role: 'viewer', expiresAtMs: NOW })] }))
    expect(r).toMatchObject({ source: 'workspace', role: 'editor' })
  })

  it('ignores a grant on a trashed page', () => {
    const r = effectiveRole(input({ grants: [g({ id: 'x', role: 'viewer', pageTrashed: true })] }))
    expect(r).toMatchObject({ source: 'workspace' })
  })

  it('treats an unknown stored role as no grant, not the nearest role', () => {
    const bad = g({ id: 'x' }) as unknown as { role: string }
    bad.role = 'superuser'
    const r = effectiveRole(input({ workspaceRole: null, grants: [bad as unknown as PageGrant] }))
    expect(r).toMatchObject({ role: null, source: 'none' })
  })

  it('fails with a typed error past the depth limit', () => {
    const deep = Array.from({ length: MAX_ANCESTOR_DEPTH + 1 }, (_, i) => `a${i}`)
    expect(effectiveRole(input({ ancestorIds: deep }))).toBe('ancestor_depth_exceeded')
    const ok = Array.from({ length: MAX_ANCESTOR_DEPTH }, (_, i) => `a${i}`)
    expect(typeof effectiveRole(input({ ancestorIds: ok }))).toBe('object')
  })

  it('returns the deny result for a cycle in the tree', () => {
    expect(effectiveRole(input({ ancestorIds: ['a', 'b', 'a'] }))).toMatchObject({
      role: null,
      denied: true,
    })
    expect(effectiveRole(input({ ancestorIds: ['p'] }))).toMatchObject({ denied: true })
  })

  it('does not put a page title in any result', () => {
    const r = effectiveRole(input({ grants: [g({ id: 'd', effect: 'deny' })] }))
    expect(Object.keys(r)).toEqual(['role', 'source', 'grantId', 'denied'])
  })
})

describe('group grants (PRM-008)', () => {
  const grp = (p: Partial<PageGrant> & Pick<PageGrant, 'id'>) =>
    g({ principalKind: 'group', principalId: 'grp', ...p })

  it('resolves at read time from the current memberships', () => {
    const grants = [grp({ id: 'gg', role: 'editor' })]
    expect(effectiveRole(input({ workspaceRole: null, groupIds: ['grp'], grants }))).toMatchObject({
      role: 'editor',
      grantId: 'gg',
    })
    expect(effectiveRole(input({ workspaceRole: null, groupIds: [], grants }))).toMatchObject({
      role: null,
    })
  })

  it('a direct grant and a group grant resolve to the higher role', () => {
    const r = effectiveRole(
      input({
        workspaceRole: null,
        groupIds: ['grp'],
        grants: [grp({ id: 'gg', role: 'viewer' }), g({ id: 'dg', role: 'editor' })],
      }),
    )
    expect(r).toMatchObject({ role: 'editor', grantId: 'dg' })
  })

  it('a direct deny beats a group allow', () => {
    const r = effectiveRole(
      input({
        workspaceRole: null,
        groupIds: ['grp'],
        grants: [grp({ id: 'gg', role: 'editor' }), g({ id: 'dd', effect: 'deny' })],
      }),
    )
    expect(r).toMatchObject({ denied: true, grantId: 'dd' })
  })

  it('reports a direct grant over a group grant at an equal role', () => {
    const r = effectiveRole(
      input({
        workspaceRole: null,
        groupIds: ['grp'],
        grants: [grp({ id: 'gg', role: 'editor' }), g({ id: 'dg', role: 'editor' })],
      }),
    )
    expect(r).toMatchObject({ grantId: 'dg' })
  })

  it('names are unique case insensitively and never blank', () => {
    expect(groupNameKey('  Bio   Club ')).toBe('bio club')
    expect(groupNameKey('   ')).toBeNull()
  })
})

describe('write time rules', () => {
  it('the root page rejects a grant narrower than the workspace role (PRM-004 rule 3)', () => {
    expect(
      rootGrantAllowed({
        isRootPage: true,
        workspaceRole: 'editor',
        grantRole: 'viewer',
        effect: 'allow',
      }),
    ).toBe(false)
    expect(
      rootGrantAllowed({
        isRootPage: true,
        workspaceRole: 'editor',
        grantRole: 'admin',
        effect: 'allow',
      }),
    ).toBe(true)
    expect(
      rootGrantAllowed({
        isRootPage: true,
        workspaceRole: 'editor',
        grantRole: 'viewer',
        effect: 'deny',
      }),
    ).toBe(false)
    expect(
      rootGrantAllowed({
        isRootPage: false,
        workspaceRole: 'editor',
        grantRole: 'viewer',
        effect: 'allow',
      }),
    ).toBe(true)
  })

  it('a guest is never editor or above on the root (PRM-007 rule 2)', () => {
    expect(guestGrantAllowed({ isRootPage: true, grantRole: 'editor' })).toBe(false)
    expect(guestGrantAllowed({ isRootPage: true, grantRole: 'commenter' })).toBe(true)
    expect(guestGrantAllowed({ isRootPage: false, grantRole: 'editor' })).toBe(true)
  })

  it('ranks the five roles strictly', () => {
    const order = ['owner', 'admin', 'editor', 'commenter', 'viewer']
    for (let i = 0; i < order.length - 1; i++) {
      expect(roleRank(order[i]!)).toBeGreaterThan(roleRank(order[i + 1]!))
    }
    expect(roleRank('nope')).toBe(-1)
  })
})
