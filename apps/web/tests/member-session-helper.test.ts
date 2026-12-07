/**
 * The member-session helper builds a principal that is a real member: a seat, a session, and an
 * actor id that is not the owner's.
 *
 * The point of it is the gate, so that is what this file asserts: `resolvePrincipal` sees the
 * member, `requirePrincipal` refuses them with 403 `not_owner` (the answer every route gives a
 * non-owner session unless it asks for members), and the same call admits them once the route
 * passes `allowMember`. A helper that only produced a cookie would let a route pass by admitting
 * nobody in particular, and this file would still be green - so the refusals are asserted as well.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-')), 'member.db')

let auth: typeof import('../src/lib/auth')
let store: typeof import('@learning-hub/db')
let helper: typeof import('./helpers/member-session')
let member: Awaited<ReturnType<typeof import('./helpers/member-session').makeTestMember>>

beforeAll(async () => {
  helper = await import('./helpers/member-session')
  member = await helper.makeTestMember()
  auth = await import('../src/lib/auth')
  store = await import('@learning-hub/db')
})

/** The refusal a call throws, as the code a route answers with. */
function refusalOf(fn: () => unknown): { status: number; code?: string } {
  try {
    fn()
  } catch (error) {
    const e = error as { status?: number; code?: string }
    return { status: e.status ?? 0, code: e.code }
  }
  throw new Error('expected a refusal, got none')
}

describe('a member session', () => {
  it('resolves to the member, not the owner', () => {
    const r = auth.resolvePrincipal(member.request('/api/anything'))
    expect(r.ok).toBe(true)
    if (!r.ok) return
    expect(r.principal.via).toBe('session')
    expect(r.principal.actorId).toBe(member.actorId)
    expect(r.principal.isOwner).toBe(false)
  })

  it('is refused by a route that names no allowMember', () => {
    expect(refusalOf(() => auth.requirePrincipal(member.request('/api/anything')))).toEqual({
      status: 403,
      code: 'not_owner',
    })
  })

  it('is admitted once the route passes allowMember', () => {
    const p = auth.requirePrincipal(member.request('/api/anything'), { allowMember: true })
    expect(p.actorId).toBe(member.actorId)
    expect(p.isOwner).toBe(false)
  })

  it('holds a real seat in the workspace it was made for', () => {
    expect(store.principalLookup().actorOwnsOrBelongs(member.actorId, member.workspaceId)).toBe(
      true,
    )
  })

  it('is a different actor every time, each with its own session', async () => {
    const second = await helper.makeTestMember()
    expect(second.actorId).not.toBe(member.actorId)
    expect(second.cookie).not.toBe(member.cookie)
    const r = auth.resolvePrincipal(second.request('/api/anything'))
    expect(r.ok && r.principal.actorId).toBe(second.actorId)
    const first = auth.resolvePrincipal(member.request('/api/anything'))
    expect(first.ok && first.principal.actorId).toBe(member.actorId)
  })

  it('can be minted for an actor the suite seated itself', async () => {
    const own = await helper.memberSession('u-seated-by-the-suite')
    const r = auth.resolvePrincipal(own.request('/api/anything'))
    expect(r.ok && r.principal.actorId).toBe('u-seated-by-the-suite')
    // No seat anywhere: the session resolves, and the seat check is what refuses it.
    expect(
      store.principalLookup().actorOwnsOrBelongs('u-seated-by-the-suite', member.workspaceId),
    ).toBe(false)
  })
})

describe('a seat that grants nothing', () => {
  it('is refused rather than handed to a suite as a member', async () => {
    // `member` is not a built-in role and resolves to no capabilities, so every route would refuse
    // it on the capability and a suite built on it would pass while proving nothing.
    await expect(helper.makeTestMember({ role: 'member' })).rejects.toThrow(/no capabilities/)
  })
})
