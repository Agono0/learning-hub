/** A deletion request that meets a hold (spec 11.33, PRM-376). */
import { describe, expect, it } from 'vitest'
import { answerDeletionRequest, afterRelease, type DeletionRequest } from '@learning-hub/core/compliance/requests'
import type { Hold, HoldItem } from '@learning-hub/core/compliance/holds'

const NOW = 1_800_000_000_000
const request: DeletionRequest = {
  id: 'req-1',
  subjectId: 'person-9',
  workspaceId: 'ws-1',
  scopeItemIds: ['item-a', 'item-b'],
  requestedAt: NOW,
}
const items: HoldItem[] = [
  { id: 'item-a', workspaceId: 'ws-1', kind: 'item', ancestorIds: [] },
  { id: 'item-b', workspaceId: 'ws-1', kind: 'item', ancestorIds: [] },
]
const hold: Hold = {
  id: 'hold-1',
  workspaceId: 'ws-1',
  scope: 'items',
  scopeIds: ['item-a'],
  matterRef: 'MAT-14',
  reason: 'Court file 2026/14, preserved for disclosure.',
  placedBy: 'owner-1',
  placedAt: NOW,
  accountLevel: false,
  reviewedAt: null,
  releasedAt: null,
  releasedBy: null,
  releaseReason: null,
}

describe('answerDeletionRequest', () => {
  it('deletes what is outside the hold and holds the rest, honestly partial (PRM-376 rules 1 and 2)', () => {
    const { record, response } = answerDeletionRequest(request, items, [hold])
    expect(record.deletedIds).toEqual(['item-b'])
    expect(record.heldIds).toEqual(['item-a'])
    expect(record.blockedByHoldIds).toEqual(['hold-1'])
    expect(response.kind).toBe('partial')
    expect(response.reason).toBe('legal_obligation')
  })

  it('never names the requester and never lets consent waive a hold (PRM-376 rules 3 and 5)', () => {
    const { response } = answerDeletionRequest(request, items, [hold])
    expect(response.requesterNamed).toBe(false)
    expect(response.consentCanWaive).toBe(false)
    expect(response.matterRefs).toEqual(['MAT-14'])
    expect(response.consentNotice).not.toBeNull()
  })

  it('is complete with no notice when no hold applies', () => {
    const { response } = answerDeletionRequest(request, items, [])
    expect(response.kind).toBe('complete')
    expect(response.consentNotice).toBeNull()
    expect(response.deletedCount).toBe(2)
  })

  it('marks the record as not replayable (PRM-376 rule 4)', () => {
    const { record } = answerDeletionRequest(request, items, [hold])
    expect(record.replayable).toBe(false)
  })
})

describe('afterRelease', () => {
  it('does not replay the request and tells the person they may ask again', () => {
    const { record } = answerDeletionRequest(request, items, [hold])
    expect(afterRelease(record)).toEqual({ replayed: false, notice: 'may_ask_again' })
  })
})
