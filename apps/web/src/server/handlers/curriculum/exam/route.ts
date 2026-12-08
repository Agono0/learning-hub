/**
 * /api/curriculum/exam — set an exam date, get the countdown plan, build and
 * submit mock exams.
 * POST { action: 'set', title, date, courseId? }
 * POST { action: 'plan' } → countdown plan (weakest-first, cram warning)
 * POST { action: 'mock', minutes?, formatMatch? } → exam paper from cards
 * POST { action: 'submit', results: [{ cardId, outcome }] } → mastery (BKT) + elo events
 */
import { and, desc, eq, inArray, lte } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { applySkillResponse } from '@learning-hub/db/mastery-service'
import { cards } from '@learning-hub/db/schema/01-content'
import { examDates, mastery, skills } from '@learning-hub/db/schema/04-curriculum'
import { withTransaction } from '@learning-hub/db/transaction'
import {
  buildMockExam,
  examCountdownPlan,
  gradeMockAnswer,
  publicMockExam,
  type MockCard,
} from '@learning-hub/core/curriculum/pedagogy'
import { outcomeFrom } from '@learning-hub/core/elo'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { inCallerWorkspace } from '@/server/deck-scope'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'

/**
 * The workspace these exam reads belong to: the caller's own, resolved the way a write resolves it.
 * The newest exam date is not an install-wide fact, so a read without this returned another
 * workspace's exam.
 */
function examScope(req: Request): string | null {
  return writeScope(requirePrincipal(req)).workspaceId
}

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['exam.read', 'exam.sit'],
} as const

const examPostSchema = z.object({
  action: z.enum(['set', 'plan', 'mock', 'submit'], {
    message: 'action must be set|plan|mock|submit',
  }),
  title: z.string().optional(),
  date: z.string().optional(),
  courseId: z.number().int().positive().optional(),
  minutes: z.number().int().positive().max(600).optional(),
  formatMatch: z.boolean().optional(),
  results: z
    .array(
      z.object({
        cardId: z.number().int().positive(),
        /** The answer the taker gave. When present the server scores it and ignores `outcome`. */
        answer: z.string().max(2000).optional(),
        outcome: z.number().min(0).max(1).optional(),
        grade: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
        confidence: z.union([z.literal(0), z.literal(1)]).optional(),
      }),
    )
    .optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'exam.read' })
  const [exam] = await db
    .select()
    .from(examDates)
    .where(inCurriculumWorkspace(examDates.workspaceId, examScope(req)))
    .orderBy(desc(examDates.date))
    .limit(1)
  const plan = exam ? await buildPlan(exam, examScope(req)) : null
  return Response.json({ exam: exam ?? null, plan })
})

