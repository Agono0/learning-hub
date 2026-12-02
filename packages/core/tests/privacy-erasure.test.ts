import { describe, expect, it } from 'vitest'

import {
  applyErasure,
  ERASURE_PLACEHOLDER_KEY,
  planErasure,
  type ErasureRow,
} from '../src/privacy/erasure'

const request = {
  workspaceId: 'ws-1',
  principalId: 'me',
  isSoleOwner: false,
  reviewHistory: 'keep-with-placeholder' as const,
}

const rows: ErasureRow[] = [
  { id: 'p1', kind: 'content', principalId: 'me', body: 'a page others rely on' },
  { id: 'r1', kind: 'review', principalId: 'me' },
  { id: 'a1', kind: 'audit', principalId: 'me', action: 'member.invited' },
  { id: 'x1', kind: 'content', principalId: 'someone-else', body: 'not mine' },
]

describe('MDR-002 rule 8: a sole owner is refused', () => {
  it('refuses with the ownership reason', () => {
    const decision = planErasure({ ...request, isSoleOwner: true })
    expect(decision).toEqual({ allowed: false, reason: 'sole-owner' })
  })
})

describe('MDR-002 rule 3: the review-history choice is stated, never silent', () => {
  it('refuses a request that did not state the choice', () => {
    const decision = planErasure({ ...request, reviewHistory: undefined })
    expect(decision).toEqual({ allowed: false, reason: 'review-history-not-stated' })
  })

  it('carries the stated choice into the plan', () => {
    const decision = planErasure(request)
    expect(decision.allowed).toBe(true)
    if (decision.allowed) expect(decision.plan.reviewHistory).toBe('keep-with-placeholder')
  })
})

describe('MDR-002 rules 2 and 4: content stays, audit keeps its action', () => {
  const decision = planErasure(request)
  if (!decision.allowed) throw new Error('the plan should be allowed')
  const result = applyErasure(rows, decision.plan)

  it('keeps the content the person wrote, body intact', () => {
    const page = result.rows.find((row) => row.id === 'p1')
    expect(page?.body).toBe('a page others rely on')
    expect(result.keptContent).toBe(1)
  })

  it('keeps the audit action and replaces the actor with the placeholder', () => {
    const audit = result.rows.find((row) => row.id === 'a1')
    expect(audit?.action).toBe('member.invited')
    expect(audit?.actorName).toBe(ERASURE_PLACEHOLDER_KEY)
    expect(result.keptAuditActions).toBe(1)
  })

  it('keeps the review row with the placeholder when that is the stated choice', () => {
    const review = result.rows.find((row) => row.id === 'r1')
    expect(review?.actorName).toBe(ERASURE_PLACEHOLDER_KEY)
    expect(result.deletedReviews).toBe(0)
  })

  it('leaves another member row untouched', () => {
    const other = result.rows.find((row) => row.id === 'x1')
    expect(other?.principalId).toBe('someone-else')
    expect(other?.actorName).toBeNull()
  })

  it('leaves the erased person id in no row at all', () => {
    expect(result.rows.some((row) => row.principalId === 'me')).toBe(false)
  })

  it('the placeholder is a translation key, not an English word', () => {
    expect(ERASURE_PLACEHOLDER_KEY).toMatch(/^privacy\.erasure\./)
  })
})

describe('MDR-002 rule 3: deleting review history when that is the choice', () => {
  it('removes the review rows and counts them', () => {
    const decision = planErasure({ ...request, reviewHistory: 'delete' })
    if (!decision.allowed) throw new Error('the plan should be allowed')
    const result = applyErasure(rows, decision.plan)
    expect(result.rows.some((row) => row.id === 'r1')).toBe(false)
    expect(result.deletedReviews).toBe(1)
  })
})
