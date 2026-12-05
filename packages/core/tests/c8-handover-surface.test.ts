/**
 * The handover surface, through the write path it uses.
 *
 * Pins what the console depends on: the checklist the screen builds from the sources it reads, the
 * resolution it stores being one the settings registry accepts, and the no-dead-end behaviour when
 * there is nobody to hand an item to.
 */
import { describe, expect, it } from 'vitest'
import { decideSettingWrite } from '../src/workspace/settings'
import {
  handoverCheck,
  handoverProgress,
  resolveHandoverItem,
  type HandoverState,
} from '../src/workspace/handover'

const check = handoverCheck({
  leavingMemberId: 'm-1',
  automations: [
    { id: 'auto-1', name: 'Weekly digest', lastRunAt: '2026-11-01', ownedOnlyByLeaving: true },
    { id: 'auto-2', name: 'Shared reminder', lastRunAt: '2026-11-01', ownedOnlyByLeaving: false },
  ],
  apiKeys: [
    { id: 'key-fresh', name: 'CI', lastUsedAt: '2026-12-01' },
    { id: 'key-stale', name: 'Old script', lastUsedAt: '2026-06-01' },
  ],
  webhooks: [
    {
      id: 'hook-1',
      url: 'https://example.test/hook',
      lastDelivery: { at: '2026-11-30', ok: false },
    },
  ],
  billingContactId: 'm-1',
  pendingInvites: [{ id: 'inv-1', address: 'new@example.test', sentOn: '2026-11-20' }],
  todayIso: '2026-12-03',
})

describe('the handover checklist', () => {
  it('names what the member holds, with the action each item takes', () => {
    const kinds = check.items.map((item) => item.kind)
    expect(kinds).toEqual([
      'automation',
      'api_key',
      'api_key',
      'webhook',
      'billing_contact',
      'pending_invite',
    ])
    // An automation with another owner is not the leaving member's problem.
    expect(check.items.find((item) => item.id === 'auto-2')).toBeUndefined()
    const stale = check.items.find((item) => item.id === 'key-stale')
    expect(stale?.action).toBe('revoke')
    expect(stale?.detail).toContain('90 days')
    const webhook = check.items.find((item) => item.id === 'hook-1')
    expect(webhook?.detail).toContain('failed')
  })

  it('blocks on the billing contact until it is replaced, and says so on the screen', () => {
    const state: HandoverState = { resolved: {} }
    const progress = handoverProgress(check.items, state)
    expect(progress.remainingBlocking).toBe(1)
    expect(progress.canTransfer).toBe(false)
    expect(check.blockingCount).toBe(1)
  })

  it('refuses a transfer with nobody to hand it to, and offers an invite instead of dead-ending', () => {
    const decision = resolveHandoverItem({
      state: { resolved: {} },
      itemId: 'auto-1',
      action: 'transfer',
      byMemberId: 'm-owner',
      at: '2026-12-03T09:00:00.000Z',
      eligibleMembers: [],
    })
    expect(decision.ok).toBe(false)
    expect(decision.offerInvite).toBe(true)
  })

  it('stores a resolution the registry accepts, and remembers it between visits', () => {
    const decision = resolveHandoverItem({
      state: { resolved: {} },
      itemId: 'billing_contact',
      action: 'replace',
      byMemberId: 'm-owner',
      at: '2026-12-03T09:00:00.000Z',
      eligibleMembers: ['m-owner', 'm-2'],
    })
    expect(decision.ok).toBe(true)
    if (!decision.ok) return
    const stored = { leavingMemberId: 'm-1', resolved: decision.state.resolved }
    expect(
      decideSettingWrite({
        key: 'workspace.handover',
        value: stored,
        currentValue: null,
        planId: 'free',
      }),
    ).toEqual({ allowed: true, reason: null, needsConfirmation: false })
    const progress = handoverProgress(check.items, decision.state)
    expect(progress.remainingBlocking).toBe(0)
    expect(progress.canTransfer).toBe(true)
  })

  it('refuses a stored resolution with an action the rule does not have', () => {
    const written = decideSettingWrite({
      key: 'workspace.handover',
      value: {
        leavingMemberId: 'm-1',
        resolved: {
          'auto-1': {
            action: 'delete-forever',
            byMemberId: 'm-owner',
            at: '2026-12-03T09:00:00.000Z',
          },
        },
      },
      currentValue: null,
      planId: 'free',
    })
    expect(written.allowed).toBe(false)
    expect(written.reason).toContain('action')
  })
})
