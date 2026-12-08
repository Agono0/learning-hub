/**
 * Peer review of shared pages (spec 09 COL-1070 to COL-1075). The rules live in
 * `@learning-hub/core/reviews`; this file stores the request, its rubric and one row per reviewer.
 */
import { and, asc, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { peerReviewRounds, peerReviewScores } from '../schema'
import { answerReview, createReviewRequest, getReviewRequest } from './reviews'
import type {
  RubricCriterion,
  RubricScore,
  ReviewMode,
  ReviewStatus,
} from '@learning-hub/core/reviews/index'

export interface PeerReviewRoundRecord {
  id: string
  pageId: string
  workspaceId: string
  authorId: string
  mode: ReviewMode
  dueAt: number | null
  rubric: RubricCriterion[]
  /** Each reviewer and the `review_requests` row that carries their assignment. */
  reviewers: PeerReviewAssignment[]
  cancelledAt: number | null
  createdAt: number
}

export interface PeerReviewAssignment {
  reviewerId: string
  requestId: string
}

export interface PeerReviewRecord {
  id: string
  roundId: string
  reviewerId: string
  status: ReviewStatus
  scores: RubricScore[]
  versionId: string | null
  submittedAt: number | null
  openedAt: number | null
  withdrawnAt: number | null
  updatedAt: number
}

const toRequest = (row: typeof peerReviewRounds.$inferSelect): PeerReviewRoundRecord => ({
  id: row.id,
  pageId: row.pageId,
  workspaceId: row.workspaceId,
  authorId: row.authorId,
  mode: row.mode,
  dueAt: row.dueAt ?? null,
  rubric: row.rubric,
  reviewers: row.reviewers ?? [],
  cancelledAt: row.cancelledAt ?? null,
  createdAt: row.createdAt,
})

const toReview = (row: typeof peerReviewScores.$inferSelect): PeerReviewRecord => ({
  id: row.id,
  roundId: row.roundId,
  reviewerId: row.reviewerId,
  status: row.status,
  scores: row.scores,
  versionId: row.versionId ?? null,
  submittedAt: row.submittedAt ?? null,
  openedAt: row.openedAt ?? null,
  withdrawnAt: row.withdrawnAt ?? null,
  updatedAt: row.updatedAt,
})

export function createPeerReviewRound(
  input: {
    id: string
    pageId: string
    workspaceId: string
    authorId: string
    mode: ReviewMode
    dueAt?: number | null
    rubric: RubricCriterion[]
    reviewerIds: readonly string[]
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): PeerReviewRoundRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  // Each reviewer's assignment is main's `review_requests` row: that is what puts the review in
  // their inbox, gives it a state and a due date, and closes it when the review is done. The round
  // stores only the rubric and the mode, which that model has no place for.
  const reviewers: PeerReviewAssignment[] = []
  for (const reviewerId of input.reviewerIds) {
    const requestId = `review-${input.id}-${reviewerId}`
    const created = createReviewRequest(
      {
        id: requestId,
        targetKind: 'page',
        targetId: input.pageId,
        pageId: input.pageId,
        assigneeId: reviewerId,
        assignerId: input.authorId,
        dueAt: input.dueAt ?? null,
      },
      { db, now },
    )
    if (!created.ok) throw new Error(`review request refused: ${created.key}`)
    reviewers.push({ reviewerId, requestId })
  }
  db.insert(peerReviewRounds)
    .values({
      id: input.id,
      pageId: input.pageId,
      workspaceId: input.workspaceId,
      authorId: input.authorId,
      mode: input.mode,
      dueAt: input.dueAt ?? null,
      rubric: input.rubric,
      reviewers,
      cancelledAt: null,
      createdAt: now,
    })
    .run()
  const saved = getPeerReviewRound(input.id, { db })
  if (!saved) throw new Error('review request insert returned no row')
  return saved
}

export function getPeerReviewRound(
  id: string,
  opts: { db?: LearningHubDB } = {},
): PeerReviewRoundRecord | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(peerReviewRounds).where(eq(peerReviewRounds.id, id)).all()[0]
  return row ? toRequest(row) : null
}

/** Requests on a page, newest first. */
export function listPeerReviewRounds(
  pageId: string,
  opts: { db?: LearningHubDB } = {},
): PeerReviewRoundRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(peerReviewRounds)
    .where(eq(peerReviewRounds.pageId, pageId))
    .orderBy(desc(peerReviewRounds.createdAt))
    .all()
    .map(toRequest)
}

/** Cancelling ends the reviewers' access at once. */
export function cancelPeerReviewRound(
  input: { id: string; nowMs: number },
  opts: { db?: LearningHubDB } = {},
): PeerReviewRoundRecord | null {
  const db = opts.db ?? getDb()
  const round = getPeerReviewRound(input.id, { db })
  if (!round) return null
  db.update(peerReviewRounds)
    .set({ cancelledAt: input.nowMs })
    .where(eq(peerReviewRounds.id, input.id))
    .run()
  // Cancelling ends every reviewer's access at once, so their open requests close with it.
  for (const reviewer of round.reviewers) {
    const request = getReviewRequest(reviewer.requestId, { db })
    if (!request || request.state === 'done' || request.state === 'declined') continue
    answerReview(
      { id: reviewer.requestId, actorId: round.authorId, action: 'cancel' },
      { db, now: input.nowMs },
    )
  }
  return getPeerReviewRound(input.id, { db })
}

