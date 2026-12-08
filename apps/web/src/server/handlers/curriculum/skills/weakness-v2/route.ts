/**
 * /api/curriculum/skills/weakness-v2 — Weakness Radar v2:
 * 1. Semantic interference / confusion pair correlation (Underwood 1957).
 * 2. Forward topic retrievability decay forecasting (FSRS power model).
 * 3. 1-click leech atomic decomposition (Wozniak Rule 1).
 */
import { and, desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards, decks, revlog } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { LEECH_LAPSE_THRESHOLD } from '@learning-hub/core/doctor'
import {
  candidateKeys,
  calculateTopicRetentionForecast,
  decomposeLeechCard,
  detectConfusionPairs,
  partitionDuplicateCandidates,
  type DecompositionCandidate,
  type LeechDecomposition,
} from '@learning-hub/core/weakness'
import { cardPreviewText } from '@learning-hub/core/cards'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCallerWorkspace, requireDeckInCallerScope, sameDeckWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'study.state'],
} as const

function extractCardQandA(c: { id: number; type: string; content: unknown }): {
  front: string
  back: string
} {
  const content = (c.content ?? {}) as Record<string, unknown>
  const preview = cardPreviewText(c.type, c.content) ?? `Card #${c.id}`
  const unwrapped = (content[c.type] ?? content) as Record<string, unknown>

  if (c.type === 'basic') {
    const front = (unwrapped.front as string) || (content.front as string) || preview
    const back = (unwrapped.back as string) || (content.back as string) || ''
    return { front, back }
  }
  if (c.type === 'cloze') {
    const text = (unwrapped.text as string) || (content.text as string) || preview
    const answers = (unwrapped.answers as string[]) || (content.answers as string[]) || []
    return { front: text, back: answers.join(', ') }
  }
  if (c.type === 'mcq') {
    const question = (unwrapped.question as string) || (content.question as string) || preview
    const options = (unwrapped.options as string[]) || (content.options as string[]) || []
    const correctIndex = (unwrapped.correctIndex as number) ?? (content.correctIndex as number)
    const correctAns = options[correctIndex] ?? (unwrapped.answer as string) ?? ''
    return { front: question, back: String(correctAns) }
  }
  if (c.type === 'typein') {
    const question = (unwrapped.question as string) || (content.question as string) || preview
    const accepted =
      (unwrapped.acceptedAnswers as string[]) || (content.acceptedAnswers as string[]) || []
    const answer = accepted[0] ?? (unwrapped.answer as string) ?? ''
    return { front: question, back: String(answer) }
  }
  if (c.type === 'exercise') {
    const prompt = (unwrapped.prompt as string) || preview
    return { front: prompt, back: preview }
  }

  return { front: preview, back: '' }
}

export const GET = withRoute(async (req: Request) => {
  // The door is deliberately shut here: `allowMember` is absent, so a member session is still refused
  // as an owner-only route. What changes is the scope - every row below is somebody's content, and
  // without a workspace predicate the radar blends every workspace's decks, cards and reviews into one
  // answer. A key keeps its bound: the capability asked for is unchanged.
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const deckRows = await db
    .select({ id: decks.id, name: decks.name })
    .from(decks)
    .where(sameDeckWorkspace(principal.workspaceId))
  const cardRows = await db
    .select({
      id: cards.id,
      deckId: cards.deckId,
      stability: cards.stability,
      due: cards.due,
      lapses: cards.lapses,
      type: cards.type,
      content: cards.content,
      lastReview: cards.lastReview,
    })
    .from(cards)
    .where(
      and(eq(cards.suspended, false), inCallerWorkspace(cards.workspaceId, principal.workspaceId)),
    )

  const revlogRows = await db
    .select({
      cardId: revlog.cardId,
      grade: revlog.rating,
      createdAt: revlog.reviewedAt,
    })
    .from(revlog)
    .where(inCallerWorkspace(revlog.workspaceId, principal.workspaceId))
    .orderBy(desc(revlog.id))
    .limit(1500)

  // Map card previews
  const previews = new Map<number, string>()
  for (const c of cardRows) {
    const p = cardPreviewText(c.type, c.content) ?? `Card #${c.id}`
    previews.set(c.id, p)
  }

  // 1. Confusion pairs (temporal proximity failure correlation)
  const confusionPairs = detectConfusionPairs(revlogRows, previews, 2, 5 * 60 * 1000)

  // 2. Topic retention forecasts
  const topicForecasts = calculateTopicRetentionForecast(
    deckRows,
    cardRows.map((c) => ({
      deckId: c.deckId,
      stability: c.stability,
      due: c.due,
      lastReview: c.lastReview,
    })),
  )

  // 3. Leech atomic decompositions (lapses >= the shared leech threshold, spec 46.06 MTC-605)
  const leechCandidates = cardRows
    .filter((c) => c.lapses >= LEECH_LAPSE_THRESHOLD)
    .sort((a, b) => b.lapses - a.lapses)
    .slice(0, 10)

  const leechDecompositions: LeechDecomposition[] = leechCandidates.map((c) => {
    const { front, back } = extractCardQandA(c)
    return decomposeLeechCard({
      id: c.id,
      lapses: c.lapses,
      front,
      back,
    })
  })

  return Response.json({
    ok: true,
    confusionPairs,
    topicForecasts,
    leechDecompositions,
    totalCards: cardRows.length,
    leechCount: cardRows.filter((c) => c.lapses >= LEECH_LAPSE_THRESHOLD).length,
  })
})

