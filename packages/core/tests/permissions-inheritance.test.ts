/**
 * PRM-084 rule 6: the four combinations of parent role and child request direction, plus the
 * conflict case and the no-ceiling case. The decision is pure, so this is the whole rule.
 */
import { describe, expect, it } from 'vitest'
import {
  decideGranterAuthority,
  decideInheritedGrant,
  PageGrantRefused,
} from '@learning-hub/core/access/inheritance'

const allow = (
  inheritedRole: 'viewer' | 'editor' | 'admin' | 'owner' | null,
  requestedRole: string,
) =>
  decideInheritedGrant({
    inheritedRole,
    inheritedDenied: false,
    requestedRole: requestedRole as never,
    requestedEffect: 'allow',
    requestedScope: 'page',
  })

describe('decideInheritedGrant', () => {
  it('narrows: a parent that gives admin may give viewer below', () => {
    expect(allow('admin', 'viewer')).toEqual({ ok: true })
  })

  it('keeps the same role: admin under admin', () => {
    expect(allow('admin', 'admin')).toEqual({ ok: true })
  })

  it('refuses widening: a parent that gives viewer may not give editor below', () => {
    expect(allow('viewer', 'editor')).toEqual({
      ok: false,
      code: 'above_parent',
      parentRole: 'viewer',
    })
  })

  it('refuses widening to the widest: viewer under admin is above_parent', () => {
    expect(allow('viewer', 'admin')).toEqual({
      ok: false,
      code: 'above_parent',
      parentRole: 'viewer',
    })
  })

  it('allows the first grant on a branch: nothing above, nothing to exceed', () => {
    expect(allow(null, 'admin')).toEqual({ ok: true })
  })

  it('refuses a child allow under a parent deny, and names the conflict', () => {
    const decision = decideInheritedGrant({
      inheritedRole: null,
      inheritedDenied: true,
      requestedRole: 'viewer',
      requestedEffect: 'allow',
      requestedScope: 'page',
    })
    expect(decision).toEqual({ ok: false, code: 'conflicts_with_parent', parentRole: null })
  })

  it('allows a deny under a parent deny: two denies do not conflict', () => {
    const decision = decideInheritedGrant({
      inheritedRole: null,
      inheritedDenied: true,
      requestedRole: 'viewer',
      requestedEffect: 'deny',
      requestedScope: 'page',
    })
    expect(decision).toEqual({ ok: true })
  })

  it('judges a tree grant by the same ceiling as a page grant (rule 5)', () => {
    const decision = decideInheritedGrant({
      inheritedRole: 'viewer',
      inheritedDenied: false,
      requestedRole: 'editor',
      requestedEffect: 'allow',
      requestedScope: 'tree',
    })
    expect(decision).toEqual({ ok: false, code: 'above_parent', parentRole: 'viewer' })
  })

  it('carries the code, the parent role and the parent page on the thrown error', () => {
    const error = new PageGrantRefused('above_parent', 'viewer', 'page-parent')
    expect(error.code).toBe('above_parent')
    expect(error.parentRole).toBe('viewer')
    expect(error.parentPageId).toBe('page-parent')
    expect(error.message).toContain('cannot give more')
  })
})

describe('decideGranterAuthority', () => {
  const granter = (
    granterRole: 'viewer' | 'editor' | 'admin' | 'owner' | null,
    requested: string,
  ) =>
    decideGranterAuthority({
      granterRole,
      requestedRole: requested as never,
      requestedEffect: 'allow',
    })

  it('refuses anyone below admin: managing the share is an admin action', () => {
    expect(granter('editor', 'viewer')).toEqual({
      ok: false,
      code: 'grant_forbidden',
      granterRole: 'editor',
    })
  })

  it('refuses a principal who cannot read the page at all', () => {
    expect(granter(null, 'viewer')).toEqual({
      ok: false,
      code: 'grant_forbidden',
      granterRole: null,
    })
  })

  it('refuses an admin granting admin: nobody gives more than they hold', () => {
    expect(granter('admin', 'owner')).toEqual({
      ok: false,
      code: 'grant_above_self',
      granterRole: 'admin',
    })
  })

  it('lets an admin grant below their own role, and the owner grant anything', () => {
    expect(granter('admin', 'editor')).toEqual({ ok: true })
    expect(granter('owner', 'owner')).toEqual({ ok: true })
  })
})
