/**
 * One sitting: read it, save answers, submit it (spec 24/03 ARE-024 to ARE-026,
 * 24/04 ARE-040 to ARE-043).
 *
 * GET   /api/exam-attempts?id=N - the sitting, its paper without the answer
 *       key, and the score once it is closed.
 * PATCH /api/exam-attempts?id=N - store the answers saved so far.
 * POST  /api/exam-attempts?id=N - submit: grade on the server with the profile
 *       snapshot the sitting was opened under, then close it.
 */
import { examProfilesRepo } from '@learning-hub/db'
import { gradePaper, publicPaper } from '@learning-hub/core/exam-profiles'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { answersSchema } from '../exam-profiles/schema'

function attemptId(req: Request): number | null {
  const id = Number(new URL(req.url).searchParams.get('id') ?? '')
  return Number.isInteger(id) && id > 0 ? id : null
}

/** GET /api/exam-attempts?id=N. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const id = attemptId(req)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = examProfilesRepo.getExamAttempt(id)
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  // The sitting screen labels sections by name and honours `lockOnLeave`, so it
  // needs the profile's section list; the answer key stays behind (publicPaper).
  const profile = examProfilesRepo.getExamProfile(attempt.profileId)
  return Response.json({
    attempt: {
      id: attempt.id,
      profileId: attempt.profileId,
      profileVersion: attempt.profileVersion,
      status: attempt.status,
      startedAt: attempt.startedAt,
      endsAt: attempt.endsAt,
      submittedAt: attempt.submittedAt,
      score: attempt.score,
      passed: attempt.passed,
      bandNameEn: attempt.bandNameEn,
      bandNameAr: attempt.bandNameAr,
      answers: attempt.answers,
    },
    profile: profile
      ? { nameEn: profile.nameEn, nameAr: profile.nameAr, language: profile.language }
      : null,
    sections: attempt.configSnapshot.sections.map((s) => ({
      id: s.id,
      nameEn: s.nameEn,
      nameAr: s.nameAr,
      lockOnLeave: s.lockOnLeave,
    })),
    paper: publicPaper(attempt.paper),
  })
})

/** PATCH /api/exam-attempts?id=N { answers }. */
export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const id = attemptId(req)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const body = await readJson(req, answersSchema)
  const saved = examProfilesRepo.saveExamAnswers(id, body.answers)
  if (!saved) return Response.json({ error: 'Sitting is not open' }, { status: 409 })
  return Response.json({ saved: body.answers.length })
})

/** POST /api/exam-attempts?id=N { answers, diacriticsPolicy? } - submit. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const id = attemptId(req)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = examProfilesRepo.getExamAttempt(id)
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  if (attempt.status !== 'running') {
    return Response.json({ error: 'Sitting is already closed' }, { status: 409 })
  }
  const body = await readJson(req, answersSchema)
  const endsAtMs = new Date(attempt.endsAt).getTime()
  const graded = gradePaper(attempt.configSnapshot, attempt.paper, body.answers, {
    endsAtMs,
    deckPolicy: body.diacriticsPolicy ?? 'ignore-diacritics',
  })
  const status = Date.now() > endsAtMs ? 'expired' : 'submitted'
  examProfilesRepo.submitExamAttempt(id, {
    answers: body.answers,
    score: graded.score,
    status,
  })
  return Response.json({
    attempt: {
      id,
      status,
      score: graded.score,
      passed: graded.score.passed,
      bandNameEn: graded.score.band?.nameEn ?? null,
      bandNameAr: graded.score.band?.nameAr ?? null,
    },
    lines: graded.lines,
    excludedCardIds: graded.excludedCardIds,
    // A question with no key is refused, not scored: the result names it so the
    // learner and the editor both see which question could not be graded.
    refused: graded.refused,
  })
})
