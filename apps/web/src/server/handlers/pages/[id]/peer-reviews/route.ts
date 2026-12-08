/**
 * Peer review of a shared page (spec 09 COL-1070 to COL-1075).
 *
 * GET  /api/pages/[id]/reviews?workspaceId=            every request on the page, with its reviews
 * POST /api/pages/[id]/reviews?workspaceId=  { action: ... }
 *   request  { reviewerIds, mode, dueAt?, rubric }   ask one to five classmates to review
 *   rubric   { requestId, rubric }                   change the rubric before the first review
 *   draft    { requestId, scores, versionId? }        save a reviewer's draft
 *   submit   { requestId, versionId? }                submit it, or edit inside the fifteen minutes
 *   withdraw { requestId }                            take it back before the author opens it
 *   open     { requestId, reviewId }                  the author opened a review
 *   cancel   { requestId }                            end every reviewer's access at once
 *   remove   { reviewId, asTeacher }                  a teacher removes a review, which is logged
 *
 * The rules are pure functions in `@learning-hub/core/reviews`, so the server and the client refuse
 * the same things with the same codes.
 */
import { z } from 'zod'
import {
  cancelPeerReviewRound,
  createPeerReviewRound,
  getPeerReviewRound,
  listPeerReviewRounds,
  listPeerReviews,
  markPeerReviewOpened,
  removePeerReview,
  savePeerReviewDraft,
  setPeerReviewRubric,
  submitPeerReview,
  withdrawPeerReview,
} from '@learning-hub/db/repos/peer-reviews'
import {
  MAX_CRITERIA,
  MAX_CRITERION_COMMENT,
  MAX_REVIEWERS,
  REVIEWER_LEVEL,
  averageScore,
  canWithdraw,
  changedSinceReview,
  reviewRequestProblem,
  reviewSafetyProblem,
  reviewPhase,
  reviewerLabel,
  rubricComplete,
  rubricEditable,
  rubricProblem,
  type RubricCriterion,
  type RubricScore,
} from '@learning-hub/core/reviews/index'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, routeId, scopedPage, type IdContext } from '../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ workspaceId: z.string().optional() }).strict()

const criterionSchema = z
  .object({
    name: z.string().min(1).max(200),
    comment: z.string().max(MAX_CRITERION_COMMENT).optional(),
  })
  .strict()

const scoreSchema = z
  .object({
    index: z
      .number()
      .int()
      .min(0)
      .max(MAX_CRITERIA - 1),
    score: z.number().int().min(1).max(4),
    comment: z.string().max(MAX_CRITERION_COMMENT).optional(),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('request'),
      reviewerIds: z.array(z.string().min(1).max(128)).min(1).max(MAX_REVIEWERS),
      mode: z.enum(['named', 'anonymous']).default('named'),
      dueAt: z.number().int().positive().optional(),
      rubric: z.array(criterionSchema).min(1).max(MAX_CRITERIA),
    })
    .strict(),
  z
    .object({
      action: z.literal('rubric'),
      requestId: z.string().min(1).max(64),
      rubric: z.array(criterionSchema).min(1).max(MAX_CRITERIA),
    })
    .strict(),
  z
    .object({
      action: z.literal('draft'),
      requestId: z.string().min(1).max(64),
      scores: z.array(scoreSchema).max(MAX_CRITERIA),
      versionId: z.string().min(1).max(128).nullable().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('submit'),
      requestId: z.string().min(1).max(64),
      versionId: z.string().min(1).max(128).nullable().optional(),
    })
    .strict(),
  z.object({ action: z.literal('withdraw'), requestId: z.string().min(1).max(64) }).strict(),
  z
    .object({
      action: z.literal('open'),
      requestId: z.string().min(1).max(64),
      reviewerId: z.string().min(1).max(128),
    })
    .strict(),
  z.object({ action: z.literal('cancel'), requestId: z.string().min(1).max(64) }).strict(),
  z
    .object({
      action: z.literal('remove'),
      reviewId: z.string().min(1).max(128),
      asTeacher: z.boolean().default(false),
    })
    .strict(),
])

