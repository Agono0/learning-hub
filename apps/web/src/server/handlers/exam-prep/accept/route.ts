/**
 * POST /api/exam-prep/accept — accept a review plan and create its study blocks (spec 19.24, PLN-321).
 *
 * The plan itself is a read-only estimate (`/api/exam-prep`); this is the only action that creates
 * work, and what it creates is dated study blocks, never review dates: the scheduler's due dates
 * stay exactly as they were (rule 2). Every block carries the exam it serves (rule 3).
 *
 *   POST /api/exam-prep/accept  { examId: 3 }
 *   POST /api/exam-prep/accept  { examId: 3, dryRun: true }   // states what it would create
 *   optional: target=0.85, perDay=30, minGain=0.01, maxReviewsPerCard=3,
 *             rest=[0,6], deckIds=[1,2] — the same knobs as GET /api/exam-prep, so the plan the
 *             learner accepts is the plan they were shown.
 *
 * A dry run writes nothing and states how many blocks and minutes the accept would create
 * (rule 7). A second accept by the same seat is refused with 409 and the date that seat already
 * accepted (rule 4, #8212: the acceptance is keyed by the exam and the seat, so on a shared exam date
 * one member's accept no longer refuses another's). Rest days produce no block at all (PLN-319
 * rule 7). An exam is required: the acceptance is keyed by it.
 */
import { z } from 'zod'
import { PREP_DEFAULTS, placeAcceptedBlocks, previewAccept } from '@learning-hub/core/exam-prep'
import { acceptExamPlan, getPlanAcceptance } from '@learning-hub/db/repos/exam-plan-accepts'
import { runExamPrep } from '@learning-hub/db/repos/exam-prep'
import { listPlannedBlocks } from '@learning-hub/db/repos/planned-blocks'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { requireDeckInCallerScope } from '@/server/deck-scope'
import { readJson, withRoute } from '@/lib/api'
import { examInWorkspace, examScope, planSeat } from '../_shared'
import { blockSeat } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const bodySchema = z.object({
  examId: z.number().int().positive(),
  dryRun: z.boolean().optional(),
  target: z.number().min(0.5).max(0.99).default(PREP_DEFAULTS.targetRecall),
  perDay: z.number().int().min(0).max(100).default(30),
  minGain: z.number().min(0).max(0.5).default(0.01),
  maxReviewsPerCard: z.number().int().min(1).max(10).default(3),
  rest: z.array(z.number().int().min(0).max(6)).max(7).optional(),
  deckIds: z.array(z.number().int().positive()).max(200).optional(),
})

function fail(status: number, body: Record<string, unknown>) {
  return Response.json({ ok: false, ...body }, { status })
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  // The exam is the caller's, and so is every deck the plan is built over (#2421).
  if (!examInWorkspace(body.examId, principal)) return fail(404, { error: 'exam not found' })
  for (const deckId of body.deckIds ?? []) requireDeckInCallerScope(deckId, principal)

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

  // The caller's own acceptance (#8212): on a shared exam date another member's accept is a separate
  // act, so it neither refuses this one nor is refused by it.
  const accepted = getPlanAcceptance(body.examId, {
    scope: examScope(principal),
    seat: planSeat(principal),
  })
  const decision = previewAccept(run.value.plan, {
    examTitle: run.value.title,
    alreadyAcceptedAt: accepted?.acceptedAt ?? null,
    examId: body.examId,
  })
  if (!decision.ok) {
    const alreadyAccepted = decision.reason === 'already-accepted'
    return fail(alreadyAccepted ? 409 : 422, {
      reason: decision.reason,
      error: decision.detail,
      ...(alreadyAccepted ? { acceptedAt: accepted?.acceptedAt ?? null } : {}),
    })
  }

  // What the plan's days already hold, so an accepted block never lands on top of another one.
  const dates = decision.preview.blocks.map((b) => b.date)
  const occupied: Record<string, { startMinute: number; endMinute: number }[]> = {}
  for (const row of listPlannedBlocks(
    { from: dates[0]!, to: dates[dates.length - 1]! },
    // The caller's own blocks (#8209): another member's 09:00 does not occupy this seat's day.
    { scope: writeScope(principal), seat: blockSeat(principal) },
  )) {
    ;(occupied[row.date] ??= []).push({ startMinute: row.startMinute, endMinute: row.endMinute })
  }
  const { placed, unplaced } = placeAcceptedBlocks(decision.preview.blocks, occupied)
  const totalMinutes = placed.reduce((sum, b) => sum + b.minutes, 0)
  const preview = { ...decision.preview, blocks: placed, totalMinutes }

  if (body.dryRun) {
    return Response.json({ ok: true, dryRun: true, willCreate: placed.length, unplaced, preview })
  }
  if (!placed.length) {
    return fail(409, {
      reason: 'no-room',
      error: 'Every block of this plan is already taken by other planned blocks on those days.',
      unplaced,
    })
  }

  const acceptedAt = new Date().toISOString()
  const result = acceptExamPlan(
    {
      examId: body.examId,
      examTitle: run.value.title,
      acceptedAt,
      plannedReviews: decision.preview.plannedReviews,
      blocks: placed,
    },
    // Recorded against the caller's seat (#8212), from the principal and never from the request.
    { seat: planSeat(principal), workspaceId: writeScope(principal).workspaceId },
  )
  if (!result.created) {
    return fail(409, {
      reason: 'already-accepted',
      acceptedAt: result.acceptedAt,
      error: `This plan was already accepted on ${result.acceptedAt}; accepting again would double the blocks.`,
    })
  }
  return Response.json({
    ok: true,
    dryRun: false,
    acceptedAt,
    blockCount: result.blockCount,
    totalMinutes: result.totalMinutes,
    unplaced,
    preview,
  })
})
