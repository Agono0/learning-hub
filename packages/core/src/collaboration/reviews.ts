/**
 * Assignments and review requests (spec 09 COL-036): a comment, block or page
 * handed to one person to check, with an optional due date and a small state
 * machine, so "please look at this" is tracked instead of lost in a thread.
 *
 * Rules this module owns:
 *  - one assignee, one target (comment, block or page), an optional due date and
 *    a state: requested, accepted, done or declined;
 *  - only the assignee accepts, declines or completes; only the assigner
 *    cancels;
 *  - declining needs a reason from the short list and notifies the assigner;
 *  - a due date in the past marks the request overdue, which is what the inbox
 *    filter reads;
 *  - completing a review request never resolves the comment thread on its own;
 *    the assignee chooses that separately;
 *  - a page with more than fifty open requests shows one summary banner rather
 *    than fifty badges.
 */

export const REVIEW_STATES = ['requested', 'accepted', 'done', 'declined'] as const
export type ReviewState = (typeof REVIEW_STATES)[number]

/** Why an assignee declined. */
export const DECLINE_REASONS = ['not-mine', 'no-time', 'wrong-person'] as const
export type DeclineReason = (typeof DECLINE_REASONS)[number]

/** What a request points at. */
export const REVIEW_TARGETS = ['comment', 'block', 'page'] as const
export type ReviewTarget = (typeof REVIEW_TARGETS)[number]

/** Above this many open requests on one page, the page shows a banner. */
export const OPEN_REVIEW_BANNER_THRESHOLD = 50

export interface ReviewRequest {
  id: string
  targetKind: ReviewTarget
  targetId: string
  pageId: string
  assigneeId: string
  assignerId: string
  dueAt: number | null
  state: ReviewState
  declineReason: DeclineReason | null
  createdAt: number
  updatedAt: number
}

export type ReviewRefusal =
  'reviews.forbidden' | 'reviews.decline.reason' | 'reviews.state' | 'reviews.assignee.self'

export type ReviewDecision =
  | { ok: true; request: ReviewRequest; notify: 'assigner' | 'assignee' | null }
  | { ok: false; key: ReviewRefusal }

/** Only the assignee answers a request, and only while it is open. */
function assigneeDecision(
  input: { request: ReviewRequest; actorId: string; next: ReviewState },
  mutate: (request: ReviewRequest) => ReviewRequest,
  notify: 'assigner' | null,
): ReviewDecision {
  if (input.request.assigneeId !== input.actorId) return { ok: false, key: 'reviews.forbidden' }
  if (input.request.state !== 'requested' && input.request.state !== 'accepted') {
    return { ok: false, key: 'reviews.state' }
  }
  return { ok: true, request: mutate(input.request), notify }
}

/** The assignee accepts. */
export function acceptReview(input: {
  request: ReviewRequest
  actorId: string
  at: number
}): ReviewDecision {
  return assigneeDecision(
    { request: input.request, actorId: input.actorId, next: 'accepted' },
    (request) => ({ ...request, state: 'accepted', updatedAt: input.at }),
    'assigner',
  )
}

/** The assignee completes it; the thread stays open unless they resolve it separately. */
export function completeReview(input: {
  request: ReviewRequest
  actorId: string
  at: number
}): ReviewDecision {
  return assigneeDecision(
    { request: input.request, actorId: input.actorId, next: 'done' },
    (request) => ({ ...request, state: 'done', updatedAt: input.at }),
    'assigner',
  )
}

/** The assignee declines with a reason from the list. */
export function declineReview(input: {
  request: ReviewRequest
  actorId: string
  reason: string
  at: number
}): ReviewDecision {
  if (!(DECLINE_REASONS as readonly string[]).includes(input.reason)) {
    return { ok: false, key: 'reviews.decline.reason' }
  }
  return assigneeDecision(
    { request: input.request, actorId: input.actorId, next: 'declined' },
    (request) => ({
      ...request,
      state: 'declined',
      declineReason: input.reason as DeclineReason,
      updatedAt: input.at,
    }),
    'assigner',
  )
}

/** Only the assigner cancels, and only while the request is open. */
export function cancelReview(input: {
  request: ReviewRequest
  actorId: string
  at: number
}): ReviewDecision {
  if (input.request.assignerId !== input.actorId) return { ok: false, key: 'reviews.forbidden' }
  if (input.request.state !== 'requested' && input.request.state !== 'accepted') {
    return { ok: false, key: 'reviews.state' }
  }
  return {
    ok: true,
    request: { ...input.request, state: 'declined', updatedAt: input.at },
    notify: 'assignee',
  }
}

/** A new request cannot name the assigner as its own assignee. */
export function canRequestReview(input: {
  assignerId: string
  assigneeId: string
}): { ok: true } | { ok: false; key: 'reviews.assignee.self' } {
  if (input.assignerId === input.assigneeId) return { ok: false, key: 'reviews.assignee.self' }
  return { ok: true }
}

/** Open means someone still has to act on it. */
export function reviewOpen(request: ReviewRequest): boolean {
  return request.state === 'requested' || request.state === 'accepted'
}

/** Past its due date and still open. */
export function reviewOverdue(request: ReviewRequest, now: number): boolean {
  return reviewOpen(request) && request.dueAt !== null && request.dueAt < now
}

/** The inbox's "assigned to me" filter reads the open requests of one person. */
export function assignedOpenRequests(
  requests: readonly ReviewRequest[],
  assigneeId: string,
): ReviewRequest[] {
  return requests.filter((request) => request.assigneeId === assigneeId && reviewOpen(request))
}

/** More than fifty open requests on a page collapse into one banner. */
export function reviewBannerNeeded(openCount: number): boolean {
  return openCount > OPEN_REVIEW_BANNER_THRESHOLD
}