const postSchema = z.object({
  action: z.literal('apply_decomposition'),
  deckId: z.number().int().positive().optional(),
  originalCardId: z.number().int().positive().optional(),
  candidates: z
    .array(
      z.object({
        front: z.string().min(1),
        back: z.string().min(1),
        format: z.enum(['basic', 'cloze']).default('basic'),
      }),
    )
    .min(1),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const body = await readJson(req, postSchema)
  let targetDeckId = body.deckId
  // A deck named by the body is the caller's to write into, or it is refused (#2421).
  if (targetDeckId) requireDeckInCallerScope(targetDeckId, principal)

  // If targetDeckId is not explicitly provided, look up the original card's deck
  if (!targetDeckId && body.originalCardId) {
    const orig = await db
      .select({ deckId: cards.deckId })
      .from(cards)
      .where(
        and(
          eq(cards.id, body.originalCardId),
          inCallerWorkspace(cards.workspaceId, principal.workspaceId),
        ),
      )
      .limit(1)
    if (orig.length > 0 && orig[0].deckId) {
      // The original card's deck is checked the same way: its id came from the body too.
      requireDeckInCallerScope(orig[0].deckId, principal)
      targetDeckId = orig[0].deckId
    }
  }

  if (!targetDeckId) {
    const [firstDeck] = await db
      .select({ id: decks.id })
      .from(decks)
      .where(sameDeckWorkspace(principal.workspaceId))
      .limit(1)
    if (!firstDeck) {
      const [newDeck] = await db
        .insert(decks)
        .values({ workspaceId: principal.workspaceId, name: 'Decomposed Cards' })
        .returning({ id: decks.id })
      targetDeckId = newDeck.id
    } else {
      targetDeckId = firstDeck.id
    }
  }

  const now = new Date().toISOString()

  // What the target deck already holds, compared on what the learner would see: type, front and
  // back. Applying the same candidates twice must not create a second copy of any card
  // (spec 46.06 MTC-605, third acceptance).
  const existingRows = await db
    .select({ id: cards.id, type: cards.type, content: cards.content })
    .from(cards)
    .where(eq(cards.deckId, targetDeckId))

  const existingKeys = candidateKeys(
    existingRows.map((row) => {
      const { front, back } = extractCardQandA(row)
      return {
        front,
        back,
        format: (row.type === 'cloze' ? 'cloze' : 'basic') as DecompositionCandidate['format'],
      }
    }),
  )

  const { fresh, duplicates } = partitionDuplicateCandidates(
    existingKeys,
    body.candidates.map((cand) => ({
      front: cand.front,
      back: cand.back,
      format: cand.format,
    })),
  )

  // Multi-row transactional write complying with Rule #6
  let originalSuspended = false
  withTransaction((tx) => {
    // The card's workspace is its deck's, read in the same transaction as the write (#2421).
    const deck = tx
      .select({ workspaceId: decks.workspaceId })
      .from(decks)
      .where(eq(decks.id, targetDeckId!))
      .get()
    for (const cand of fresh) {
      if (cand.format === 'cloze') {
        tx.insert(cards)
          .values({
            deckId: targetDeckId!,
            workspaceId: deck?.workspaceId ?? null,
            type: 'cloze',
            content: { cloze: { text: cand.front, answers: [cand.back], mode: 'basic' } },
            due: now,
          })
          .run()
      } else {
        tx.insert(cards)
          .values({
            deckId: targetDeckId!,
            workspaceId: deck?.workspaceId ?? null,
            type: 'basic',
            content: { basic: { front: cand.front, back: cand.back } },
            due: now,
          })
          .run()
      }
    }

    // Suspend the original leech card so it stops accumulating lapses and drops off the radar.
    // Only when the split actually replaced it: every candidate can be a duplicate, and
    // suspending on an empty `fresh` removes the card and puts nothing in its place.
    if (body.originalCardId && fresh.length > 0) {
      // The suspend carries the caller's workspace too. A deck id in the body skips the deck check
      // above, so the card itself is the only thing that says whose row this is (#2421).
      const suspended = tx
        .update(cards)
        .set({ suspended: true })
        .where(
          and(
            eq(cards.id, body.originalCardId),
            inCallerWorkspace(cards.workspaceId, principal.workspaceId),
          ),
        )
        .run()
      originalSuspended = (suspended?.changes ?? 0) > 0
    }
  })

  return Response.json({
    ok: true,
    createdCount: fresh.length,
    // Named back to the caller so a second apply is visible, not silent.
    skippedDuplicateCount: duplicates.length,
    // What happened, not what was asked: the original is only suspended when something fresh was
    // inserted in its place, and the update only touches a card in the caller's workspace.
    originalSuspended,
  })
})
