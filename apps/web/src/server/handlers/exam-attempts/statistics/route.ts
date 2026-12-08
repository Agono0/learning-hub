/**
 * /api/exam-attempts/statistics - what a learner's own sittings say about them
 * (spec 24/11 ARE-142 to ARE-146).
 *
 * GET ?profileId=N
 *   Per-topic accuracy, the paper's trend across sittings, the questions missed
 *   in more than one sitting, and the topic the weakness radar ranks first.
 *
 * Every figure is read from the sittings this workspace stored: their config
 * snapshot, paper and answers, and the score written when each one closed. No
 * count is kept beside the sittings, so nothing here can drift from them.
 *
 * A running sitting is counted (`runningSittings`) and left out of the numbers:
 * it has no result yet. A profile with no closed sitting answers 200 with
 * `state: 'no_sittings'`, which the screen states rather than showing zeros.
 */
import { z } from 'zod'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { buildExamStatistics } from '@learning-hub/core/exam-profiles'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { examWorkspace } from '../../exam-profiles/_shared'

export const access = { public: false, scope: 'actor', capability: 'exam.read' } as const

const statisticsQuery = z.object({
  /** The exam whose sittings are counted. Statistics are per exam (ARE-142). */
  profileId: z.coerce.number().int().positive(),
})

/** GET /api/exam-attempts/statistics?profileId=N. */
export const GET = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const { profileId } = readQuery(req, statisticsQuery)
  const profile = examProfilesRepo.getExamProfile(profileId, { workspaceId })
  if (!profile) {
    throw new ApiError(404, 'That exam is not here any more.', undefined, 'profile_not_found')
  }
  const attempts = examProfilesRepo.listExamAttempts({ workspaceId }, profileId)
  const statistics = buildExamStatistics(
    attempts.map((attempt) => ({
      id: attempt.id,
      startedAt: attempt.startedAt,
      status: attempt.status,
      endsAt: attempt.endsAt,
      submittedAt: attempt.submittedAt,
      config: attempt.configSnapshot,
      paper: attempt.paper,
      answers: attempt.answers,
      fraction: attempt.score?.fraction ?? null,
      passed: attempt.passed,
      perSection: (attempt.score?.perSection ?? []).map((s) => ({
        id: s.id,
        fraction: s.fraction,
      })),
      diacriticsPolicy: attempt.diacriticsPolicy,
    })),
  )
  return Response.json({
    profile: {
      id: profile.id,
      nameEn: profile.nameEn,
      nameAr: profile.nameAr,
      language: profile.language,
    },
    statistics,
  })
})