/** A request with its reviews, as the author reads it. */
function requestView(requestId: string, currentVersionId: string | null, now: number) {
  const request = getPeerReviewRound(requestId)
  if (!request) return null
  const reviews = listPeerReviews(requestId).map((review, index) => ({
    id: review.id,
    status: review.status,
    phase: reviewPhase(
      {
        status: review.status,
        submittedAtMs: review.submittedAt,
        openedAtMs: review.openedAt,
      },
      now,
    ),
    reviewer: reviewerLabel({
      mode: request.mode,
      index,
      reviewer: { reviewerId: review.reviewerId, name: review.reviewerId },
    }),
    reviewerId: request.mode === 'named' ? review.reviewerId : null,
    scores: review.scores,
    average: averageScore(review.scores),
    versionId: review.versionId,
    changed: currentVersionId ? changedSinceReview(review, currentVersionId) : false,
    submittedAt: review.submittedAt,
  }))
  return {
    request: {
      id: request.id,
      pageId: request.pageId,
      authorId: request.authorId,
      mode: request.mode,
      dueAt: request.dueAt,
      rubric: request.rubric,
      cancelledAt: request.cancelledAt,
      createdAt: request.createdAt,
    },
    reviews,
  }
}

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  requirePrincipal(req)
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  readQuery(req, querySchema)
  return pageAction(() => {
    const detail = scopedPage(pageId, workspaceId)
    const now = Date.now()
    const currentVersionId = `v-${detail.page.updatedAt}`
    const requests = listPeerReviewRounds(detail.page.id).map((request) => {
      const view = requestView(request.id, currentVersionId, now)
      return view ?? { request, reviews: [] }
    })
    return Response.json({ requests })
  })
})

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req)
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    const detail = scopedPage(pageId, workspaceId)
    const page = detail.page
    const now = Date.now()
    const currentVersionId = `v-${page.updatedAt}`

    switch (input.action) {
      case 'request': {
        const problem = reviewRequestProblem({
          authorId: principal.actorId,
          reviewerIds: input.reviewerIds,
          nowMs: now,
          dueAtMs: input.dueAt ?? null,
        })
        if (problem) throw new ApiError(422, 'Review request refused', undefined, problem)
        const rubricProblemFound = rubricProblem(input.rubric)
        if (rubricProblemFound)
          throw new ApiError(422, 'Rubric refused', undefined, rubricProblemFound)
        const request = createPeerReviewRound({
          id: `review-request-${page.id}-${now}`,
          pageId: page.id,
          workspaceId,
          authorId: principal.actorId,
          mode: input.mode,
          dueAt: input.dueAt ?? null,
          rubric: input.rubric as RubricCriterion[],
          reviewerIds: input.reviewerIds,
        })
        return Response.json(
          {
            request,
            reviewers: input.reviewerIds,
            level: REVIEWER_LEVEL,
            view: requestView(request.id, currentVersionId, now),
          },
          { status: 201 },
        )
      }
      case 'rubric': {
        const request = getPeerReviewRound(input.requestId)
        if (!request || request.pageId !== page.id)
          throw new ApiError(404, 'Review request not found')
        const submitted = listPeerReviews(request.id).some(
          (review) => review.status === 'submitted',
        )
        if (!rubricEditable(submitted ? 1 : null))
          throw new ApiError(409, 'The rubric is fixed', undefined, 'rubric.fixed')
        const problem = rubricProblem(input.rubric)
        if (problem) throw new ApiError(422, 'Rubric refused', undefined, problem)
        setPeerReviewRubric({ id: request.id, rubric: input.rubric as RubricCriterion[] })
        return Response.json({ view: requestView(request.id, currentVersionId, now) })
      }
      case 'draft': {
        const request = getPeerReviewRound(input.requestId)
        if (!request || request.pageId !== page.id)
          throw new ApiError(404, 'Review request not found')
        if (request.cancelledAt !== null)
          throw new ApiError(409, 'The request was cancelled', undefined, 'reviews.cancelled')
        const safety = reviewSafetyProblem({
          text: input.scores.map((score) => score.comment ?? '').join(' '),
          blocked: false,
          reviewerYoung: false,
          sameClassGroup: true,
        })
        if (safety) throw new ApiError(422, 'Review refused', undefined, safety)
        const review = savePeerReviewDraft({
          id: `review-${request.id}-${principal.actorId}`,
          roundId: request.id,
          reviewerId: principal.actorId,
          scores: input.scores as RubricScore[],
          versionId: input.versionId ?? null,
        })
        return Response.json({ review, view: requestView(request.id, currentVersionId, now) })
      }
      case 'submit': {
        const request = getPeerReviewRound(input.requestId)
        if (!request || request.pageId !== page.id)
          throw new ApiError(404, 'Review request not found')
        const draft = listPeerReviews(request.id).find(
          (review) => review.reviewerId === principal.actorId,
        )
        if (!draft) throw new ApiError(404, 'Review not found')
        if (!rubricComplete(request.rubric, draft.scores))
          throw new ApiError(422, 'Score every criterion', undefined, 'rubric.incomplete')
        const review = submitPeerReview(
          {
            roundId: request.id,
            reviewerId: principal.actorId,
            versionId: input.versionId ?? currentVersionId,
          },
          { now },
        )
        return Response.json({ review, view: requestView(request.id, currentVersionId, now) })
      }
      case 'withdraw': {
        const request = getPeerReviewRound(input.requestId)
        if (!request || request.pageId !== page.id)
          throw new ApiError(404, 'Review request not found')
        const existing = listPeerReviews(request.id).find(
          (review) => review.reviewerId === principal.actorId,
        )
        if (!existing) throw new ApiError(404, 'Review not found')
        if (
          !canWithdraw({
            status: existing.status,
            submittedAtMs: existing.submittedAt,
            openedAtMs: existing.openedAt,
          })
        )
          throw new ApiError(409, 'The author has opened this review', undefined, 'review.opened')
        withdrawPeerReview({ roundId: request.id, reviewerId: principal.actorId }, { now })
        return Response.json({ view: requestView(request.id, currentVersionId, now) })
      }
      case 'open': {
        const request = getPeerReviewRound(input.requestId)
        if (!request || request.pageId !== page.id)
          throw new ApiError(404, 'Review request not found')
        markPeerReviewOpened({ roundId: request.id, reviewerId: input.reviewerId }, { now })
        return Response.json({ view: requestView(request.id, currentVersionId, now) })
      }
      case 'cancel': {
        const request = getPeerReviewRound(input.requestId)
        if (!request || request.pageId !== page.id)
          throw new ApiError(404, 'Review request not found')
        const cancelled = cancelPeerReviewRound({ id: request.id, nowMs: now })
        return Response.json({ request: cancelled, accessEnded: true })
      }
      case 'remove': {
        if (!input.asTeacher)
          throw new ApiError(403, 'Only a teacher may remove a review', undefined, 'review.teacher')
        // The review is a child of a round, and the round has to be this page's (#2421).
        const removed = removePeerReview(input.reviewId, { pageId: page.id })
        if (!removed) throw new ApiError(404, 'Review not found')
        return Response.json({ removed: true, logged: { kind: 'review.removed', atMs: now } })
      }
    }
  })
})
