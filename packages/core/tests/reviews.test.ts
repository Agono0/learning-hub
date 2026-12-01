/** Review requests (spec 09 COL-036). */
import { describe, expect, it } from 'vitest'
import {
  DECLINE_REASONS,
  OPEN_REVIEW_BANNER_THRESHOLD,
  acceptReview,
  assignedOpenRequests,
  canRequestReview,
  cancelReview,
  completeReview,
  declineReview,
  reviewBannerNeeded,
  reviewOpen,
  reviewOverdue,
  type ReviewRequest,
} from '../src/collaboration/reviews'

const request = (over: Partial<ReviewRequest> = {}): ReviewRequest => ({
  id: 'r1',
  targetKind: 'comment',
  targetId: 'c1',
  pageId: 'p1',
  assigneeId: 'nour',
  assignerId: 'me',
  dueAt: null,
  state: 'requested',
  declineReason: null,
  createdAt: 1_000,
  updatedAt: 1_000,
  ...over,
})

describe('review request states', () => {
  it('lets only the assignee accept or complete, and notifies the assigner', () => {
    expect(acceptReview({ request: request(), actorId: 'nour', at: 2_000 })).toMatchObject({
      ok: true,
      request: { state: 'accepted' },
      notify: 'assigner',
    })
    expect(acceptReview({ request: request(), actorId: 'me', at: 2_000 })).toEqual({
      ok: false,
      key: 'reviews.forbidden',
    })
    expect(
      completeReview({ request: request({ state: 'accepted' }), actorId: 'nour', at: 3_000 }),
    ).toMatchObject({ ok: true, request: { state: 'done' } })
  })

  it('declines only with a reason from the list', () => {
    expect(DECLINE_REASONS).toEqual(['not-mine', 'no-time', 'wrong-person'])
    expect(
      declineReview({ request: request(), actorId: 'nour', reason: 'meh', at: 2_000 }),
    ).toEqual({ ok: false, key: 'reviews.decline.reason' })
    expect(
      declineReview({ request: request(), actorId: 'nour', reason: 'no-time', at: 2_000 }),
    ).toMatchObject({ ok: true, request: { state: 'declined', declineReason: 'no-time' } })
  })

  it('lets only the assigner cancel, and only while open', () => {
    expect(cancelReview({ request: request(), actorId: 'nour', at: 2_000 })).toEqual({
      ok: false,
      key: 'reviews.forbidden',
    })
    expect(cancelReview({ request: request({ state: 'done' }), actorId: 'me', at: 2_000 })).toEqual(
      { ok: false, key: 'reviews.state' },
    )
    expect(cancelReview({ request: request(), actorId: 'me', at: 2_000 })).toMatchObject({
      ok: true,
      notify: 'assignee',
    })
  })

  it('refuses naming yourself as the assignee', () => {
    expect(canRequestReview({ assignerId: 'me', assigneeId: 'me' })).toEqual({
      ok: false,
      key: 'reviews.assignee.self',
    })
    expect(canRequestReview({ assignerId: 'me', assigneeId: 'nour' })).toEqual({ ok: true })
  })
})

describe('overdue, assignment and the banner', () => {
  it('is overdue only when open and past its due date', () => {
    expect(reviewOverdue(request({ dueAt: 500 }), 1_000)).toBe(true)
    expect(reviewOverdue(request({ dueAt: 5_000 }), 1_000)).toBe(false)
    expect(reviewOverdue(request({ dueAt: 500, state: 'done' }), 1_000)).toBe(false)
    expect(reviewOverdue(request({ dueAt: null }), 1_000)).toBe(false)
  })

  it('assigned to me reads open requests only', () => {
    const list = [
      request({ id: 'a' }),
      request({ id: 'b', state: 'done' }),
      request({ id: 'c', assigneeId: 'someone-else' }),
    ]
    expect(assignedOpenRequests(list, 'nour').map((r) => r.id)).toEqual(['a'])
    expect(reviewOpen(request())).toBe(true)
    expect(reviewOpen(request({ state: 'declined' }))).toBe(false)
  })

  it('needs the banner only above fifty open requests', () => {
    expect(reviewBannerNeeded(OPEN_REVIEW_BANNER_THRESHOLD)).toBe(false)
    expect(reviewBannerNeeded(OPEN_REVIEW_BANNER_THRESHOLD + 1)).toBe(true)
  })
})
