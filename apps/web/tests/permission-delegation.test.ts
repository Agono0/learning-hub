/** Acting for someone else: grants, acceptance, ending, denials and expiry (spec 11.39, PRM-430 to PRM-437). */
import { describe, expect, it } from 'vitest'
import {
  DELEGATION_DEFAULT_MS,
  DELEGATION_MAX_MS,
  acceptDelegation,
  createDelegation,
  defaultEndsAt,
  delegationDenial,
  endDelegation,
  expiryStep,
  extendDelegation,
  isEffective,
  shouldArchive,
  type CreateDelegationInput,
  type Delegation,
} from '@learning-hub/core/permissions/delegation'

const DAY = 24 * 60 * 60 * 1000
const NOW = 1_800_000_000_000

function input(overrides: Partial<CreateDelegationInput> = {}): CreateDelegationInput {
  return {
    id: 'del-1',
    workspaceId: 'ws-1',
    workspaceKind: 'shared',
    delegatorId: 'ana',
    delegateId: 'ben',
    memberIds: ['ana', 'ben'],
    scope: ['content.read', 'comments.write'],
    scopeWorkspaceIds: ['ws-1'],
    startsAt: NOW,
    endsAt: NOW + DELEGATION_DEFAULT_MS,
    reason: 'Covering while on leave.',
    now: NOW,
    ...overrides,
  }
}

function offered(): Delegation {
  const result = createDelegation(input())
  if (!result.ok) throw new Error('fixture should be valid')
  return result.delegation
}

function active(): Delegation {
  const result = acceptDelegation(offered(), 'ben', NOW + 1)
  if (!result.ok) throw new Error('fixture should accept')
  return result.delegation
}

describe('createDelegation', () => {
  it('creates an offer that is not yet in effect (PRM-430)', () => {
    const result = createDelegation(input())
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.delegation.status).toBe('offered')
  })

  it('refuses a missing end date (PRM-436)', () => {
    expect(createDelegation(input({ endsAt: null }))).toEqual({ ok: false, error: 'end_required' })
  })

  it('caps the window at 90 days with no automatic renewal (PRM-430, PRM-436)', () => {
    expect(createDelegation(input({ endsAt: NOW + DELEGATION_MAX_MS + DAY }))).toEqual({
      ok: false,
      error: 'too_long',
    })
    expect(defaultEndsAt(NOW)).toBe(NOW + 14 * DAY)
  })

  it('refuses a scope that names a blocked action (PRM-431)', () => {
    expect(createDelegation(input({ scope: ['password.change'] }))).toEqual({
      ok: false,
      error: 'blocked_action',
    })
  })

  it('refuses a personal workspace and a scope outside the workspace (PRM-437)', () => {
    expect(createDelegation(input({ workspaceKind: 'personal' }))).toEqual({
      ok: false,
      error: 'personal_workspace_outward',
    })
    expect(createDelegation(input({ scopeWorkspaceIds: ['ws-2'] }))).toEqual({
      ok: false,
      error: 'foreign_scope',
    })
  })

  it('refuses a delegate who is not a member', () => {
    expect(createDelegation(input({ memberIds: ['ana'] }))).toEqual({ ok: false, error: 'not_both_members' })
  })
})

describe('acceptDelegation', () => {
  it('lets only the delegate accept an offer (PRM-430)', () => {
    expect(acceptDelegation(offered(), 'ana', NOW + 1)).toEqual({ ok: false, error: 'not_delegate' })
    expect(acceptDelegation(offered(), 'ben', NOW + 1).ok).toBe(true)
  })

  it('takes effect only once accepted and inside the window', () => {
    const grant = active()
    expect(isEffective(grant, NOW + 2)).toBe(true)
    expect(isEffective(offered(), NOW + 2)).toBe(false)
  })
})

describe('endDelegation', () => {
  it('ends the grant and keeps what the delegate created (PRM-432)', () => {
    const result = endDelegation(active(), { id: 'ana', role: 'delegator' }, '', NOW + DAY)
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.itemsKept).toBe(true)
      expect(result.notifyDelegate).toBe(true)
      expect(result.delegation.status).toBe('ended')
      expect(result.delegation.endReason).toBe('delegator')
    }
  })
})

describe('delegationDenial', () => {
  it('denies an out of scope permission with the out of scope code (PRM-434)', () => {
    expect(delegationDenial(active(), 'billing.manage', NOW + 2, true)).toEqual({
      code: 'delegation_out_of_scope',
    })
  })

  it('denies after the grant has ended with the ended code', () => {
    const result = endDelegation(active(), { id: 'ana', role: 'delegator' }, 'done', NOW + 5)
    if (!result.ok) throw new Error('fixture should end')
    expect(delegationDenial(result.delegation, 'content.read', NOW + 6, true)?.code).toBe('delegation_ended')
  })

  it('denies when the delegator no longer holds the permission', () => {
    expect(delegationDenial(active(), 'content.read', NOW + 2, false)).toEqual({
      code: 'delegation_lost_permission',
    })
  })

  it('returns null for an offer not yet accepted, so the ordinary denial shows (PRM-434)', () => {
    expect(delegationDenial(offered(), 'content.read', NOW + 2, true)).toBeNull()
  })
})

describe('expiry and extension', () => {
  it('sends the 48 hour notice and the end notice once each (PRM-436 rule 1)', () => {
    const grant = active()
    const before = expiryStep(grant, grant.endsAt - 2 * DAY + 1)
    expect(before.notices).toEqual(['before_end'])
    const again = expiryStep({ ...grant, noticesSent: before.noticesSent }, grant.endsAt - 2 * DAY + 2)
    expect(again.notices).toEqual([])
    const atEnd = expiryStep({ ...grant, noticesSent: before.noticesSent }, grant.endsAt)
    expect(atEnd.notices).toEqual(['at_end'])
    expect(atEnd.status).toBe('expired')
  })

  it('archives only after the 30 day keep window (PRM-436 rule 3)', () => {
    const expired: Delegation = { ...active(), status: 'expired' }
    expect(shouldArchive(expired, expired.endsAt + 29 * DAY)).toBe(false)
    expect(shouldArchive(expired, expired.endsAt + 30 * DAY)).toBe(true)
  })

  it('needs a new grant to extend (PRM-436 rule 4)', () => {
    expect(extendDelegation()).toEqual({ ok: false, error: 'new_grant_required' })
  })
})
