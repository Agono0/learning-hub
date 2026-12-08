/**
 * /api/exams/board - the teacher's board over a workspace's exams (spec 24.21
 * ARE-216, 24.26 ARE-248, ARE-249).
 *
 * GET ?workspaceId=W
 *   Every exam in the workspace with its sittings and their states: open
 *   sittings counted, closed ones with the score they stored, and the
 *   ungraded depth first (ARE-216 rule 2). Aggregates only: no per-member
 *   rows, because a sitting stores no member identity in this tree
 *   (ARE-038's member half is stated, not computed).
 *
 * GET ?workspaceId=W&profileId=N
 *   The item analysis of one exam: per question, percent correct, skip rate
 *   and average time with attempt counts always shown, and the option split
 *   for choice questions (ARE-248, ARE-249). Drills are practice and stay
 *   out of the class figures (ARE-248 rule 3).
 *
 * The board is a capability-gated route: the caller must hold
 * `courses.staff` (D3's catalog name). A learner is refused with
 * `capability_missing`; the exam owner holds the capability through the
 * wildcard.
 */
import { z } from 'zod'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { buildItemAnalysis } from '@learning-hub/core/exam-profiles'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { COURSE_STAFF_CAPABILITY } from '../../../curriculum-identity'
import { examWorkspace } from '../../exam-profiles/_shared'

export const access = { public: false, scope: 'actor', capability: 'courses.staff' } as const

const boardQuery = z.object({
  workspaceId: z.string().max(120).optional(),
  profileId: z.coerce.number().int().positive().optional(),
})

/**
 * The workspace the board reads: the query's when given, else the caller's
 * own. A query that names another workspace is refused, so the board can
 * never be read across a boundary by guessing an id.
 */
function boardWorkspace(
  principal: Parameters<typeof examWorkspace>[0],
  requested?: string,
): string {
  const own = examWorkspace(principal)
  if (requested !== undefined && requested !== own) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  return own
}

/** GET /api/exams/board. */
export const GET = withRoute(async (req: Request) => {
  const principal = await requirePrincipal(req, { capability: COURSE_STAFF_CAPABILITY })
  const query = readQuery(req, boardQuery)
  const workspaceId = boardWorkspace(principal, query.workspaceId)
  const opts = { workspaceId }
  const profiles = examProfilesRepo.listExamProfiles({ ...opts, includeArchived: true })

  if (query.profileId !== undefined) {
    const profile = profiles.find((p) => p.id === query.profileId)
    if (!profile) {
      throw new ApiError(404, 'That exam is not here any more.', undefined, 'profile_not_found')
    }
    const attempts = examProfilesRepo.listExamAttempts(opts, profile.id)
    const analysis = buildItemAnalysis(
      attempts.map((attempt) => ({
        id: attempt.id,
        status: attempt.status,
        config: attempt.configSnapshot,
        paper: attempt.paper,
        answers: attempt.answers,
        endsAt: attempt.endsAt,
        diacriticsPolicy: attempt.diacriticsPolicy ?? undefined,
      })),
    )
    return Response.json({
      profile: {
        id: profile.id,
        nameEn: profile.nameEn,
        nameAr: profile.nameAr,
        language: profile.language,
      },
      analysis,
    })
  }

  const exams = profiles.map((profile) => {
    const attempts = examProfilesRepo.listExamAttempts(opts, profile.id)
    const open = attempts.filter((a) => a.status === 'running').length
    const closed = attempts.filter((a) => a.status !== 'running')
    const ungraded = closed.filter((a) => a.gradingState !== 'graded').length
    const scored = closed.filter((a) => a.score !== null)
    const latestClosed =
      closed
        .map((a) => a.submittedAt ?? a.startedAt)
        .sort()
        .at(-1) ?? null
    return {
      profile: {
        id: profile.id,
        nameEn: profile.nameEn,
        nameAr: profile.nameAr,
        language: profile.language,
        archivedAt: profile.archivedAt,
      },
      sittings: {
        total: attempts.length,
        open,
        closed: closed.length,
        /** Closed sittings whose grading is not done: the queue depth (ARE-216 rule 1). */
        ungraded,
      },
      /** Mean stored score fraction, null below the class sample floor (ARE-038 rule 1). */
      meanScore:
        scored.length >= 5
          ? scored.reduce((acc, a) => acc + (a.score?.fraction ?? 0), 0) / scored.length
          : null,
      scoredSittings: scored.length,
      latestClosedAt: latestClosed,
    }
  })
  // Ungraded work first, then by the newest sitting (ARE-216 rule 2).
  exams.sort(
    (a, b) =>
      b.sittings.ungraded - a.sittings.ungraded ||
      (b.latestClosedAt ?? '').localeCompare(a.latestClosedAt ?? '') ||
      a.profile.id - b.profile.id,
  )
  return Response.json({ workspaceId, exams })
})
