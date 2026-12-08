/**
 * The oral answers of one sitting and their rubric marks (spec 24/15 ARE-174,
 * ARE-177, ARE-178, ARE-181).
 *
 * GET  /api/exam-attempts/[id]/oral - the oral sections of this sitting, every
 *      answer it holds, the summary a review reads, and the default rubric.
 * POST /api/exam-attempts/[id]/oral - save an answer, change its retention,
 *      delete its recording, or mark it against a rubric.
 *
 * Three rules the handlers keep rather than trust:
 *
 * - An answer belongs to a question of this paper: the card and its section are
 *   checked against the stored paper, so a row cannot be attached to a question
 *   the sitting never asked.
 * - The recording is a reference and never the audio (ARE-178 rule 3), and
 *   deleting it keeps the answer, the transcript and the grade (rule 4).
 * - A mark stores the rubric it was made against (ARE-177 rule 4). Editing a
 *   rubric afterwards changes nothing that was already marked.
 */
import { and, asc, eq } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { examAttempts } from '@learning-hub/db/schema/51-exam-system-profiles-spec-24-01-are-001'
import { examOralAnswers } from '@learning-hub/db/schema/57-offline-exam-packs-spec-24-07-are-086-to-are'
import { z } from 'zod'
import {
  DEFAULT_ORAL_RUBRIC,
  checkOralRubric,
  isMarkComplete,
  isPracticeConfig,
  markOralRubric,
  normalizeRetention,
  oralAnswer,
  oralSectionIds,
  oralSummary,
  snapshotRubric,
  type OralRubric,
  type OralRubricMark,
} from '@learning-hub/core/exam-profiles'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'
import { examWorkspace, type IdContext } from '../../../exam-profiles/_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

const rubricLevelSchema = z.object({
  id: z.string().min(1).max(64),
  labelEn: z.string().max(200),
  labelAr: z.string().max(200),
  fraction: z.number().min(0).max(1),
})

const rubricCriterionSchema = z.object({
  id: z.string().min(1).max(64),
  labelEn: z.string().max(200),
  labelAr: z.string().max(200),
  weight: z.number().min(0).max(100),
  levels: z.array(rubricLevelSchema).min(1).max(12),
})

const rubricSchema = z.object({
  id: z.string().min(1).max(64),
  titleEn: z.string().max(200),
  titleAr: z.string().max(200),
  criteria: z.array(rubricCriterionSchema).min(1).max(24),
})

const retentionSchema = z.union([
  z.object({ kind: z.literal('keep') }),
  z.object({ kind: z.literal('after_grading') }),
  z.object({ kind: z.literal('days'), days: z.number().int().min(1).max(365) }),
])

const bodySchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('answer'),
    cardId: z.number().int().positive(),
    sectionId: z.string().min(1).max(120),
    kind: z.enum(['recording', 'transcript', 'typed']),
    transcript: z.string().max(8000).optional(),
    mediaRef: z.string().max(400).optional(),
    durationMs: z.number().int().min(0).max(3_600_000).optional(),
    retention: retentionSchema.optional(),
  }),
  z.object({
    action: z.literal('retention'),
    cardId: z.number().int().positive(),
    retention: retentionSchema,
  }),
  z.object({
    action: z.literal('deleteMedia'),
    cardId: z.number().int().positive(),
  }),
  z.object({
    action: z.literal('grade'),
    cardId: z.number().int().positive(),
    rubric: rubricSchema.optional(),
    picks: z
      .array(
        z.object({
          criterionId: z.string().min(1).max(64),
          levelId: z.string().min(1).max(64),
          comment: z.string().max(2000).optional(),
        }),
      )
      .max(48),
    comment: z.string().max(4000).optional(),
  }),
])

async function attemptId(ctx: IdContext): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}

