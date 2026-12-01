/** Review and approval workflow (spec 09 COL-038). */
import { describe, expect, it } from 'vitest'
import {
  approvalStatus,
  approvalsRequired,
  canDecide,
  decide,
  removeReviewer,
  type ReviewApproval,
  type ReviewRule,
} from '../src/collaboration/approvals'

const rule = (over: Partial<ReviewRule> = {}): ReviewRule => ({
  id: 'rule-1',
  pageId: 'p1',
  requiredApprovals: 1,
  reviewerIds: ['nour', 'sam'],
  selfApproval: false,
  createdBy: 'me',
  createdAt: 1,
  ...over,
})

const approval = (over: Partial<ReviewApproval> = {}): ReviewApproval => ({
  ruleId: 'rule-1',
  pageId: 'p1',
  versionHash: 'v1',
  reviewerId: 'nour',
  decision: 'approved',
  comment: null,
  createdAt: 10,
  ...over,
})

describe('who approves', () => {
  it('takes approvals from listed reviewers only', () => {
    expect(canDecide({ rule: rule(), reviewerId: 'sam', authorId: 'me' })).toEqual({ ok: true })
    expect(canDecide({ rule: rule(), reviewerId: 'stranger', authorId: 'me' })).toEqual({
      ok: false,
      key: 'approvals.not-reviewer',
    })
  })

  it('does not count the author unless the rule allows self approval', () => {
    expect(
      canDecide({ rule: rule({ reviewerIds: ['me'] }), reviewerId: 'me', authorId: 'me' }),
    ).toEqual({ ok: false, key: 'approvals.self' })
    expect(
      canDecide({
        rule: rule({ reviewerIds: ['me'], selfApproval: true }),
        reviewerId: 'me',
        authorId: 'me',
      }),
    ).toEqual({ ok: true })
  })

  it('needs a comment to reject', () => {
    expect(
      decide({ rule: rule(), authorId: 'me', approval: approval({ decision: 'rejected' }) }),
    ).toEqual({ ok: false, key: 'approvals.comment' })
    expect(
      decide({
        rule: rule(),
        authorId: 'me',
        approval: approval({ decision: 'rejected', comment: 'Needs a source' }),
      }).ok,
    ).toBe(true)
  })
})

describe('approval state at a version', () => {
  it('counts approvals on the current version only and flags a page that moved on', () => {
    const status = approvalStatus({
      rule: rule(),
      approvals: [approval({ versionHash: 'v1' })],
      currentHash: 'v2',
    })
    expect(status.approved).toEqual([])
    expect(status.satisfied).toBe(false)
    expect(status.changedSinceApproval).toBe(true)
    expect(status.blocksPublish).toBe(true)
  })

  it('is satisfied once the required reviewers approve, and never counts one person twice', () => {
    const status = approvalStatus({
      rule: rule(),
      approvals: [approval(), approval({ reviewerId: 'nour', createdAt: 11 })],
      currentHash: 'v1',
    })
    expect(status.approved).toEqual(['nour'])
    expect(status.satisfied).toBe(true)
    expect(status.blocksPublish).toBe(false)
  })

  it('needs no approval without a rule, or when the rule names nobody', () => {
    expect(approvalsRequired(null)).toBe(0)
    expect(approvalStatus({ rule: null, approvals: [], currentHash: 'v1' }).blocksPublish).toBe(
      false,
    )
    expect(
      approvalStatus({ rule: rule({ reviewerIds: [] }), approvals: [], currentHash: 'v1' })
        .satisfied,
    ).toBe(true)
  })

  it('recomputes when a reviewer loses access', () => {
    const removed = removeReviewer({ rule: rule({ requiredApprovals: 2 }), reviewerId: 'sam' })
    expect(removed?.rule.reviewerIds).toEqual(['nour'])
    expect(removed?.rule.requiredApprovals).toBe(1)
    expect(removed?.notifyOwner).toBe(true)
    expect(removeReviewer({ rule: rule(), reviewerId: 'stranger' })).toBeNull()
  })
})
