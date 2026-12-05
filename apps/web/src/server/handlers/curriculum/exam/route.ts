/**
 * /api/curriculum/exam — set an exam date, get the countdown plan, build and
 * submit mock exams.
 * POST { action: 'set', title, date, courseId? }
 * POST { action: 'plan' } → countdown plan (weakest-first, cram warning)
 * POST { action: 'mock', minutes?, formatMatch? } → exam paper from cards
 * POST { action: 'submit', answers: [{ cardId, answer }] } → graded HERE against the stored card,
 *   then mastery (BKT) + elo events. The paper from `mock` carries no key; the client never reports
 *   whether it was right.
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
import {
  buildMockExam,
  examCountdownPlan,
  gradeMockAnswer,
  publicMockExam,
  type MockCard,
} from '@learning-hub/core'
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
  answers: z
    .array(z.object({ cardId: z.number().int().positive(), answer: z.string().max(2000) }))
    .max(200)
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
    return Response.json({ ok: true, exam: publicMockExam(exam) })
  }

  if (action === 'submit') {
    const submitted = body.answers ?? []
    if (!submitted.length) return Response.json({ error: 'answers required' }, { status: 400 })
    // Rule 7: mastery/Elo writes go through the ONE canonical path
    // (packages/db/src/mastery-service.ts). Grading happens here, from the stored card: what the
    // learner typed is the only thing taken from the client.
    // Async reads resolve before the (strictly synchronous) transaction.
    // One query for every card on the paper. Asking per answer made a 40-question
    // exam 40 round trips; the ids are already in hand, so they belong in one IN list.
    const wantedIds = [...new Set(submitted.map((r) => r.cardId))]
    const cardsById = new Map<number, typeof cards.$inferSelect>()
    if (wantedIds.length > 0) {
      const rows = await db.select().from(cards).where(inArray(cards.id, wantedIds))
      for (const card of rows) cardsById.set(card.id, card)
    }
    const seen = new Set<number>()
    const results = submitted.flatMap((r) => {
      // One answer per card: a paper is answered once, and repeating a card would repeat its mastery write.
      if (seen.has(r.cardId)) return []
      seen.add(r.cardId)
      const card = cardsById.get(r.cardId)
      if (!card) return []
      const paper = buildMockExam(
        [
          {
            id: card.id,
            type: card.type,
            content: card.content,
            skillId: card.skillId,
            deckId: card.deckId,
          },
        ],
        { minutes: 600, formatMatch: true },
      )
      const question = paper.questions[0]
      // A card that cannot be an exam question has no key to grade against: it is not scored.
      if (!question) return []
      return [{ cardId: card.id, outcome: gradeMockAnswer(question, r.answer) ? 1 : 0 }]
    })
    const graded = withTransaction((tx) => {
      const out: { cardId: number; skillId: number | null; pKnownAfter: number }[] = []
      for (const r of results) {
        const card = cardsById.get(r.cardId)
        if (!card) continue
        const outcome = r.outcome
        const correct = outcome >= 0.5
        if (card.skillId) {
          const applied = applySkillResponse(tx, { skillId: card.skillId, outcome, correct })
          out.push({ cardId: card.id, skillId: card.skillId, pKnownAfter: applied.pKnownAfter })
        } else {
          out.push({ cardId: card.id, skillId: null, pKnownAfter: 0 })
        }
      }
      return out
    })
    return Response.json({
      ok: true,
      graded,
      scored: results.length,
      correct: results.filter((r) => r.outcome >= 0.5).length,
    })
  }

  // unreachable with the zod enum above — kept as a defensive fallback
  return Response.json({ error: 'action must be set|plan|mock|submit' }, { status: 400 })
})
