/**
 * POST /api/exam-prep/plan/regenerate — the one action a stale plan's offer runs (spec 19/03,
 * PLN-125).
 *
 * It recomputes the plan, stores it as a new version with its timestamp and inputs (rule 5), and
 * replaces the saved plan so the learner is not left choosing between two (PLN-325 rule 4). Only the
 * newest three versions are kept; the answer says how many older ones were dropped (rule 6). An
 * exam whose row is gone is refused rather than regenerated (rule 7).
 */
import { z } from 'zod'
import { runExamPrep } from '@learning-hub/db/repos/exam-prep'
import { savePlanVersion } from '@learning-hub/db/repos/prep-plan-versions'
import { saveExamPlan } from '@learning-hub/db/repos/saved-exam-plans'
import { requirePrincipal } from '@/lib/auth'
import { readJson, withRoute } from '@/lib/api'
import { writeScope } from '@/server/write-scope'
import { examInWorkspace, planSeat } from '../../_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const bodySchema = z.object({
  examId: z.number().int().positive(),
  perDay: z.number().int().min(0).max(100).optional(),
})

function fail(status: number, body: Record<string, unknown>) {
  return Response.json({ ok: false, ...body }, { status })
}

/** A short stable hash of the inputs, so two regenerations from the same state are recognisable. */
function inputsHash(inputs: Record<string, number>): string {
  const text = JSON.stringify(inputs, Object.keys(inputs).sort())
  let hash = 0
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0
  return (hash >>> 0).toString(16)
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  // Regenerating replaces a saved plan, so the exam has to be the caller's (#2421).
  if (!examInWorkspace(body.examId, principal)) return fail(404, { error: 'exam not found' })

  const run = await runExamPrep({
    examId: body.examId,
    target: 0.85,
    perDay: body.perDay ?? 30,
    minGain: 0.01,
    maxReviewsPerCard: 3,
    workspaceId: writeScope(principal).workspaceId,
  })
  if (!run.ok) return fail(run.status, { error: run.error })

  const inputs = {
    seenCards: run.value.plan.summary.seenCards,
    meanExamRecall: run.value.plan.summary.planned,
    daysLeft: run.value.plan.days.filter((d) => !d.rest).length,
    perDay: run.value.plan.options.perDay,
  }
  const createdAt = new Date().toISOString()
  const { version, dropped } = savePlanVersion({
    examId: body.examId,
    createdAt,
    mode: 'exam-prep',
    inputsHash: inputsHash(inputs),
    inputs,
    plan: {
      exam: run.value.plan.exam,
      days: run.value.plan.days.length,
      summary: run.value.plan.summary,
    },
  })
  const saved = saveExamPlan(
    {
      examId: body.examId,
      computedAt: createdAt,
      assumptions: {
        inputs,
        perDay: inputs.perDay,
        plannedReviews: run.value.plan.summary.plannedReviews,
        studyDays: run.value.plan.summary.studyDays,
        restDays: run.value.plan.summary.restDays,
        exam: run.value.plan.exam,
        from: run.value.plan.from,
        assumptions: run.value.plan.assumptions,
      },
    },
    // Replaced in the caller's own seat (#8213): on a shared exam date this used to replace the plan
    // whichever member computed it last, acceptance included.
    { ...planSeat(principal), workspaceId: writeScope(principal).workspaceId },
  )
  return Response.json({
    ok: true,
    version: { id: version.id, createdAt: version.createdAt, inputsHash: version.inputsHash },
    dropped,
    saved,
    stale: false,
  })
})
