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
import { db } from '@learning-hub/db/client'
import { decks } from '@learning-hub/db/schema/01-content'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { drillMark, pickWeakestSection } from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { inCallerWorkspace, requireDeckInNamedWorkspace } from '@/server/deck-scope'
import { examWorkspace } from '../../exam-profiles/_shared'
import { drillRequestSchema } from '../../exam-profiles/schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

/**
 * GET /api/exam-attempts/drill - where a one-tap "drill my weakest section" would start: the
 * lowest-scoring section of the most recent closed sitting of a paper (drills are skipped, so a
 * short practice run never becomes the thing to drill from). `source` is null when there is no
 * closed, scored sitting, and the hub then shows no button rather than guessing.
 */
export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const latest = examProfilesRepo
    .listExamAttempts({ workspaceId })
    .find((a) => a.status !== 'running' && a.score !== null && drillMark(a.configSnapshot) === null)
  if (!latest || !latest.score) return Response.json({ source: null })
  const fractions = new Map(latest.score.perSection.map((s) => [s.id, s.fraction]))
  const asked = new Map(latest.paper.sections.map((s) => [s.id, s.questions.length]))
  const sections = latest.configSnapshot.sections
  const weakestId = pickWeakestSection(
    sections.map((s) => ({
      id: s.id,
      latest: fractions.get(s.id) ?? null,
      questions: asked.get(s.id) ?? 0,
    })),
  )
  const weakest = sections.find((s) => s.id === weakestId)
  if (!weakest) return Response.json({ source: null })
  return Response.json({
    source: {
      attemptId: latest.id,
      profileId: latest.profileId,
      sectionId: weakest.id,
      sectionNameEn: weakest.nameEn,
      sectionNameAr: weakest.nameAr,
      fraction: fractions.get(weakest.id) ?? null,
      questions: asked.get(weakest.id) ?? 0,
    },
  })
})

export const POST = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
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
    // The offer list is the caller's own decks (#8233). The decks that are actually drilled are
    // checked below; an offer the check would refuse is another workspace's deck name shown to a
    // member who cannot use it.
    const rows = await db
      .select({ id: decks.id, name: decks.name })
      .from(decks)
      .where(inCallerWorkspace(decks.workspaceId, workspaceId))
      .orderBy(asc(decks.name))
    throw new ApiError(
      400,
      'Choose the decks to drill from: this sitting did not record them.',
      { decks: rows },
      'decks_required',
    )
  }

  // A drill draws its questions from these decks, so each is checked against the sitting's
  // workspace before the paper is assembled (#2421).
  for (const deckId of deckIds) requireDeckInNamedWorkspace(deckId, workspaceId)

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
