/**
 * One sitting: read it, save answers, submit it (spec 24/03 ARE-024 to ARE-026,
 * 24/04 ARE-040 to ARE-043).
 *
 * GET   /api/exam-attempts?id=N - the sitting, its paper without the answer
 *       key, and the score once it is closed.
 * GET   /api/exam-attempts?id=N&review=1 - a closed sitting's review: each
 *       question, the answer given, what the grader accepted (ARE-040). A
 *       running sitting answers 409, so the key never leaves early.
 * GET   /api/exam-attempts?running=1 - sittings left open, with the time each
 *       has left on the server clock (the resume offer, ARE-237).
 * DELETE /api/exam-attempts?id=N - discard a sitting that is still open; a
 *       closed one is history and answers 409 (ARE-237 rule 2).
 * GET   /api/exam-attempts?tzOffset=M[&profileId=P] - history across sittings:
 *       a timeline by month and a year heatmap on the reader's day (ARE-282,
 *       ARE-283).
 * PATCH /api/exam-attempts?id=N - store the answers saved so far.
 * POST  /api/exam-attempts?id=N { answers, diacriticsPolicy?, tzOffset? } - submit:
 *       grade on the server with the profile snapshot the sitting was opened under,
 *       close it, and count the sitting as activity for the streak (ARE-148 rule 1).
 *
 * The review also carries `timeUse` (where the clock went, ARE-145/ARE-407),
 * `changes` (how the changed answers ended, ARE-409), `trend` (this paper's
 * sittings, ARE-146/ARE-408) and `drill` (the pool a one-section drill should
 * draw on, ARE-316).
 *
 * The review of a closed sitting also carries `practice`: the questions the
 * learner missed, resolved against the live cards so a practice link only names
 * cards the review queue will accept. The queue rejects a whole `cardIds`
 * request when any id is unknown, suspended or buried, so one card deleted
 * since the sitting would otherwise turn the learner's practice set into a 400.
 */
import { db } from '@learning-hub/db/client'
import { updateStreakInTx } from '@learning-hub/db/review-service'
import { withTransaction } from '@learning-hub/db/transaction'
import { cards } from '@learning-hub/db/schema/01-content'
import * as examDatesRepo from '@learning-hub/db/repos/exam-dates'
import * as examProfilesRepo from '@learning-hub/db/repos/exam-profiles'
import { inArray } from 'drizzle-orm'
import {
  buildAnswerChangeSummary,
  buildAttemptReview,
  buildAttemptTimeUse,
  buildAttemptTrend,
  buildExamHeatmap,
  buildExamTimeline,
  buildResumeOffers,
  collectMissedPractice,
  gradePaper,
  partitionPracticeCards,
  publicPaper,
  type AttemptReview,
  type ExamHistoryRow,
  type MissedCard,
  type MissedReason,
  type PracticeUnavailableReason,
} from '@learning-hub/core/exam-profiles'
import { readJson, tzOffsetFromQuery, tzOffsetSchema, withRoute } from '@/lib/api'
import { answersSchema } from '../exam-profiles/schema'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { seatActor } from '@/server/seat-scope'
import { examWorkspace } from '../exam-profiles/_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

function attemptId(req: Request): number | null {
  const id = Number(new URL(req.url).searchParams.get('id') ?? '')
  return Number.isInteger(id) && id > 0 ? id : null
}

/** History across sittings, on the reader's day. */
function history(req: Request, workspaceId: string | null): Response {
  const params = new URL(req.url).searchParams
  const offsetMinutes = tzOffsetFromQuery(req)
  const rawProfile = params.get('profileId')
  const profileId = rawProfile === null || rawProfile === '' ? null : Number(rawProfile)
  if (profileId !== null && !(Number.isInteger(profileId) && profileId > 0)) {
    return Response.json({ error: 'Invalid profileId' }, { status: 400 })
  }
  const rows: ExamHistoryRow[] = examProfilesRepo
    .listExamAttempts({ workspaceId }, profileId)
    .map((a) => ({
      id: a.id,
      profileId: a.profileId,
      status: a.status,
      startedAt: a.startedAt,
      submittedAt: a.submittedAt,
      fraction: a.score?.fraction ?? null,
      passed: a.passed,
    }))
  const examDays = examDatesRepo
    .listExamDates({ includeArchived: true, workspaceId })
    .map((d) => d.date)
  return Response.json({
    timeline: buildExamTimeline(rows, { offsetMinutes }),
    heatmap: buildExamHeatmap(rows, { offsetMinutes, nowMs: Date.now(), examDays }),
    count: rows.length,
  })
}

