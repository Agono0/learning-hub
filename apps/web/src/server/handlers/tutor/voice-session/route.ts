/**
 * /api/tutor/voice-session — Conversational Socratic Voice Tutor.
 *
 * Implements oral retrieval practice using the 4-rung Socratic escalation ladder
 * (Nudge -> Hint -> Partial Worked Example -> Full Solution).
 * Works offline/manual (Rule #9) and with configured AI providers.
 *
 * MTC-504: the session is practice, never a review. Each turn is folded into the owner's own
 * `tutor_practice_sessions` row (rung, reveal, attempts, turns), which is what the next review of that card
 * reads; nothing here grades a card, writes a revlog row or moves FSRS state. Both methods call
 * requirePrincipal first, and the owner is the verified session's actor id, never a body or query field.
 */
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards } from '@learning-hub/db/schema/01-content'
import { lessons } from '@learning-hub/db/schema/04-curriculum'
import * as tutorPracticeSessionsRepo from '@learning-hub/db/repos/tutor-practice-sessions'
import { SOCRATIC_SYSTEM } from '@learning-hub/core/ai'
import { evaluateSocraticTurn, type SocraticCardContext } from '@learning-hub/core/socratic-ladder'
import { type TutorSessionTurn } from '@learning-hub/core/tutor-practice/session-record'
import { requireAI } from '@/lib/ai'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCallerWorkspace, requireCardInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['ai:invoke', 'tutor.practice'],
} as const

const voiceTurnSchema = z.object({
  action: z.enum(['start', 'turn']).default('turn'),
  /** The session opened by a previous call. A stale or foreign id starts a new session, never an error. */
  sessionId: z.string().trim().min(1).max(64).optional(),
  topic: z.string().trim().min(1).max(300),
  cardId: z.number().int().positive().optional(),
  lessonId: z.number().int().positive().optional(),
  userTranscript: z.string().trim().max(2000).default(''),
  currentRung: z.number().int().min(1).max(4).default(1),
  attemptCount: z.number().int().min(0).default(0),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(4000),
      }),
    )
    .max(50)
    .default([]),
})

/**
 * Held by the owner's session (`*`); a scoped API key holds it only if its scopes name it. Both methods
 * read or write the owner's practice history, so both ask for it.
 */
const TUTOR_CAPABILITY = 'tutor.practice'

const sessionsQuerySchema = z.object({
  cardId: z.coerce.number().int().positive().optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(tutorPracticeSessionsRepo.TUTOR_PRACTICE_SESSIONS_MAX_LIST)
    .default(20),
})

type PracticeRow = ReturnType<typeof tutorPracticeSessionsRepo.listTutorPracticeSessions>[number]

/** The wire shape. No grade, no FSRS field and no owner: those are not the client's business. */
function sessionView(row: PracticeRow) {
  return {
    id: row.id,
    cardId: row.cardId,
    topic: row.topic,
    finalRung: row.finalRung,
    revealedAnswer: row.revealedAnswer,
    attemptCount: row.attemptCount,
    turnCount: row.turnCount,
    startedAt: row.startedAt,
    lastTurnAt: row.lastTurnAt,
    completedAt: row.completedAt,
  }
}