function loadAttempt(id: number, workspaceId: string | null) {
  return db
    .select({
      id: examAttempts.id,
      status: examAttempts.status,
      configSnapshot: examAttempts.configSnapshot,
      paper: examAttempts.paper,
      /** ARE-003 rule 4: the deadline is server-anchored, so the handler has to see it. */
      endsAt: examAttempts.endsAt,
    })
    .from(examAttempts)
    .where(and(eq(examAttempts.id, id), eq(examAttempts.workspaceId, workspaceId)))
    .get()
}

function rowsFor(id: number, workspaceId: string | null) {
  return db
    .select()
    .from(examOralAnswers)
    .where(and(eq(examOralAnswers.attemptId, id), eq(examOralAnswers.workspaceId, workspaceId)))
    .orderBy(asc(examOralAnswers.cardId))
    .all()
}

/** GET /api/exam-attempts/[id]/oral. */
export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  const workspaceId = examWorkspace(requirePrincipal(req, { capability: 'exam.read' }))
  const id = await attemptId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = loadAttempt(id, workspaceId)
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  const rows = rowsFor(id, workspaceId)
  return Response.json({
    /** The sections this profile answers by voice; empty means the sitting is unchanged. */
    oralSectionIds: oralSectionIds(attempt.configSnapshot),
    defaultRubric: DEFAULT_ORAL_RUBRIC,
    answers: rows.map((row) => ({
      cardId: row.cardId,
      sectionId: row.sectionId,
      kind: row.kind,
      transcript: row.transcript,
      mediaRef: row.mediaRef,
      durationMs: row.durationMs,
      retention: row.retention,
      rubric: row.rubric,
      mark: row.mark,
      graderId: row.graderId,
      gradedAt: row.gradedAt,
      comment: row.comment,
      practice: row.practice,
      mediaDeletedAt: row.mediaDeletedAt,
      recordedAt: row.recordedAt,
    })),
    summary: oralSummary(
      rows.map((row) => ({
        cardId: row.cardId,
        kind: row.kind,
        transcript: row.transcript,
        mediaRef: row.mediaRef,
        mark: (row.mark as OralRubricMark | null) ?? null,
        practice: row.practice,
      })),
    ),
  })
})