/** What a review hands the practice link: the misses, split by what the queue will take. */
interface ReviewPractice {
  cards: MissedCard[]
  cardIds: number[]
  total: number
  capped: boolean
  counts: Record<MissedReason, number>
  unavailable: Array<{ cardId: number; reason: PracticeUnavailableReason }>
}

/**
 * The missed questions of a closed sitting, split into the cards the review
 * queue can still take and the ones it would refuse, with why. A missing card
 * row is `missing`: the card was deleted after the paper was drawn.
 */
async function practiceFromReview(review: AttemptReview): Promise<ReviewPractice> {
  const missed = collectMissedPractice(review)
  if (missed.cardIds.length === 0) return { ...missed, unavailable: [] }
  const rows = await db
    .select({ id: cards.id, suspended: cards.suspended, buryUntil: cards.buryUntil })
    .from(cards)
    .where(inArray(cards.id, missed.cardIds))
  const resolved = partitionPracticeCards(missed.cardIds, rows, Date.now())
  return { ...missed, cardIds: resolved.cardIds, unavailable: resolved.unavailable }
}

/** GET /api/exam-attempts?id=N, ?id=N&review=1, or no id for history. */
export const GET = withRoute(async (req: Request) => {
  const params = new URL(req.url).searchParams
  // A review shows a closed sitting's questions beside their answers, so a key never sees it: the
  // same rule that put `study.state` in front of an offline pack. Everything else here is sittings
  // and scores, which a workspace key may read.
  const workspaceId =
    params.get('review') === '1'
      ? examWorkspace(requireSessionOnly(req, { capability: 'exam.read' }))
      : examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  if (params.get('running') === '1') {
    const offers = buildResumeOffers(
      examProfilesRepo.listRunningExamAttempts({ workspaceId }),
      Date.now(),
    )
    const names = new Map(
      examProfilesRepo
        .listExamProfiles({ workspaceId, includeArchived: true })
        .map((p) => [p.id, p]),
    )
    return Response.json({
      sittings: offers.map((o) => ({
        ...o,
        profileNameEn: names.get(o.profileId)?.nameEn ?? '',
        profileNameAr: names.get(o.profileId)?.nameAr ?? '',
      })),
    })
  }
  if (!params.has('id')) return history(req, workspaceId)
  const id = attemptId(req)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = examProfilesRepo.getExamAttempt(id, { workspaceId })
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  if (params.get('review') === '1') {
    if (attempt.status === 'running') {
      return Response.json({ error: 'Sitting is still open' }, { status: 409 })
    }
    const endsAtMs = new Date(attempt.endsAt).getTime()
    const review = buildAttemptReview({
      status: attempt.status,
      config: attempt.configSnapshot,
      paper: attempt.paper,
      answers: attempt.answers,
      endsAtMs,
      ...(attempt.diacriticsPolicy ? { deckPolicy: attempt.diacriticsPolicy } : {}),
    })
    // An expired sitting closed at its end instant; a submitted one at the moment
    // it was submitted. Both are server instants, so the elapsed time is the real
    // length of the sitting and not a client's idea of it.
    const closedAtMs =
      attempt.status === 'expired'
        ? endsAtMs
        : new Date(attempt.submittedAt ?? attempt.endsAt).getTime()
    const timeUse = buildAttemptTimeUse({
      review,
      config: attempt.configSnapshot,
      paper: attempt.paper,
      answers: attempt.answers,
      startedAtMs: new Date(attempt.startedAt).getTime(),
      closedAtMs,
    })
    const changes = buildAnswerChangeSummary(attempt.answers, review)
    // The paper's own series, up to and including this sitting. Drills are counted
    // and left out, so a short practice run never shows up as a jump in the paper.
    const trend = buildAttemptTrend(
      examProfilesRepo.listExamAttempts({ workspaceId }, attempt.profileId).map((a) => ({
        id: a.id,
        startedAt: a.startedAt,
        status: a.status,
        config: a.configSnapshot,
        fraction: a.score?.fraction ?? null,
        passed: a.passed,
        perSection: (a.score?.perSection ?? []).map((s) => ({ id: s.id, fraction: s.fraction })),
        answers: a.answers,
      })),
    )
    return Response.json({
      review,
      practice: await practiceFromReview(review),
      timeUse,
      changes,
      trend,
      // The decks this sitting drew on, so a drill of one section uses the same
      // pool without asking. Null on sittings stored before the decks were kept.
      drill: { poolDeckIds: attempt.paper.sourceDeckIds ?? null },
    })
  }
  // The sitting screen labels sections by name and honours `lockOnLeave`, so it
  // needs the profile's section list; the answer key stays behind (publicPaper).
  const profile = examProfilesRepo.getExamProfile(attempt.profileId, { workspaceId })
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
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = attemptId(req)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const body = await readJson(req, answersSchema)
  const saved = examProfilesRepo.saveExamAnswers(id, body.answers, { workspaceId })
  if (!saved) return Response.json({ error: 'Sitting is not open' }, { status: 409 })
  return Response.json({ saved: body.answers.length })
})