const HINT_REGEX = /\b(hint|clue|stuck|don'?t know|no idea|just tell|give up|answer|help)\b/i

async function resolveGroundedContext(
  body: z.infer<typeof voiceTurnSchema>,
  workspaceId: string | null,
): Promise<SocraticCardContext> {
  if (body.cardId) {
    // The card's own text grounds the tutor's turn, so it is the caller's card or nothing (#2421).
    requireCardInWorkspace(body.cardId, workspaceId)
    const [card] = await db.select().from(cards).where(eq(cards.id, body.cardId)).limit(1)
    if (card) {
      const cardContent =
        typeof card.content === 'object' && card.content
          ? (card.content as Record<string, unknown>)
          : null
      const rawFront =
        cardContent?.front ??
        (cardContent?.basic as Record<string, unknown> | undefined)?.front ??
        body.topic
      const rawBack =
        cardContent?.back ??
        (cardContent?.basic as Record<string, unknown> | undefined)?.back ??
        (cardContent?.typein as { acceptedAnswers?: string[] } | undefined)?.acceptedAnswers?.[0] ??
        ''
      const front = String(rawFront)
      const back = String(rawBack)
      return {
        topic: body.topic,
        prompt: front,
        targetAnswer: back || body.topic,
        explanation: (cardContent?.explanation as string) || undefined,
      }
    }
  }

  if (body.lessonId) {
    // The lesson's title and objective become the tutor's target answer, so it is the caller's
    // lesson or nothing (#7745) - the same rule the card above follows.
    const [lesson] = await db
      .select()
      .from(lessons)
      .where(
        and(eq(lessons.id, body.lessonId), inCallerWorkspace(lessons.workspaceId, workspaceId)),
      )
      .limit(1)
    if (lesson) {
      return {
        topic: lesson.title,
        prompt: `Key concepts of ${lesson.title}`,
        targetAnswer: lesson.objective || lesson.title,
      }
    }
  }

  return {
    topic: body.topic,
    prompt: `What is the core mechanism of ${body.topic}?`,
    targetAnswer: body.topic,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: TUTOR_CAPABILITY, allowMember: true })
  requirePrincipal(req, { capability: 'ai:invoke', allowMember: true })
  const query = readQuery(req, sessionsQuerySchema)
  // The read the review path makes: one card's practice history, owner-scoped, newest first.
  const sessions = tutorPracticeSessionsRepo.listTutorPracticeSessions(principal.actorId, {
    cardId: query.cardId ?? null,
    limit: query.limit,
  })
  return Response.json({
    ok: true,
    supportedRungs: [
      {
        rung: 1,
        name: 'Nudge',
        description: 'Reorients attention toward definitions or key facts.',
      },
      {
        rung: 2,
        name: 'Hint',
        description: 'Provides conceptual clues without revealing the answer.',
      },
      {
        rung: 3,
        name: 'Partial Worked Example',
        description: 'Works an analogous step, then hands it back.',
      },
      {
        rung: 4,
        name: 'Full Solution',
        description: 'Reveals the answer and asks a re-derivation question.',
      },
    ],
    mode: 'conversational_socratic',
    sessions: sessions.map(sessionView),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: TUTOR_CAPABILITY, allowMember: true })
  requirePrincipal(req, { capability: 'ai:invoke', allowMember: true })
  const body = await readJson(req, voiceTurnSchema)
  const isHintRequest = HINT_REGEX.test(body.userTranscript)
  const context = await resolveGroundedContext(body, principal.workspaceId)

  const offlineTurn = evaluateSocraticTurn({
    context,
    userTranscript: body.action === 'start' ? '' : body.userTranscript,
    currentRung: body.currentRung,
    attemptCount: body.attemptCount,
  })

  let spokenReply = ''
  let usedAI = false
  const nextRung = offlineTurn.nextRung
  const revealedAnswer = offlineTurn.revealedAnswer

  try {
    const client = await requireAI()
    const historyText = body.history
      .slice(-6)
      .map((h) => `${h.role === 'user' ? 'Student' : 'Tutor'}: ${h.text}`)
      .join('\n')

    const prompt =
      body.action === 'start'
        ? `Topic: "${context.topic}". Question/Prompt: "${context.prompt}". Target Answer: "${context.targetAnswer}".
Start the Socratic inquiry. Ask exactly ONE opening question to assess their intuitive understanding. Keep it under 40 words.`
        : `Topic: "${context.topic}". Target Answer: "${context.targetAnswer}".
Previous conversation:
${historyText || '(Beginning of dialogue)'}
Student just said: "${body.userTranscript}".
Current Socratic rung: ${nextRung} of 4 (1=Nudge, 2=Hint, 3=Partial Worked Example, 4=Full Solution).
Reply with the next spoken dialogue turn. Keep it under 50 words, friendly and oral, with exactly ONE question. ${
            nextRung === 4 && body.attemptCount >= 1
              ? 'Reveal the target answer and ask a follow-up re-derivation question.'
              : 'Do NOT reveal the target answer. Encourage active retrieval.'
          }`

    spokenReply = await client.generateText({
      system: `${SOCRATIC_SYSTEM}\nYou are speaking orally via text-to-speech. Keep replies natural, concise, and end with one question.`,
      prompt,
    })
    usedAI = true
  } catch {
    // Offline fallback complying with Rule #9 (manual mode with grounded Socratic ladder)
    spokenReply = offlineTurn.spokenReply
    usedAI = false
  }

  // The practice record (MTC-504): this turn's rung and reveal go into the learner's own session row, so
  // the next review can see that this card was walked to the answer here. Nothing below writes a card, a
  // revlog row or any FSRS field: the ladder is practice, and a reveal is not a grade.
  const turn: TutorSessionTurn = {
    rung: nextRung,
    revealedAnswer,
    attemptCount: body.attemptCount,
    isHintRequest,
  }
  const session =
    (body.action === 'start'
      ? undefined
      : body.sessionId
        ? tutorPracticeSessionsRepo.appendTutorPracticeTurn({
            ownerId: principal.actorId,
            sessionId: body.sessionId,
            turn,
          })
        : undefined) ??
    (() => {
      const created = tutorPracticeSessionsRepo.startTutorPracticeSession({
        ownerId: principal.actorId,
        cardId: body.cardId ?? null,
        topic: context.topic,
      })
      return (
        tutorPracticeSessionsRepo.appendTutorPracticeTurn({
          ownerId: principal.actorId,
          sessionId: created.id,
          turn,
        }) ?? created
      )
    })()

  return Response.json({
    ok: true,
    spokenReply: spokenReply.trim(),
    nextRung,
    revealedAnswer,
    isHintRequest,
    usedAI,
    groundedCardId: body.cardId ?? null,
    sessionId: session.id,
    session: sessionView(session),
  })
})
