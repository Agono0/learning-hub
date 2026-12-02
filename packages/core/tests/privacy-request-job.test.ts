import { describe, expect, it } from 'vitest'

import type { MemberRecordRow } from '../src/privacy/member-request'
import {
  assembleInventory,
  deliveryExpiry,
  jobState,
  memberWithheldNotice,
  reviewPermission,
  withhold,
} from '../src/privacy/request-job'

const rows: MemberRecordRow[] = [
  { id: 'a', kind: 'comment', workspaceId: 'ws-1', principalId: 'me' },
  { id: 'b', kind: 'attributed_content', workspaceId: 'ws-1', principalId: 'me' },
  { id: 'c', kind: 'comment', workspaceId: 'ws-1', principalId: 'me' },
  { id: 'd', kind: 'audit', workspaceId: 'ws-1', principalId: 'me' },
]

describe('MDR-003 rules 1 and 6: the inventory is reproducible', () => {
  it('counts rows per kind', () => {
    expect(assembleInventory(rows)).toEqual([
      { kind: 'attributed_content', count: 1 },
      { kind: 'audit', count: 1 },
      { kind: 'comment', count: 2 },
    ])
  })

  it('gives an identical inventory on a second run over the same rows', () => {
    expect(assembleInventory(rows)).toEqual(assembleInventory([...rows]))
  })

  it('gives an empty inventory for an empty answer', () => {
    expect(assembleInventory([])).toEqual([])
  })
})

describe('MDR-003 rule 7: the reviewer is never the requester', () => {
  it('refuses the requester as their own reviewer', () => {
    expect(reviewPermission('me', 'me')).toEqual({
      allowed: false,
      reason: 'reviewer-is-requester',
    })
  })

  it('allows a different person', () => {
    expect(reviewPermission('reviewer', 'me')).toEqual({ allowed: true })
  })
})

describe('MDR-003 rule 3: a withheld row is recorded with a reason', () => {
  it('records the row and its reason', () => {
    const withheld = withhold([], 'a', 'names another member')
    expect(withheld).toEqual([{ rowId: 'a', reason: 'names another member' }])
  })

  it('refuses a withholding with no reason', () => {
    expect(withhold([], 'a', '   ')).toEqual([])
  })

  it('tells the member only that some items were withheld', () => {
    const notice = memberWithheldNotice([{ rowId: 'a', reason: 'names another member' }])
    expect(notice).toBe('some items were withheld')
    expect(notice).not.toContain('names another member')
  })

  it('says nothing when nothing was withheld', () => {
    expect(memberWithheldNotice([])).toBeNull()
  })
})

describe('MDR-003 rule 4: a slow request is reported as running', () => {
  it('is complete when the job finished', () => {
    expect(jobState(true, 90_000, 60_000)).toBe('complete')
  })

  it('is running inside the limit', () => {
    expect(jobState(false, 1_000, 60_000)).toBe('running')
  })

  it('is running-past-limit, never failed, when it overruns', () => {
    expect(jobState(false, 61_000, 60_000)).toBe('running-past-limit')
  })
})

describe('MDR-003 rule 5: a delivered file expires on a stated schedule', () => {
  it('adds the retention window to the delivery date', () => {
    expect(deliveryExpiry('2026-03-01', 30)).toBe('2026-03-31')
  })
})
