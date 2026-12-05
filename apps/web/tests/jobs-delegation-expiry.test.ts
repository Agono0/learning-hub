/** The expiry pass for acting-for grants (spec 11.39, PRM-436). */
import { describe, expect, it } from 'vitest'
import { runDelegationExpiry } from '@learning-hub/core/jobs/delegation-expiry'
import { EXPIRED_RETENTION_MS, EXPIRY_NOTICE_LEAD_MS, type Delegation } from '@learning-hub/core/permissions/delegation'

const NOW = 1_800_000_000_000

function grant(overrides: Partial<Delegation> = {}): Delegation {
  return {
    id: 'del-1',
    workspaceId: 'ws-1',
    delegatorId: 'ana',
    delegateId: 'ben',
    scope: ['content.read'],
    startsAt: NOW - 1000,
    endsAt: NOW + EXPIRY_NOTICE_LEAD_MS - 1,
    reason: 'Covering while on leave.',
    status: 'active',
    createdAt: NOW - 2000,
    acceptedAt: NOW - 1500,
    endedAt: null,
    endedBy: null,
    endReason: null,
    noticesSent: { beforeEnd: false, atEnd: false },
    ...overrides,
  }
}

describe('runDelegationExpiry', () => {
  it('sends the before-end notice to both people once', () => {
    const first = runDelegationExpiry([grant()], NOW)
    expect(first.notices).toEqual([{ delegationId: 'del-1', kind: 'before_end', toIds: ['ana', 'ben'] }])
    const second = runDelegationExpiry(first.delegations, NOW + 1000)
    expect(second.notices).toEqual([])
  })

  it('expires a grant past its end and sends the end notice', () => {
    const result = runDelegationExpiry([grant({ endsAt: NOW - 1 })], NOW)
    expect(result.delegations[0]?.status).toBe('expired')
    expect(result.notices.map((n) => n.kind)).toEqual(['before_end', 'at_end'])
  })

  it('sends the end notice once when the before-end notice already went', () => {
    const result = runDelegationExpiry(
      [grant({ endsAt: NOW - 1, noticesSent: { beforeEnd: true, atEnd: false } })],
      NOW,
    )
    expect(result.notices.map((n) => n.kind)).toEqual(['at_end'])
  })

  it('archives an expired grant only after the 30 day keep window', () => {
    const expired = grant({ status: 'expired', endsAt: NOW - EXPIRED_RETENTION_MS })
    expect(runDelegationExpiry([expired], NOW).archivedIds).toEqual(['del-1'])
    const recent = grant({ status: 'expired', endsAt: NOW - 1 })
    expect(runDelegationExpiry([recent], NOW).archivedIds).toEqual([])
  })
})
