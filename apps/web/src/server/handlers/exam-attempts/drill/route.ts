/**
 * /api/exam-attempts/drill - a timed drill on one section of a closed sitting
 * (spec 24/31 ARE-316 targeted weak-topic practice, ARE-230 timed sprint).
 *
 * The drill is a real sitting of one section: the same assembly, the same
 * server clock, the same grading and the same review. It is stored as an
 * attempt whose config is the single-section plan and carries the `drill` mark,
 * so it never counts as a sitting of the paper for the retake rule and never
 * enters the paper's trend.
 *
 * The pool comes from the learner's own choice first, then from the decks the
 * source sitting recorded. When neither exists the request is refused with the
 * deck list attached, so the screen can ask: a deck is never picked by row
 * order (the same rule the misses panel follows).
 */
import { asc } from 'drizzle-orm'
import { db, decks, examProfilesRepo } from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { examRequest } from '../../exam-profiles/_shared'
import { drillRequestSchema } from '../../exam-profiles/schema'

export const POST = withRoute(async (req: Request) => {
  const { workspaceId } = await examRequest(req)
  const body = await readJson(req, drillRequestSchema)
  const source = examProfilesRepo.getExamAttempt(body.fromAttemptId, { workspaceId })
  if (!source) {
    throw new ApiError(404, 'That sitting is not here any more.', undefined, 'source_not_found')
  }

  let deckIds = body.deckIds ?? []
  if (deckIds.length === 0) {
    const recorded = source.paper.sourceDeckIds ?? []
    if (recorded.length > 0) deckIds = recorded
  }
  if (deckIds.length === 0) {
    const rows = await db
      .select({ id: decks.id, name: decks.name })
      .from(decks)
      .orderBy(asc(decks.name))
    throw new ApiError(
      400,
      'Choose the decks to drill from: this sitting did not record them.',
      { decks: rows },
      'decks_required',
    )
  }

  const seed = body.seed ?? Math.floor(Math.random() * 2_147_483_647)
  const result = examProfilesRepo.startDrillAttempt(
    {
      fromAttemptId: body.fromAttemptId,
      sectionId: body.sectionId,
      deckIds,
      seed,
      ...(typeof body.minutes === 'number' ? { minutes: body.minutes } : {}),
    },
    { workspaceId },
  )
  if (!result.ok) {
    const status =
      result.code === 'source_not_found' ? 404 : result.code === 'source_running' ? 409 : 400
    throw new ApiError(status, result.message, undefined, result.code)
  }

  return Response.json(
    {
      ok: true,
      attempt: {
        id: result.attempt.id,
        startedAt: result.attempt.startedAt,
        endsAt: result.attempt.endsAt,
      },
      plan: {
        sectionId: result.plan.sectionId,
        nameEn: result.plan.nameEn,
        nameAr: result.plan.nameAr,
        questionCount: result.plan.questionCount,
        minutes: result.plan.minutes,
        minutesChosen: result.plan.minutesChosen,
      },
    },
    { status: 201 },
  )
})
