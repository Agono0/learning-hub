/**
 * POST /api/ai/feynman/grade — grade a teach-back session with FEYNMAN_GRADER,
 * save the score on the chat session, create gap-cards, award teachback XP.
 * Body: { sessionId, deckId? }
 * Provider 'none' → 400 + needsSetup + manualHint: the Feynman page shows the
 * self-assessment rubric (same shape) instead of dead-ending.
 */
import { safeMessage } from '../../../errors'
import { z } from 'zod'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { getChatSession, gradeChatSession } from '@learning-hub/db/repos/canvas'
import { awardXp } from '@learning-hub/db/repos/xp'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { xpEvents } from '@learning-hub/db/schema/06-motivation-events'
import { FEYNMAN_GRADER } from '@learning-hub/core/ai/prompts'
import { feynmanGradeSchema } from '@learning-hub/core/ai/transport'
import { requireAI, AIUnavailableError } from '@/lib/ai'
import { aiErrorResponse, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInCallerScope, sameDeckWorkspace } from '@/server/deck-scope'
import { buildFeynmanTranscript } from './transcript'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['ai:invoke', 'content.edit'],
} as const

const feynmanPostSchema = z.object({
  sessionId: z.number().int().positive('sessionId required'),
  deckId: z.number().int().positive().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  requirePrincipal(req, { capability: 'ai:invoke' })
  const body = await readJson(req, feynmanPostSchema)
  const session = getChatSession(body.sessionId)
  if (!session) return Response.json({ error: 'session not found' }, { status: 404 })

  const transcript = buildFeynmanTranscript(
    (session.messages as { role: string; content: string }[]) ?? [],
  )
  // Nothing was said: do not spend a model call on an empty transcript.
  if (transcript === '') {
    return Response.json({ error: 'session has nothing to grade' }, { status: 400 })
  }

  // A supplied deck must exist AND be the caller's: fail before the paid model call, not at insert
  // time (APT-503 rule 2). Existence alone was not enough (#6433): the id arrives in the body, so
  // `content.edit` says what the caller may do rather than whose deck this is, and the cards went
  // into another workspace's deck labelled with that workspace's id.
  if (body.deckId !== undefined) requireDeckInCallerScope(body.deckId, principal)

  let ai
  try {
    ai = await requireAI()
  } catch (e) {
    if (e instanceof AIUnavailableError) {
      return Response.json(
        {
          ok: false,
          error: safeMessage(e),
          needsSetup: true,
          manualHint:
            'No provider needed: use the self-assessment rubric on the Feynman page (coverage / misconceptions / gaps) and save the gap-cards yourself.',
        },
        { status: 400 },
      )
    }
    return aiErrorResponse(e)
  }

  try {
    const score = await ai.generateJSON({
      schema: feynmanGradeSchema,
      system: FEYNMAN_GRADER,
      prompt: `Concept the learner was teaching: ${session.title ?? session.contextType ?? 'unknown'}\n\nTeach-back transcript:\n${transcript}`,
    })

    gradeChatSession(session.id, score as unknown as Record<string, unknown>)

    // Once per session: a regrade refreshes the saved score but adds no second XP row and no
    // repeat gap-cards (APT-502 rule 2, APT-503 rule 4).
    const [rewarded] = db
      .select({ id: xpEvents.id })
      .from(xpEvents)
      .where(
        and(
          eq(xpEvents.source, 'teachback'),
          sql`json_extract(${xpEvents.meta}, '$.sessionId') = ${session.id}`,
        ),
      )
      .limit(1)
      .all()
    if (rewarded) {
      return Response.json({
        ok: true,
        score,
        createdCards: [],
        deckId: null,
        alreadyRewarded: true,
      })
    }

    // gap-cards from the grader's suggestions
    let deckId = body.deckId ?? null
    if (!deckId) {
      const [deck] = await db
        .select()
        .from(decks)
        .where(and(eq(decks.name, 'Teach-backs'), sameDeckWorkspace(principal.workspaceId)))
        .limit(1)
      if (deck) deckId = deck.id
      else {
        const [created] = await db
          .insert(decks)
          .values({
            workspaceId: principal.workspaceId,
            name: 'Teach-backs',
            description: 'Cards born from Feynman grading',
          })
          .returning()
        deckId = created!.id
      }
    }
    // The card's workspace is its deck's, whichever branch above supplied the deck: the body's id,
    // the deck found by name, or the one just created. Read once, used by every card below.
    const deckWorkspace = db
      .select({ workspaceId: decks.workspaceId })
      .from(decks)
      .where(eq(decks.id, deckId))
      .get()
    // One insert for the whole teach-back set: five separate writes made grading
    // wait on five round trips for cards the person sees appear at once anyway.
    const suggested = score.suggestedCards.slice(0, 5)
    const due = new Date().toISOString()
    const inserted = suggested.length
      ? await db
          .insert(cards)
          .values(
            suggested.map((c) => ({
              deckId,
              workspaceId: deckWorkspace?.workspaceId ?? null,
              type: 'basic' as const,
              content: { basic: { front: c.front, back: c.back } },
              tags: ['teachback', 'gap'],
              source: 'ai',
              due,
            })),
          )
          .returning({ id: cards.id })
      : []
    const createdCards: number[] = inserted.map((c) => c.id)

    // Rule 7: XP via the canonical awardXp path (repos/xp.ts).
    awardXp(db, { source: 'teachback', meta: { sessionId: session.id, coverage: score.coverage } })

    return Response.json({ ok: true, score, createdCards, deckId })
  } catch (e) {
    // provider errors leak base URLs / model ids / upstream statuses — keep them server-side
    return aiErrorResponse(e)
  }
})