/**
 * Submit carries the learner's own offset, the way the focus completion does (#5654): the streak's
 * day boundary is the learner's midnight, not UTC's, so a sitting finished at 01:30 in Cairo lands
 * on that day. A body that omits it takes 0, which is what a client that means UTC is saying.
 */
const submitSchema = answersSchema.extend({ tzOffset: tzOffsetSchema.default(0) })

/** POST /api/exam-attempts?id=N { answers, diacriticsPolicy?, tzOffset? } - submit. */
export const POST = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { capability: 'exam.sit' })
  const workspaceId = examWorkspace(principal)
  const id = attemptId(req)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = examProfilesRepo.getExamAttempt(id, { workspaceId })
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  if (attempt.status !== 'running') {
    return Response.json({ error: 'Sitting is already closed' }, { status: 409 })
  }
  const body = await readJson(req, submitSchema)
  const endsAtMs = new Date(attempt.endsAt).getTime()
  const diacriticsPolicy = body.diacriticsPolicy ?? 'ignore-diacritics'
  const graded = gradePaper(attempt.configSnapshot, attempt.paper, body.answers, {
    endsAtMs,
    deckPolicy: diacriticsPolicy,
  })
  const status = Date.now() > endsAtMs ? 'expired' : 'submitted'
  examProfilesRepo.submitExamAttempt(
    id,
    {
      answers: body.answers,
      score: graded.score,
      status,
      diacriticsPolicy,
    },
    { workspaceId },
  )
  // ARE-148 rule 1: a completed sitting is activity, counted once. The `status !== 'running'` guard
  // above refuses a second submit, so this runs exactly once per sitting, and a sitting that was
  // abandoned never reaches it (rule 2). The day boundary and the "counts once" arithmetic belong to
  // `recordActivity` inside the shared helper - the same one focus, habits and reviews use.
  withTransaction((tx) => {
    // The sitting counts toward the seat that sat it (#8396), taken from the session and never from
    // the body: `tzOffset` is the request's, the seat is the caller's.
    updateStreakInTx(tx, new Date(), body.tzOffset, new Date(), seatActor(principal))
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

/** DELETE /api/exam-attempts?id=N - discard an open sitting. */
export const DELETE = withRoute(async (req: Request) => {
  const workspaceId = examWorkspace(requireSessionOnly(req, { capability: 'exam.sit' }))
  const id = attemptId(req)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (examProfilesRepo.discardRunningExamAttempt(id, { workspaceId }))
    return Response.json({ discarded: id })
  const attempt = examProfilesRepo.getExamAttempt(id, { workspaceId })
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  return Response.json({ error: 'Sitting is already closed' }, { status: 409 })
})
