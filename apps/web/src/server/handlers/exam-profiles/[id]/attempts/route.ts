/**
 * Sittings of one exam profile (spec 24/03 ARE-020 to ARE-026).
 *
 * GET  /api/exam-profiles/[id]/attempts - recent sittings of this profile.
 * POST /api/exam-profiles/[id]/attempts - assemble a paper from the chosen
 *      decks and open a sitting. The response carries the questions only:
 *      the answer key never leaves the server.
 */
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { checkRetake, drillMark, publicPaper } from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { requireDeckInNamedWorkspace } from '@/server/deck-scope'
import { examProfileId, examWorkspace, type IdContext } from '../../_shared'
import { startAttemptSchema } from '../../schema'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

/** GET /api/exam-profiles/[id]/attempts. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  return Response.json({
    attempts: examProfilesRepo.listExamAttempts({ workspaceId }, id).map((a) => ({
      id: a.id,
      status: a.status,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      fraction: a.score?.fraction ?? null,
      passed: a.passed,
    })),
  })
})

/** POST /api/exam-profiles/[id]/attempts { deckIds, seed?, smallPool?, minutes? }. */
export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = await examProfileId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const profile = examProfilesRepo.getExamProfile(id, { workspaceId })
  if (!profile) return Response.json({ error: 'Exam profile not found' }, { status: 404 })
  const body = await readJson(req, startAttemptSchema)
  // The paper is assembled over these decks, so each is checked against the sitting's workspace
  // before a single card is drawn (#2421).
  for (const deckId of body.deckIds) requireDeckInNamedWorkspace(deckId, workspaceId)
  // ARE-033: the limit is enforced here, before a paper is assembled, so a client cannot skip it.
  // A drill is practice on one section, not a sitting of the paper, so it never
  // spends a retake (ARE-033 rule 1, ARE-316).
  const verdict = checkRetake(
    profile.config.retake,
    examProfilesRepo
      .listExamAttempts({ workspaceId }, id)
      .filter((a) => drillMark(a.configSnapshot) === null),
    Date.now(),
  )
  if (!verdict.allowed) {
    throw new ApiError(
      429,
      'This paper cannot be sat again yet',
      { retryAfterMinutes: verdict.retryAfterMinutes, reason: verdict.reason },
      'exam_retake_wait',
    )
  }
  const minutes = body.minutes ?? profile.config.timing.totalMinutes
  const seed = body.seed ?? Math.floor(Math.random() * 2_147_483_647)
  try {
    const { attempt, paper } = examProfilesRepo.startExamAttempt(
      {
        profileId: id,
        deckIds: body.deckIds,
        seed,
        endsAtMs: Date.now() + minutes * 60_000,
        smallPool: body.smallPool,
      },
      { workspaceId },
    )
    return Response.json(
      {
        attempt: {
          id: attempt.id,
          startedAt: attempt.startedAt,
          endsAt: attempt.endsAt,
          profileVersion: attempt.profileVersion,
        },
        paper: publicPaper(paper),
      },
      { status: 201 },
    )
  } catch (err) {
    // A pool that cannot fill the paper is a client-fixable refusal, not a crash.
    const message = err instanceof Error ? err.message : ''
    if (message.startsWith('Assembly failed')) throw new ApiError(409, message)
    throw err
  }
})
