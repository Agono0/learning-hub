/**
 * Peer review of shared pages (spec 09 COL-1070 to COL-1075). The rules live in
 * `@learning-hub/core/reviews`; this file stores the request, its rubric and one row per reviewer.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { pageReviewRequests, pageReviews } from '../schema'
import type {
  RubricCriterion,
  RubricScore,
  ReviewMode,
  ReviewStatus,
} from '@learning-hub/core/reviews/index'

export interface ReviewRequestRecord {
  id: string
  pageId: string
  workspaceId: string
  authorId: string
  mode: ReviewMode
  dueAt: number | null
  rubric: RubricCriterion[]
  cancelledAt: number | null
  createdAt: number
}

export interface ReviewRecord {
  id: string
  requestId: string
  reviewerId: string
  status: ReviewStatus
  scores: RubricScore[]
  versionId: string | null
  submittedAt: number | null
  openedAt: number | null
  withdrawnAt: number | null
  updatedAt: number
}

const toRequest = (row: typeof pageReviewRequests.$inferSelect): ReviewRequestRecord => ({
  id: row.id,
  pageId: row.pageId,
  workspaceId: row.workspaceId,
  authorId: row.authorId,
  mode: row.mode,
  dueAt: row.dueAt ?? null,
  rubric: row.rubric,
  cancelledAt: row.cancelledAt ?? null,
  createdAt: row.createdAt,
})

const toReview = (row: typeof pageReviews.$inferSelect): ReviewRecord => ({
  id: row.id,
  requestId: row.requestId,
  reviewerId: row.reviewerId,
  status: row.status,
  scores: row.scores,
  versionId: row.versionId ?? null,
  submittedAt: row.submittedAt ?? null,
  openedAt: row.openedAt ?? null,
  withdrawnAt: row.withdrawnAt ?? null,
  updatedAt: row.updatedAt,
})

export function createReviewRequest(
  input: {
    id: string
    pageId: string
    workspaceId: string
    authorId: string
    mode: ReviewMode
    dueAt?: number | null
    rubric: RubricCriterion[]
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReviewRequestRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  db.insert(pageReviewRequests)
    .values({
      id: input.id,
      pageId: input.pageId,
      workspaceId: input.workspaceId,
      authorId: input.authorId,
      mode: input.mode,
      dueAt: input.dueAt ?? null,
      rubric: input.rubric,
      cancelledAt: null,
      createdAt: now,
    })
    .run()
  const saved = getReviewRequest(input.id, { db })
  if (!saved) throw new Error('review request insert returned no row')
  return saved
}

export function getReviewRequest(
  id: string,
  opts: { db?: LearningHubDB } = {},
): ReviewRequestRecord | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(pageReviewRequests).where(eq(pageReviewRequests.id, id)).all()[0]
  return row ? toRequest(row) : null
}

/** Requests on a page, newest first. */
export function listReviewRequests(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): ReviewRequestRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageReviewRequests)
    .where(eq(pageReviewRequests.pageId, pageId))
    .orderBy(desc(pageReviewRequests.createdAt))
    .all()
    .map(toRequest)
}

/** Cancelling ends the reviewers' access at once. */
export function cancelReviewRequest(
  input: { id: string; nowMs: number },
  opts: { db?: LearningHubDB } = {},
): ReviewRequestRecord | null {
  const db = opts.db ?? getDb()
  db.update(pageReviewRequests)
    .set({ cancelledAt: input.nowMs })
    .where(eq(pageReviewRequests.id, input.id))
    .run()
  return getReviewRequest(input.id, { db })
}

/** Replace the rubric while no review has been submitted. */
export function setReviewRubric(
  input: { id: string; rubric: RubricCriterion[] },
  opts: { db?: LearningHubDB } = {},
): ReviewRequestRecord | null {
  const db = opts.db ?? getDb()
  db.update(pageReviewRequests)
    .set({ rubric: input.rubric })
    .where(eq(pageReviewRequests.id, input.id))
    .run()
  return getReviewRequest(input.id, { db })
}

/** One reviewer's row on a request, or null when they have not started. */
export function getReview(
  input: { requestId: string; reviewerId: string },
  opts: { db?: LearningHubDB } = {},
): ReviewRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(pageReviews)
    .where(
      and(eq(pageReviews.requestId, input.requestId), eq(pageReviews.reviewerId, input.reviewerId)),
    )
    .all()[0]
  return row ? toReview(row) : null
}

/** Write a reviewer's draft, creating the row the first time. */
export function saveReviewDraft(
  input: {
    id: string
    requestId: string
    reviewerId: string
    scores: RubricScore[]
    versionId?: string | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReviewRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getReview(input, { db })
  if (existing) {
    db.update(pageReviews)
      .set({
        scores: input.scores,
        versionId: input.versionId ?? existing.versionId,
        updatedAt: now,
      })
      .where(eq(pageReviews.id, existing.id))
      .run()
  } else {
    db.insert(pageReviews)
      .values({
        id: input.id,
        requestId: input.requestId,
        reviewerId: input.reviewerId,
        status: 'draft',
        scores: input.scores,
        versionId: input.versionId ?? null,
        submittedAt: null,
        openedAt: null,
        withdrawnAt: null,
        updatedAt: now,
      })
      .run()
  }
  const saved = getReview(input, { db })
  if (!saved) throw new Error('review draft returned no row')
  return saved
}

/** Submit a draft, or edit one still inside its window. */
export function submitReview(
  input: { requestId: string; reviewerId: string; versionId?: string | null },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReviewRecord | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getReview(input, { db })
  if (!existing) return null
  db.update(pageReviews)
    .set({
      status: 'submitted',
      submittedAt: existing.submittedAt ?? now,
      versionId: input.versionId ?? existing.versionId,
      updatedAt: now,
    })
    .where(eq(pageReviews.id, existing.id))
    .run()
  return getReview(input, { db })
}

/** Withdraw a submitted review that the author has not opened. */
export function withdrawReview(
  input: { requestId: string; reviewerId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReviewRecord | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getReview(input, { db })
  if (!existing) return null
  db.update(pageReviews)
    .set({ status: 'withdrawn', withdrawnAt: now, updatedAt: now })
    .where(eq(pageReviews.id, existing.id))
    .run()
  return getReview(input, { db })
}

/** Mark that the author opened a review, which is what makes withdrawing too late. */
export function markReviewOpened(
  input: { requestId: string; reviewerId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): ReviewRecord | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getReview(input, { db })
  if (!existing) return null
  db.update(pageReviews)
    .set({ openedAt: existing.openedAt ?? now, updatedAt: now })
    .where(eq(pageReviews.id, existing.id))
    .run()
  return getReview(input, { db })
}

/** Every review on a request, oldest first so the author reads them in order. */
export function listReviews(requestId: string, opts: { db?: LearningHubDB } = {}): ReviewRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(pageReviews)
    .where(eq(pageReviews.requestId, requestId))
    .orderBy(asc(pageReviews.updatedAt))
    .all()
    .map(toReview)
}

/** A teacher's removal, which deletes the row rather than hiding it. */
export function removeReview(id: string, opts: { db?: LearningHubDB } = {}): boolean {
  const db = opts.db ?? getDb()
  const before = db.select().from(pageReviews).where(eq(pageReviews.id, id)).all().length
  db.delete(pageReviews).where(eq(pageReviews.id, id)).run()
  return before > 0
}
