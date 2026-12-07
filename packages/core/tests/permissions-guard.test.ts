/**
 * Deny by default (PRM-080): the one access decision, the workspace a request may touch, and the
 * route inventory the declaration half is checked against.
 *
 * The rules carried here: a principal with no grant gets nothing; an unknown capability and a role
 * of `none` deny for every role; a refusal against a target that exists answers 403 while a refusal
 * against one that does not answers 404, so the refusal cannot confirm existence; a workspace id in
 * the body is honoured only when the principal belongs to it; and a route is declared when it is in
 * either list, public when it is in the public one, and the two lists never overlap.
 */
import { describe, expect, it } from 'vitest'
import {
  GUARDED_ROUTES,
  PUBLIC_ROUTES,
  decideAccess,
  isDeclaredRoute,
  isPublicRoute,
  resolveWorkspace,
  type GuardInput,
} from '../src/permissions'

const allow = (over: Partial<GuardInput> = {}): GuardInput => ({
  role: 'editor',
  capability: 'content.edit',
  granted: ['content.edit', 'content.read'],
  knownTarget: true,
  ...over,
})

describe('the access decision', () => {
  it('allows a role that holds the capability the route declares', () => {
    expect(decideAccess(allow())).toBe('allow')
  })

  it('denies a principal with no role, whatever it was granted', () => {
    expect(decideAccess(allow({ role: 'none' }))).toBe('deny_403')
    expect(decideAccess(allow({ role: 'none', knownTarget: false }))).toBe('deny_404')
  })

  it('denies a capability the role does not hold', () => {
    expect(decideAccess(allow({ capability: 'members.read' }))).toBe('deny_403')
  })

  it('denies a route that declares no capability, even for the owner', () => {
    expect(decideAccess(allow({ role: 'owner', capability: null }))).toBe('deny_403')
  })

  it('answers 404 rather than 403 when the target does not exist, in every denying case', () => {
    expect(decideAccess(allow({ knownTarget: false, capability: 'members.read' }))).toBe('deny_404')
    expect(decideAccess(allow({ knownTarget: false, capability: null }))).toBe('deny_404')
    expect(decideAccess(allow({ knownTarget: false, granted: [] }))).toBe('deny_404')
    // And an allow never depends on the target existing.
    expect(decideAccess(allow({ knownTarget: false, granted: ['content.edit'] }))).toBe('allow')
  })
})

describe('the workspace a request may touch', () => {
  it('takes the body workspace id when the principal belongs to it', () => {
    expect(resolveWorkspace(['ws-a', 'ws-b'], 'ws-b', 'ws-a')).toBe('ws-b')
  })

  it('ignores a body workspace id the principal does not belong to, and never trusts it', () => {
    expect(resolveWorkspace(['ws-a'], 'ws-someone-else', 'ws-a')).toBe('ws-a')
    expect(resolveWorkspace(['ws-a'], 'ws-someone-else', null)).toBeNull()
    expect(resolveWorkspace([], 'ws-anything', null)).toBeNull()
  })

  it('falls back when the body names nothing', () => {
    expect(resolveWorkspace(['ws-a'], null, 'ws-a')).toBe('ws-a')
    expect(resolveWorkspace(['ws-a'], undefined, 'ws-a')).toBe('ws-a')
  })
})

describe('the route inventory', () => {
  it('declares a route that is public and one that is guarded, and nothing else', () => {
    expect(isDeclaredRoute('api/public/pages/[token]')).toBe(true)
    expect(isDeclaredRoute('api/preferences')).toBe(true)
    expect(isDeclaredRoute('api/not-a-route')).toBe(false)
    expect(isDeclaredRoute('')).toBe(false)
  })

  it('does not treat an inherited object key as a declared route', () => {
    expect(isDeclaredRoute('toString')).toBe(false)
    expect(isDeclaredRoute('constructor')).toBe(false)
    expect(isPublicRoute('hasOwnProperty')).toBe(false)
  })

  it('says a route is public only when it is in the public list', () => {
    expect(isPublicRoute('api/public/pages/[token]')).toBe(true)
    expect(isPublicRoute('api/preferences')).toBe(false)
    expect(isPublicRoute('api/not-a-route')).toBe(false)
  })

  it('gives every public route a reason, and no reason an empty one', () => {
    for (const [path, reason] of Object.entries(PUBLIC_ROUTES)) {
      expect(reason.trim().length, path).toBeGreaterThan(0)
    }
    for (const [path, reason] of Object.entries(GUARDED_ROUTES)) {
      expect(reason.trim().length, path).toBeGreaterThan(0)
    }
  })

  it('never lists one route as both public and guarded', () => {
    const both = Object.keys(PUBLIC_ROUTES).filter((path) => path in GUARDED_ROUTES)
    expect(both).toEqual([])
  })

  it('names the credential a public route rests on, rather than claiming it needs none', () => {
    expect(PUBLIC_ROUTES['api/calendar.ics/[token]']).toMatch(/address is the credential/)
    expect(PUBLIC_ROUTES['api/share/[token]']).toMatch(/credential/)
    expect(GUARDED_ROUTES['api/admin/health']).toMatch(/members\.read/)
    expect(GUARDED_ROUTES['api/marketplace/moderators']).toMatch(/owner_required/)
  })
})
