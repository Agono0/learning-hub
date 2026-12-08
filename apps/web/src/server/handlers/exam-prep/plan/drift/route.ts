/**
 * GET /api/exam-prep/plan/drift?examId=3 — has the plan the learner saved gone out of date
 * (spec 19/03, PLN-125)?
 *
 * The saved plan carries the inputs it was computed from. This route recomputes the same figures
 * from the learner's card state now and compares them: seen cards, mean exam-day recall, days left
 * and the per-day limit (rule 1). A five-point recall change or any lost day marks it stale
 * (rule 2), and the answer states the numbers before and after (rule 4). Nothing is regenerated
 * here: a stale plan keeps working until the learner accepts the offer (rule 3). A plan whose exam
 * row is gone is orphaned and is never offered (rule 7).
 */
import { detectDrift, driftOffer } from '@learning-hub/core/exam-prep'
import { runExamPrep } from '@learning-hub/db/repos/exam-prep'
import { getReadinessExam } from '@learning-hub/db/repos/readiness'
import { getSavedExamPlan } from '@learning-hub/db/repos/saved-exam-plans'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { examInWorkspace, examScope, planSeat } from '../../_shared'
import { withRoute } from '@/lib/api'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

function fail(status: number, body: Record<string, unknown>) {
  return Response.json({ ok: false, ...body }, { status })
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const examId = Number(new URL(req.url).searchParams.get('examId'))
  if (!Number.isInteger(examId) || examId <= 0) return fail(400, { error: 'examId is required' })
  // The drift of a plan is only the caller's business when the exam is theirs (#7089).
  if (!examInWorkspace(examId, principal)) return fail(404, { error: 'exam not found' })

  // The caller's own saved plan (#8213), never another member's for the same shared exam date.
  const saved = getSavedExamPlan(examId, { scope: examScope(principal), seat: planSeat(principal) })
  if (!saved) return fail(404, { error: 'no saved plan for this exam' })
  const stored = JSON.parse(saved.assumptionsJson) as {
    inputs?: { seenCards: number; meanExamRecall: number; daysLeft: number; perDay: number }
  }
  if (!stored.inputs) return fail(409, { error: 'the saved plan predates drift tracking' })

  const exam = getReadinessExam(examId, undefined, examScope(principal))
  if (!exam) {
    return Response.json({
      ok: true,
      orphaned: true,
      stale: false,
      offer: driftOffer(stored.inputs, stored.inputs, { orphaned: true }),
    })
  }

  const run = await runExamPrep({
    examId,
    target: 0.85,
    perDay: stored.inputs.perDay,
    minGain: 0.01,
    maxReviewsPerCard: 3,
    workspaceId: writeScope(principal).workspaceId,
  })
  if (!run.ok) return fail(run.status, { error: run.error })

  const now = {
    seenCards: run.value.plan.summary.seenCards,
    meanExamRecall: run.value.plan.summary.planned,
    daysLeft: run.value.plan.days.filter((d) => !d.rest).length,
    perDay: run.value.plan.options.perDay,
  }
  const drift = detectDrift(stored.inputs, now)
  return Response.json({
    ok: true,
    computedAt: saved.computedAt,
    stale: drift.stale,
    staleBecause: drift.staleBecause,
    changes: drift.changes,
    offer: driftOffer(stored.inputs, now),
  })
})
