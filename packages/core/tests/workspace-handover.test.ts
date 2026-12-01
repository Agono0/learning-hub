import { describe, expect, it } from 'vitest'
import {
  STALE_API_KEY_DAYS,
  handoverCheck,
  handoverProgress,
  resolveHandoverItem,
  type HandoverState,
} from '../src/workspace/handover'

const input = {
  leavingMemberId: 'm_leave',
  automations: [
    {
      id: 'au1',
      name: 'Nightly export',
      lastRunAt: '2026-05-30T02:00:00Z',
      ownedOnlyByLeaving: true,
    },
    {
      id: 'au2',
      name: 'Shared digest',
      lastRunAt: '2026-05-30T02:00:00Z',
      ownedOnlyByLeaving: false,
    },
  ],
  apiKeys: [
    { id: 'k1', name: 'zapier', lastUsedAt: '2026-05-28T10:00:00Z' },
    { id: 'k2', name: 'old script', lastUsedAt: null },
  ],
  webhooks: [
    {
      id: 'w1',
      url: 'https://hooks.example/a',
      lastDelivery: { at: '2026-05-29T10:00:00Z', ok: false },
    },
  ],
  billingContactId: 'm_leave',
  pendingInvites: [{ id: 'i1', address: 'new@example.com', sentOn: '2026-05-20' }],
  todayIso: '2026-06-01T00:00:00Z',
}

describe('workspace handover (WHO-001 and WHO-002)', () => {
  it('names every orphaned item with its name and last use', () => {
    const check = handoverCheck(input)
    const ids = check.items.map((i) => i.id)
    expect(ids).toEqual(['au1', 'k1', 'k2', 'w1', 'billing_contact', 'i1'])
    expect(check.items.find((i) => i.id === 'au1')?.lastUsedAt).toBe('2026-05-30T02:00:00Z')
    expect(check.items.find((i) => i.id === 'w1')?.detail).toContain('failed')
    expect(check.items.find((i) => i.id === 'i1')?.detail).toContain('2026-05-20')
  })

  it('offers a transfer for an owned automation and a revoke for a stale key', () => {
    const check = handoverCheck(input)
    expect(check.items.find((i) => i.id === 'au1')?.action).toBe('transfer')
    expect(check.items.find((i) => i.id === 'k1')?.action).toBe('transfer')
    expect(check.items.find((i) => i.id === 'k2')?.action).toBe('revoke')
    expect(check.items.find((i) => i.id === 'k2')?.detail).toContain(String(STALE_API_KEY_DAYS))
  })

  it('blocks the transfer while the billing contact is the person leaving', () => {
    const check = handoverCheck(input)
    expect(check.blockingCount).toBe(1)
    const progress = handoverProgress(check.items, { resolved: {} })
    expect(progress.canTransfer).toBe(false)
    expect(progress.blocking.map((i) => i.id)).toEqual(['billing_contact'])
    expect(progress.advisory).toHaveLength(5)
  })

  it('resolves items in any order and remembers each resolution', () => {
    const check = handoverCheck(input)
    let state: HandoverState = { resolved: {} }
    const first = resolveHandoverItem({
      state,
      itemId: 'k2',
      action: 'revoke',
      byMemberId: 'm_owner',
      at: '2026-06-01T09:00:00Z',
      eligibleMembers: ['m_owner'],
    })
    expect(first.ok).toBe(true)
    state = first.state
    const second = resolveHandoverItem({
      state,
      itemId: 'billing_contact',
      action: 'replace',
      byMemberId: 'm_owner',
      at: '2026-06-01T09:05:00Z',
      eligibleMembers: ['m_owner'],
    })
    expect(second.ok).toBe(true)
    state = second.state
    expect(Object.keys(state.resolved)).toEqual(['k2', 'billing_contact'])
    expect(state.resolved.billing_contact?.byMemberId).toBe('m_owner')
    expect(handoverProgress(check.items, state).canTransfer).toBe(true)
  })

  it('offers an invite instead of dead-ending when no member is eligible', () => {
    const result = resolveHandoverItem({
      state: { resolved: {} },
      itemId: 'au1',
      action: 'transfer',
      byMemberId: 'm_owner',
      at: '2026-06-01T09:00:00Z',
      eligibleMembers: [],
    })
    expect(result.ok).toBe(false)
    expect(result.offerInvite).toBe(true)
    expect(result.reason).toContain('no other member')
    expect(result.state.resolved).toEqual({})
  })
})
