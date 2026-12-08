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
import { inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { reviewEventsForCards } from '@learning-hub/db/repos/cards'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { cards } from '@learning-hub/db/schema/01-content'
import { cardPreviewText } from '@learning-hub/core/cards'
import { buildExamStatistics, examConfusionPairs } from '@learning-hub/core/exam-profiles'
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

  // ARE-144: the pairs this exam's own reviews produced. The pool is the cards the
  // exam has asked, read from the papers it stored, so a mix-up from a deck the
  // exam never drew on is not named on this page.
  const poolCardIds = [
    ...new Set(
      attempts.flatMap((attempt) =>
        attempt.paper.sections.flatMap((section) => section.questions.map((q) => q.cardId)),
      ),
    ),
  ]
  const previews = new Map<number, string>()
  for (let i = 0; i < poolCardIds.length; i += 500) {
    const rows = db
      .select({ id: cards.id, type: cards.type, content: cards.content })
      .from(cards)
      .where(inArray(cards.id, poolCardIds.slice(i, i + 500)))
      .all()
    for (const row of rows) {
      previews.set(row.id, cardPreviewText(row.type, row.content) ?? `Card #${row.id}`)
    }
  }
  const confusion = examConfusionPairs({
    cardIds: poolCardIds,
    events: reviewEventsForCards({ cardIds: poolCardIds }),
    previews,
  })

  return Response.json({
    profile: {
      id: profile.id,
      nameEn: profile.nameEn,
      nameAr: profile.nameAr,
      language: profile.language,
    },
    statistics,
    confusion,
  })
})