/** POST /api/exam-attempts/[id]/oral. */
export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requireSessionOnly(req, { capability: 'exam.sit' })
  const workspaceId = examWorkspace(principal)
  const id = await attemptId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const attempt = loadAttempt(id, workspaceId)
  if (!attempt) return Response.json({ error: 'Sitting not found' }, { status: 404 })
  const body = await readJson(req, bodySchema)
  const at = new Date().toISOString()

  if (body.action === 'answer') {
    // Re-read after the body arrived: the copy above was read before `readJson` yielded, so a
    // submit that closed the sitting while the body was in flight would not be seen on it.
    const current = loadAttempt(id, workspaceId) ?? attempt
    if (current.status !== 'running') {
      throw new ApiError(409, 'This sitting is closed.', undefined, 'sitting_closed')
    }
    // Past its deadline a sitting is over, not merely refusing: close it so a retry cannot walk
    // around the refusal, and answer with its own code so a client can tell "you ran out of time"
    // from "this sitting is over". Closing an expired sitting is not a submit and grades nothing:
    // marking a paper on answers the learner never chose to send is a product decision, not this
    // handler's to take, so nothing here submits or grades.
    if (Date.parse(at) > Date.parse(current.endsAt)) {
      db.update(examAttempts)
        .set({ status: 'expired', updatedAt: at })
        .where(
          and(
            eq(examAttempts.id, id),
            eq(examAttempts.workspaceId, workspaceId),
            eq(examAttempts.status, 'running'),
          ),
        )
        .run()
      throw new ApiError(409, 'This sitting has run out of time.', undefined, 'sitting_expired')
    }
    const asked = attempt.paper.sections.some(
      (section) =>
        section.id === body.sectionId && section.questions.some((q) => q.cardId === body.cardId),
    )
    if (!asked) {
      throw new ApiError(
        400,
        'That question is not part of this sitting.',
        undefined,
        'question_not_asked',
      )
    }
    const built = oralAnswer({
      cardId: body.cardId,
      sectionId: body.sectionId,
      kind: body.kind,
      transcript: body.transcript ?? '',
      mediaRef: body.mediaRef ?? null,
      durationMs: body.durationMs ?? null,
      retention: body.retention ?? { kind: 'keep' },
    })
    if (!built.ok) {
      throw new ApiError(400, `That answer cannot be saved: ${built.code}`, undefined, built.code)
    }
    db.insert(examOralAnswers)
      .values({
        attemptId: id,
        workspaceId,
        cardId: built.answer.cardId,
        sectionId: built.answer.sectionId,
        kind: built.answer.kind,
        transcript: built.answer.transcript,
        mediaRef: built.answer.mediaRef,
        durationMs: built.answer.durationMs,
        retention: built.answer.retention,
        recordedAt: at,
        // A drill is practice, and practice stays out of a teacher's numbers.
        practice: isPracticeConfig(attempt.configSnapshot),
      })
      .onConflictDoUpdate({
        target: [examOralAnswers.attemptId, examOralAnswers.cardId],
        set: {
          kind: built.answer.kind,
          transcript: built.answer.transcript,
          mediaRef: built.answer.mediaRef,
          durationMs: built.answer.durationMs,
          retention: built.answer.retention,
          recordedAt: at,
          mediaDeletedAt: null,
        },
      })
      .run()
    return Response.json({
      saved: { cardId: built.answer.cardId },
      summary: summaryOf(id, workspaceId),
    })
  }

  const row = rowsFor(id, workspaceId).find((entry) => entry.cardId === body.cardId)
  if (!row) throw new ApiError(404, 'That answer is not here.', undefined, 'answer_not_found')

  if (body.action === 'retention') {
    db.update(examOralAnswers)
      .set({ retention: normalizeRetention(body.retention) })
      .where(and(eq(examOralAnswers.attemptId, id), eq(examOralAnswers.cardId, body.cardId)))
      .run()
    return Response.json({ saved: { cardId: body.cardId }, summary: summaryOf(id, workspaceId) })
  }

  if (body.action === 'deleteMedia') {
    // The recording goes and nothing else does: the transcript, the mark and the
    // row stay (ARE-178 rule 4).
    db.update(examOralAnswers)
      .set({ mediaRef: null, mediaDeletedAt: at })
      .where(and(eq(examOralAnswers.attemptId, id), eq(examOralAnswers.cardId, body.cardId)))
      .run()
    return Response.json({
      deleted: { cardId: body.cardId, mediaDeletedAt: at },
      summary: summaryOf(id, workspaceId),
    })
  }

  // grade
  const rubric: OralRubric = body.rubric ?? DEFAULT_ORAL_RUBRIC
  const check = checkOralRubric(rubric)
  if (!check.ok) {
    throw new ApiError(400, `That rubric cannot be used: ${check.code}`, undefined, check.code)
  }
  const marked = markOralRubric(rubric, body.picks)
  if (!marked.ok) {
    throw new ApiError(400, `That mark cannot be recorded: ${marked.code}`, undefined, marked.code)
  }
  db.update(examOralAnswers)
    .set({
      rubric: snapshotRubric(rubric),
      mark: marked.mark,
      graderId: principal.actorId,
      gradedAt: at,
      comment: (body.comment ?? '').trim(),
    })
    .where(and(eq(examOralAnswers.attemptId, id), eq(examOralAnswers.cardId, body.cardId)))
    .run()
  return Response.json({
    mark: marked.mark,
    complete: isMarkComplete(marked.mark),
    summary: summaryOf(id, workspaceId),
  })
})

/** The summary the screen re-reads after every write, so counts are never guessed. */
function summaryOf(id: number, workspaceId: string | null) {
  return oralSummary(
    rowsFor(id, workspaceId).map((row) => ({
      cardId: row.cardId,
      kind: row.kind,
      transcript: row.transcript,
      mediaRef: row.mediaRef,
      mark: (row.mark as OralRubricMark | null) ?? null,
      practice: row.practice,
    })),
  )
}