/** Replace the rubric while no review has been submitted. */
export function setPeerReviewRubric(
  input: { id: string; rubric: RubricCriterion[] },
  opts: { db?: LearningHubDB } = {},
): PeerReviewRoundRecord | null {
  const db = opts.db ?? getDb()
  db.update(peerReviewRounds)
    .set({ rubric: input.rubric })
    .where(eq(peerReviewRounds.id, input.id))
    .run()
  return getPeerReviewRound(input.id, { db })
}

/** One reviewer's row on a request, or null when they have not started. */
export function getPeerReview(
  input: { roundId: string; reviewerId: string },
  opts: { db?: LearningHubDB } = {},
): PeerReviewRecord | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(peerReviewScores)
    .where(
      and(
        eq(peerReviewScores.roundId, input.roundId),
        eq(peerReviewScores.reviewerId, input.reviewerId),
      ),
    )
    .all()[0]
  return row ? toReview(row) : null
}

/**
 * Move the reviewer's own `review_requests` row, so main's inbox and its open count follow the
 * review: a first draft accepts the assignment, submitting completes it, withdrawing declines it.
 */
function answerFor(
  roundId: string,
  reviewerId: string,
  action: 'accept' | 'complete' | 'decline',
  db: LearningHubDB,
  now: number,
): void {
  const round = getPeerReviewRound(roundId, { db })
  const assignment = round?.reviewers.find((row) => row.reviewerId === reviewerId)
  if (!assignment) return
  answerReview(
    { id: assignment.requestId, actorId: reviewerId, action, reason: 'no-time' },
    { db, now },
  )
}

/** Write a reviewer's draft, creating the row the first time. */
export function savePeerReviewDraft(
  input: {
    id: string
    roundId: string
    reviewerId: string
    scores: RubricScore[]
    versionId?: string | null
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): PeerReviewRecord {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getPeerReview(input, { db })
  if (existing) {
    db.update(peerReviewScores)
      .set({
        scores: input.scores,
        versionId: input.versionId ?? existing.versionId,
        updatedAt: now,
      })
      .where(eq(peerReviewScores.id, existing.id))
      .run()
  } else {
    db.insert(peerReviewScores)
      .values({
        id: input.id,
        roundId: input.roundId,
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
    answerFor(input.roundId, input.reviewerId, 'accept', db, now)
  }
  const saved = getPeerReview(input, { db })
  if (!saved) throw new Error('review draft returned no row')
  return saved
}

/** Submit a draft, or edit one still inside its window. */
export function submitPeerReview(
  input: { roundId: string; reviewerId: string; versionId?: string | null },
  opts: { db?: LearningHubDB; now?: number } = {},
): PeerReviewRecord | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getPeerReview(input, { db })
  if (!existing) return null
  db.update(peerReviewScores)
    .set({
      status: 'submitted',
      submittedAt: existing.submittedAt ?? now,
      versionId: input.versionId ?? existing.versionId,
      updatedAt: now,
    })
    .where(eq(peerReviewScores.id, existing.id))
    .run()
  answerFor(input.roundId, input.reviewerId, 'complete', db, now)
  return getPeerReview(input, { db })
}

/** Withdraw a submitted review that the author has not opened. */
export function withdrawPeerReview(
  input: { roundId: string; reviewerId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): PeerReviewRecord | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getPeerReview(input, { db })
  if (!existing) return null
  db.update(peerReviewScores)
    .set({ status: 'withdrawn', withdrawnAt: now, updatedAt: now })
    .where(eq(peerReviewScores.id, existing.id))
    .run()
  // The inbox closes a reviewer's own entry by declining it, while the request is still open. A
  // review withdrawn after it was submitted has already completed that request, and the state
  // machine has no way back, so the request stays done and the withdrawn state and time live here.
  answerFor(input.roundId, input.reviewerId, 'decline', db, now)
  return getPeerReview(input, { db })
}

/** Mark that the author opened a review, which is what makes withdrawing too late. */
export function markPeerReviewOpened(
  input: { roundId: string; reviewerId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): PeerReviewRecord | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const existing = getPeerReview(input, { db })
  if (!existing) return null
  db.update(peerReviewScores)
    .set({ openedAt: existing.openedAt ?? now, updatedAt: now })
    .where(eq(peerReviewScores.id, existing.id))
    .run()
  return getPeerReview(input, { db })
}

/** Every review on a request, oldest first so the author reads them in order. */
export function listPeerReviews(
  roundId: string,
  opts: { db?: LearningHubDB } = {},
): PeerReviewRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(peerReviewScores)
    .where(eq(peerReviewScores.roundId, roundId))
    .orderBy(asc(peerReviewScores.updatedAt))
    .all()
    .map(toReview)
}

/**
 * A teacher's removal, which deletes the row rather than hiding it.
 *
 * `pageId` is the page the request named. A review is addressed by its own id and belongs to a
 * round, so the id alone does not say which page it sits on; with `pageId` the removal happens only
 * when the review's round is that page's, which is what stops a console on one page from removing a
 * review on another (#2421). The route always passes it.
 */
export function removePeerReview(
  id: string,
  opts: { db?: LearningHubDB; pageId?: string } = {},
): boolean {
  const db = opts.db ?? getDb()
  const row = db.select().from(peerReviewScores).where(eq(peerReviewScores.id, id)).all()[0]
  if (!row) return false
  if (opts.pageId !== undefined) {
    const round = db
      .select({ pageId: peerReviewRounds.pageId })
      .from(peerReviewRounds)
      .where(eq(peerReviewRounds.id, row.roundId))
      .all()[0]
    if (!round || round.pageId !== opts.pageId) return false
  }
  db.delete(peerReviewScores).where(eq(peerReviewScores.id, id)).run()
  return true
}