async function buildPlan(exam: { date: string; title: string }, workspaceId: string | null) {
  const rows = await db
    .select({
      skillId: skills.id,
      name: skills.name,
      pKnown: mastery.pKnown,
      attempts: mastery.attempts,
    })
    .from(skills)
    .leftJoin(mastery, eq(mastery.skillId, skills.id))
    .where(inCurriculumWorkspace(skills.workspaceId, workspaceId))
  return {
    examTitle: exam.title,
    ...examCountdownPlan(
      exam.date,
      rows.map((r) => ({
        skillId: r.skillId,
        name: r.name,
        pKnown: r.pKnown ?? 0.1,
        attempts: r.attempts ?? 0,
      })),
    ),
  }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'exam.sit' })
  const body = await readJson(req, examPostSchema)
  const action = body.action

  if (action === 'set') {
    if (!body.title?.trim() || !body.date)
      return Response.json({ error: 'title and date required' }, { status: 400 })
    // The date belongs to the workspace that set it (#8290): every read in this route filters
    // `inCurriculumWorkspace(examDates.workspaceId, examScope(req))`, and a row written with no
    // workspace matches none of them - `set` answered with a plan that the next `plan` call then
    // denied as unset. The write takes the same scope its reads do.
    const [exam] = await db
      .insert(examDates)
      .values({
        title: body.title.trim(),
        date: body.date,
        courseId: body.courseId ?? null,
        workspaceId: examScope(req),
      })
      .returning()
    return Response.json({ ok: true, exam, plan: await buildPlan(exam, examScope(req)) })
  }

  if (action === 'plan') {
    const [exam] = await db
      .select()
      .from(examDates)
      .where(inCurriculumWorkspace(examDates.workspaceId, examScope(req)))
      .orderBy(desc(examDates.date))
      .limit(1)
    if (!exam)
      return Response.json({ error: 'no exam set — POST action:set first' }, { status: 404 })
    return Response.json({ ok: true, plan: await buildPlan(exam, examScope(req)) })
  }

  if (action === 'mock') {
    // The paper is built from the caller's own pool (#8290, the read #8225 fixed in the simulator):
    // `exam.sit` says the caller may sit an exam somewhere, never on whose cards, so the unfiltered
    // read put another workspace's prompts in the paper. The predicate is the deck family's - a
    // card's workspace is its deck's, and a null one is the install's own content, which only an
    // unpinned owner reaches.
    const cardRows = await db
      .select()
      .from(cards)
      .where(
        and(
          eq(cards.suspended, false),
          lte(cards.due, new Date(Date.now() + 365 * 86_400_000).toISOString()),
          inCallerWorkspace(cards.workspaceId, principal.workspaceId),
        ),
      )
      .limit(120)
    const mockCards: MockCard[] = cardRows.map((c) => ({
      id: c.id,
      type: c.type,
      content: c.content,
      skillId: c.skillId,
      deckId: c.deckId,
    }))
    const exam = buildMockExam(mockCards, {
      minutes: body.minutes ?? 30,
      formatMatch: body.formatMatch ?? true,
    })
    // The paper leaves without its grading keys: the page sends the answers back and the submit
    // path below scores them from the stored cards.
    return Response.json({ ok: true, exam: publicMockExam(exam) })
  }

  if (action === 'submit') {
    const results = body.results ?? []
    if (!results.length) return Response.json({ error: 'results required' }, { status: 400 })
    // Rule 7: mastery/Elo writes go through the ONE canonical path
    // (packages/db/src/mastery-service.ts) — the handler owns no grading math.
    // Async reads resolve before the (strictly synchronous) transaction.
    // One query for every card on the paper. Asking per result made a 40-question
    // exam 40 round trips; the ids are already in hand, so they belong in one IN list.
    const wantedIds = [...new Set(results.map((r) => r.cardId))]
    const cardsById = new Map<number, typeof cards.$inferSelect>()
    if (wantedIds.length > 0) {
      // The paper's cards are the caller's too: a card id from another workspace is treated as one
      // that does not exist, which the loop below already skips (#8290).
      const rows = await db
        .select()
        .from(cards)
        .where(
          and(
            inArray(cards.id, wantedIds),
            inCallerWorkspace(cards.workspaceId, principal.workspaceId),
          ),
        )
      for (const card of rows) cardsById.set(card.id, card)
    }
    // A card an author suspended while the learner was sitting the paper is withdrawn: it does not
    // move mastery and it is named in `skipped`, so the page leaves it out of the average (#3420).
    const skipped: { cardId: number; reason: 'suspended' }[] = []
    // The mastery rows this paper grades belong to the workspace the paper was sat in (#7072): a row
    // written with no workspace is invisible to every scoped read of the same table, the quest count
    // included.
    const examWorkspaceId = examScope(req)
    const graded = withTransaction((tx) => {
      const out: {
        cardId: number
        skillId: number | null
        pKnownAfter: number
        correct: boolean
      }[] = []
      for (const r of results) {
        const card = cardsById.get(r.cardId)
        if (!card) continue
        if (card.suspended) {
          if (!skipped.some((x) => x.cardId === card.id)) {
            skipped.push({ cardId: card.id, reason: 'suspended' })
          }
          continue
        }
        // A submitted answer is scored here, from the stored card. The client's own `outcome` is
        // not consulted when it sent an answer: the browser does not decide a score.
        const outcome =
          r.answer !== undefined
            ? gradeMockAnswer(card as unknown as MockCard, r.answer, body.formatMatch ?? true)
              ? 1
              : 0
            : (r.outcome ?? (r.grade ? outcomeFrom(r.grade, r.confidence ?? 1) : 0))
        const correct = outcome >= 0.5
        if (card.skillId) {
          const applied = applySkillResponse(tx, {
            skillId: card.skillId,
            outcome,
            correct,
            workspaceId: examWorkspaceId,
            // The learner is the caller (#7072). Without this the row written is the blended one that
            // belongs to nobody, and every per-learner read of the same skill finds nothing.
            learnerId: principal.actorId,
          })
          out.push({
            cardId: card.id,
            skillId: card.skillId,
            pKnownAfter: applied.pKnownAfter,
            correct,
          })
        } else {
          out.push({ cardId: card.id, skillId: null, pKnownAfter: 0, correct })
        }
      }
      return out
    })
    // Totals come from the rows the server graded, so the result screen never counts the client's
    // own claims: `scored` is how many were graded, `correct` how many of those were right.
    return Response.json({
      ok: true,
      graded,
      skipped,
      scored: graded.length,
      correct: graded.filter((g) => g.correct).length,
    })
  }

  // unreachable with the zod enum above — kept as a defensive fallback
  return Response.json({ error: 'action must be set|plan|mock|submit' }, { status: 400 })
})
