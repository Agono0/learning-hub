/**
 * Review requests storage (spec 09 COL-036). The state machine — who may accept, decline,
 * complete or cancel, and which reasons are allowed — lives in
 * `@learning-hub/core/collaboration/reviews`; this file stores the decisions it makes.
 */
import { and, desc, eq, inArray } from 'drizzle-orm'
import {
  acceptReview,
  cancelReview,
  canRequestReview,
  completeReview,
  declineReview,
  reviewOpen,
  type ReviewDecision,
  type ReviewRequest,
  type ReviewState,
  type ReviewTarget,
} from '@learning-hub/core/collaboration/reviews'
import { getDb, type LearningHubDB } from '../client'
import { reviewRequests } from '../schema'

function toRequest(row: typeof reviewRequests.$inferSelect): ReviewRequest {
  return {
    id: row.id,
    targetKind: row.targetKind as ReviewTarget,
    targetId: row.targetId,
    pageId: row.pageId,
    assigneeId: row.assigneeId,
    assignerId: row.assignerId,
    dueAt: row.dueAt,
    state: row.state as ReviewState,
    declineReason: (row.declineReason ?? null) as ReviewRequest['declineReason'],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export type CreateReviewOutcome =
  { ok: true; request: ReviewRequest } | { ok: false; key: 'reviews.assignee.self' }

/** Create a request; naming yourself as the assignee is refused. */
export function createReviewRequest(
  input: {
    id: string
    targetKind: ReviewTarget
    targetId: string
    pageId: string
    assigneeId: string
    assignerId: string
    dueAt?: number | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): CreateReviewOutcome {
  const decision = canRequestReview({
    assignerId: input.assignerId,
    assigneeId: input.assigneeId,
  })
  if (!decision.ok) return { ok: false, key: decision.key }
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const [row] = db
    .insert(reviewRequests)
    .values({
      id: input.id,
      targetKind: input.targetKind,
      targetId: input.targetId,
      pageId: input.pageId,
      assigneeId: input.assigneeId,
      assignerId: input.assignerId,
      dueAt: input.dueAt ?? null,
      state: 'requested',
      declineReason: null,
      createdAt: now,
      updatedAt: now,
    })
    .returning()
    .all()
  if (!row) throw new Error('review request insert returned no row')
  return { ok: true, request: toRequest(row) }
}

/** One request, or null when it does not exist. */
export function getReviewRequest(
  id: string,
  opts: { db?: LearningHubDB } = {},
): ReviewRequest | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(reviewRequests).where(eq(reviewRequests.id, id)).get()
  return row ? toRequest(row) : null
}

export type ReviewAction = 'accept' | 'decline' | 'complete' | 'cancel'

/** Apply one of the four answers, through the core rules. */
export function answerReview(
  input: { id: string; actorId: string; action: ReviewAction; reason?: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReviewDecision {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const request = getReviewRequest(input.id, { db })
  if (!request) return { ok: false, key: 'reviews.state' }
  const decision =
    input.action === 'accept'
      ? acceptReview({ request, actorId: input.actorId, at: now })
      : input.action === 'complete'
        ? completeReview({ request, actorId: input.actorId, at: now })
        : input.action === 'decline'
          ? declineReview({ request, actorId: input.actorId, reason: input.reason ?? '', at: now })
          : cancelReview({ request, actorId: input.actorId, at: now })
  if (!decision.ok) return decision
  db.update(reviewRequests)
    .set({
      state: decision.request.state,
      declineReason: decision.request.declineReason,
      updatedAt: decision.request.updatedAt,
    })
    .where(eq(reviewRequests.id, input.id))
    .run()
  return decision
}

/** Requests on a page or assigned to a person, newest first. */
export function listReviewRequests(
  input: { pageId?: string; assigneeId?: string; openOnly?: boolean },
  opts: { db?: LearningHubDB } = {},
): ReviewRequest[] {
  const db = opts.db ?? getDb()
  const where = []
  if (input.pageId) where.push(eq(reviewRequests.pageId, input.pageId))
  if (input.assigneeId) where.push(eq(reviewRequests.assigneeId, input.assigneeId))
  if (input.openOnly) where.push(inArray(reviewRequests.state, ['requested', 'accepted']))
  const rows = db
    .select()
    .from(reviewRequests)
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(reviewRequests.createdAt))
    .all()
  return rows.map(toRequest)
}

/** How many requests on a page still need someone; the banner threshold reads this. */
export function openReviewCount(pageId: string, opts: { db?: LearningHubDB } = {}): number {
  return listReviewRequests({ pageId }, opts).filter(reviewOpen).length
}
