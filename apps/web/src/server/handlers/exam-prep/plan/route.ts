/**
 * /api/exam-prep/plan — the plan a learner saves and comes back to (spec 19.24, PLN-325).
 *
 *   GET    /api/exam-prep/plan?examId=3     the saved plan with its marks
 *   POST   /api/exam-prep/plan  { examId }  compute and save it, replacing the saved one
 *   DELETE /api/exam-prep/plan?examId=3     discard it, stating how many blocks went
 *
 * A saved plan carries the date it was computed and the assumptions it used (rule 1). It is marked
 * stale when the review history moved enough that the estimate would change, and the mark states
 * the date of the last computation (rule 2). A stale plan is still readable and recomputing is one
 * action (rule 3); recomputing replaces the saved plan rather than adding a second one (rule 4).
 * Discarding removes the blocks it created and says how many (rule 5). A plan whose exam day has
 * passed is marked past, not deleted (rule 6).
 */
import { z } from 'zod'
import { PREP_DEFAULTS, savedPlanMarks } from '@learning-hub/core/exam-prep'
import { getPlanAcceptance } from '@learning-hub/db/repos/exam-plan-accepts'
import { runExamPrep } from '@learning-hub/db/repos/exam-prep'
import { getReadinessExam } from '@learning-hub/db/repos/readiness'
import {
  countCardsAddedSince,
  countCardsReviewedSince,
  discardSavedPlan,
  getSavedExamPlan,
  saveExamPlan,
} from '@learning-hub/db/repos/saved-exam-plans'
import { requirePrincipal } from '@/lib/auth'
import { readJson, withRoute } from '@/lib/api'
import { writeScope } from '@/server/write-scope'
import { examInWorkspace, examScope, planSeat } from '../_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const bodySchema = z.object({
  examId: z.number().int().positive(),
  // The target default belongs to the planner that uses it, so changing it there moves this.
  target: z.number().min(0.5).max(0.99).default(PREP_DEFAULTS.targetRecall),
  perDay: z.number().int().min(0).max(100).default(30),
  minGain: z.number().min(0).max(0.5).default(0.01),
  maxReviewsPerCard: z.number().int().min(1).max(10).default(3),
  rest: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  deckIds: z.array(z.number().int().positive()).max(200).optional(),
})

const dayKey = (d: Date) => d.toISOString().slice(0, 10)

function fail(status: number, body: Record<string, unknown>) {
  return Response.json({ ok: false, ...body }, { status })
}

/** The marks for one saved plan, from what changed since it was computed. */
function marksFor(
  examId: number,
  saved: { computedAt: string; assumptionsJson: string },
  principal: Parameters<typeof examScope>[0],
) {
  const exam = getReadinessExam(examId, undefined, examScope(principal))
  const assumptions = JSON.parse(saved.assumptionsJson) as { plannedReviews?: number }
  return savedPlanMarks(
    {
      computedAt: saved.computedAt,
      acceptedAt:
        getPlanAcceptance(examId, { scope: examScope(principal), seat: planSeat(principal) })
          ?.acceptedAt ?? null,
      reviewsSince: countCardsReviewedSince(saved.computedAt, { scope: writeScope(principal) }),
      cardsAddedSince: countCardsAddedSince(saved.computedAt, { scope: writeScope(principal) }),
      examDay: exam ? exam.date.slice(0, 10) : null,
      today: dayKey(new Date()),
    },
    { plannedReviews: assumptions.plannedReviews ?? 0 },
  )
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const examId = Number(new URL(req.url).searchParams.get('examId'))
  if (!Number.isInteger(examId) || examId <= 0) return fail(400, { error: 'examId is required' })
  // A plan is read only for an exam in the caller's workspace (#2421).
  if (!examInWorkspace(examId, principal)) return fail(404, { error: 'exam not found' })
  // The plan is the caller's own (#8213): the seat comes from the principal, so a member reads
  // their own saved plan and never the install's.
  const saved = getSavedExamPlan(examId, { scope: examScope(principal), seat: planSeat(principal) })
  if (!saved) return Response.json({ ok: true, saved: null, marks: null })
  return Response.json({ ok: true, saved, marks: marksFor(examId, saved, principal) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  // The exam the plan is computed for is the caller's (#2421).
  if (!examInWorkspace(body.examId, principal)) return fail(404, { error: 'exam not found' })

  const run = await runExamPrep({
    examId: body.examId,
    target: body.target,
    perDay: body.perDay,
    minGain: body.minGain,
    maxReviewsPerCard: body.maxReviewsPerCard,
    restWeekdays: body.rest,
    deckIds: body.deckIds,
    workspaceId: writeScope(principal).workspaceId,
  })
  if (!run.ok) return fail(run.status, { error: run.error })

  // The inputs drift is measured on, stored with the plan so a later read can compare them
  // (PLN-125 rule 1: seen cards, mean exam-day recall, days left, the per-day limit).
  const inputs = {
    seenCards: run.value.plan.summary.seenCards,
    meanExamRecall: run.value.plan.summary.planned,
    daysLeft: run.value.plan.days.filter((d) => !d.rest).length,
    perDay: body.perDay,
  }
  const assumptions = {
    inputs,
    target: body.target,
    perDay: body.perDay,
    minGain: body.minGain,
    maxReviewsPerCard: body.maxReviewsPerCard,
    restWeekdays: body.rest ?? [],
    deckIds: body.deckIds ?? [],
    plannedReviews: run.value.plan.summary.plannedReviews,
    studyDays: run.value.plan.summary.studyDays,
    restDays: run.value.plan.summary.restDays,
    exam: run.value.plan.exam,
    from: run.value.plan.from,
    assumptions: run.value.plan.assumptions,
  }
  const saved = saveExamPlan(
    {
      examId: body.examId,
      computedAt: new Date().toISOString(),
      assumptions,
      acceptedAt:
        getPlanAcceptance(body.examId, { scope: examScope(principal), seat: planSeat(principal) })
          ?.acceptedAt ?? null,
    },
    // Saved into the caller's own seat (#8213), so computing a plan cannot replace another member's.
    { ...planSeat(principal), workspaceId: writeScope(principal).workspaceId },
  )
  return Response.json({ ok: true, saved, marks: marksFor(body.examId, saved, principal) })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const examId = Number(new URL(req.url).searchParams.get('examId'))
  if (!Number.isInteger(examId) || examId <= 0) return fail(400, { error: 'examId is required' })
  // Discarding removes blocks and an acceptance, so the exam has to be the caller's (#2421).
  if (!examInWorkspace(examId, principal)) return fail(404, { error: 'exam not found' })
  // Discards the caller's own saved plan (#8213); the acceptance and blocks it also removes are
  // still keyed on the exam alone until #8212 and #8209 give those tables a seat.
  const result = discardSavedPlan(examId, { seat: planSeat(principal) })
  if (!result.discarded) return fail(404, { error: 'no saved plan for this exam' })
  return Response.json({ ok: true, ...result })
})
