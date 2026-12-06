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
import {
  db,
  cards,
  examDates,
  mastery,
  skills,
  withTransaction,
  applySkillResponse,
} from '@learning-hub/db'
import { buildMockExam, examCountdownPlan, gradeMockAnswer, publicMockExam, type MockCard } from '@learning-hub/core/curriculum/pedagogy'
import { outcomeFrom } from '@learning-hub/core/elo'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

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
  requirePrincipal(req)
  const [exam] = await db.select().from(examDates).orderBy(desc(examDates.date)).limit(1)
  const plan = exam ? await buildPlan(exam) : null
  return Response.json({ exam: exam ?? null, plan })
})

async function buildPlan(exam: { date: string; title: string }) {
  const rows = await db
    .select({
      skillId: skills.id,
      name: skills.name,
      pKnown: mastery.pKnown,
      attempts: mastery.attempts,
    })
    .from(skills)
    .leftJoin(mastery, eq(mastery.skillId, skills.id))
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
  requirePrincipal(req)
  const body = await readJson(req, examPostSchema)
  const action = body.action

  if (action === 'set') {
    if (!body.title?.trim() || !body.date)
      return Response.json({ error: 'title and date required' }, { status: 400 })
    const [exam] = await db
      .insert(examDates)
      .values({ title: body.title.trim(), date: body.date, courseId: body.courseId ?? null })
      .returning()
    return Response.json({ ok: true, exam, plan: await buildPlan(exam) })
  }

  if (action === 'plan') {
    const [exam] = await db.select().from(examDates).orderBy(desc(examDates.date)).limit(1)
    if (!exam)
      return Response.json({ error: 'no exam set — POST action:set first' }, { status: 404 })
    return Response.json({ ok: true, plan: await buildPlan(exam) })
  }

  if (action === 'mock') {
    const cardRows = await db
      .select()
      .from(cards)
      .where(
        and(
          eq(cards.suspended, false),
          lte(cards.due, new Date(Date.now() + 365 * 86_400_000).toISOString()),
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
      const rows = await db.select().from(cards).where(inArray(cards.id, wantedIds))
      for (const card of rows) cardsById.set(card.id, card)
    }
    // A card an author suspended while the learner was sitting the paper is withdrawn: it does not
    // move mastery and it is named in `skipped`, so the page leaves it out of the average (#3420).
    const skipped: { cardId: number; reason: 'suspended' }[] = []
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
        // A submitted answer is scored here, from the stored card: the card is turned into the
        // question the paper would have asked, and the answer is graded against that question's key.
        // Grading the raw card instead would read a key the card does not carry. The client's own
        // `outcome` is not consulted when it sent an answer: the browser does not decide a score.
        let outcome: number
        if (r.answer !== undefined) {
          const question = buildMockExam(
            [
              {
                id: card.id,
                type: card.type,
                content: card.content,
                skillId: card.skillId,
                deckId: card.deckId,
              },
            ],
            { minutes: 600, formatMatch: body.formatMatch ?? true },
          ).questions[0]
          // A card that cannot be an exam question has no key to grade against: it is not scored.
          if (!question) continue
          outcome = gradeMockAnswer(question, r.answer) ? 1 : 0
        } else {
          outcome = r.outcome ?? (r.grade ? outcomeFrom(r.grade, r.confidence ?? 1) : 0)
        }
        const correct = outcome >= 0.5
        if (card.skillId) {
          const applied = applySkillResponse(tx, { skillId: card.skillId, outcome, correct })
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
