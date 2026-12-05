/** Legal holds: placement, deletion, review and release (spec 11.33, PRM-370 to PRM-379). */
import { describe, expect, it } from 'vitest'
import {
  HELD_REFUSAL_CODE,
  HOLD_EVENT_KINDS,
  HOLD_REVIEW_MS,
  deleteCollection,
  deleteItems,
  deleteWorkspace,
  holdEvent,
  holdsOn,
  placeHold,
  placementRecipients,
  releaseHold,
  reviewQueue,
  closureState,
  type Hold,
  type HoldItem,
} from '@learning-hub/core/compliance/holds'

const NOW = 1_800_000_000_000
const owner = { id: 'owner-1', role: 'owner' as const }
const longReason = 'Court file 2026/14, preserved for disclosure.'

function base(overrides: Partial<Parameters<typeof placeHold>[0]> = {}) {
  return {
    id: 'hold-1',
    workspaceId: 'ws-1',
    actor: owner,
    scope: 'items',
    scopeIds: ['item-a'],
    matterRef: 'MAT-14',
    reason: longReason,
    stepUpVerified: true,
    now: NOW,
    ...overrides,
  }
}

function holdOf(overrides: Partial<Hold> = {}): Hold {
  return {
    id: 'hold-1',
    workspaceId: 'ws-1',
    scope: 'items',
    scopeIds: ['item-a'],
    matterRef: 'MAT-14',
    reason: longReason,
    placedBy: 'owner-1',
    placedAt: NOW,
    accountLevel: false,
    reviewedAt: null,
    releasedAt: null,
    releasedBy: null,
    releaseReason: null,
    ...overrides,
  }
}

const itemA: HoldItem = { id: 'item-a', workspaceId: 'ws-1', kind: 'item', ancestorIds: [] }
const itemB: HoldItem = { id: 'item-b', workspaceId: 'ws-1', kind: 'item', ancestorIds: [] }

describe('placeHold', () => {
  it('places a hold for an owner with step up and a reason (PRM-370)', () => {
    const result = placeHold(base())
    expect(result.ok).toBe(true)
  })

  it('refuses a non owner', () => {
    expect(placeHold(base({ actor: { id: 'm', role: 'admin' } }))).toEqual({ ok: false, error: 'not_owner' })
  })

  it('refuses without step up', () => {
    expect(placeHold(base({ stepUpVerified: false }))).toEqual({ ok: false, error: 'step_up_required' })
  })

  it('refuses a short reason', () => {
    expect(placeHold(base({ reason: 'too short' }))).toEqual({ ok: false, error: 'reason_too_short' })
  })

  it('refuses a scope with no ids', () => {
    expect(placeHold(base({ scopeIds: [] }))).toEqual({ ok: false, error: 'scope_ids_missing' })
  })

  it('needs account owner confirmation for an account level hold', () => {
    expect(placeHold(base({ accountLevel: true }))).toEqual({
      ok: false,
      error: 'account_confirmation_required',
    })
  })
})

describe('coverage and deletion', () => {
  it('deletes items outside every hold and refuses held ones one by one (PRM-371 rule 2)', () => {
    const holds = [holdOf()]
    const result = deleteItems([itemA, itemB], holds)
    expect(result.removed).toEqual(['item-b'])
    expect(result.refused).toEqual([
      { code: HELD_REFUSAL_CODE, itemId: 'item-a', holdId: 'hold-1', matterRef: 'MAT-14' },
    ])
  })

  it('refuses a whole collection when any member is held (PRM-371 rule 3)', () => {
    const result = deleteCollection('folder-1', [itemA, itemB], [holdOf()])
    expect(result.removed).toEqual([])
    expect(result.refused).toHaveLength(1)
  })

  it('refuses a workspace delete while a hold is active and names the references (PRM-371 rule 4)', () => {
    const result = deleteWorkspace('ws-1', [holdOf({ scope: 'workspace', scopeIds: [] })])
    expect(result).toEqual({ ok: false, code: HELD_REFUSAL_CODE, holdIds: ['hold-1'], matterRefs: ['MAT-14'] })
  })

  it('pauses a closure while a hold applies (PRM-371 rule 5)', () => {
    expect(closureState('ws-1', [holdOf()])).toBe('paused')
    expect(closureState('ws-1', [holdOf({ releasedAt: NOW + 1 })])).toBe('proceed')
  })

  it('covers a subtree through an ancestor id', () => {
    const child: HoldItem = { id: 'child', workspaceId: 'ws-1', kind: 'item', ancestorIds: ['item-a'] }
    expect(holdsOn(child, [holdOf({ scope: 'subtree' })])).toHaveLength(1)
  })
})

describe('review and release', () => {
  it('proposes a review after 90 days and never expires the hold (PRM-375 rule 1)', () => {
    const queue = reviewQueue([holdOf()], NOW + HOLD_REVIEW_MS)
    expect(queue).toHaveLength(1)
    expect(queue[0]?.ageDays).toBe(90)
  })

  it('releases only with an owner and a reason, and removes nothing (PRM-375 rules 3 and 4)', () => {
    const result = releaseHold(holdOf(), owner, 'Matter closed by counsel.', NOW + 1)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.removedItemCount).toBe(0)
    expect(releaseHold(holdOf(), owner, '   ', NOW + 1)).toEqual({ ok: false, error: 'reason_missing' })
  })

  it('merges recipients once each (PRM-370 rule 4)', () => {
    expect(placementRecipients(['o1', 'o2'], ['o2', 'p1'])).toEqual(['o1', 'o2', 'p1'])
  })
})

describe('hold events', () => {
  it('names the action and carries no content fields (PRM-378)', () => {
    const event = holdEvent('delete_refused', holdOf(), 'owner-1', NOW, 2)
    expect(event.action).toBe('hold.delete_refused')
    expect(Object.keys(event)).not.toContain('content')
    expect(HOLD_EVENT_KINDS).toContain('released')
  })
})
