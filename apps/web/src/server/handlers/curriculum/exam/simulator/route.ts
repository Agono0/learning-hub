/**
 * /api/curriculum/exam/simulator — Timed Mock Exam Simulator.
 *
 * Implements delayed-feedback testing (Butler & Roediger 2008),
 * Bloom taxonomy breakdown, and post-exam card generation from missed questions.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'
import { cardPreviewText, parseCloze } from '@learning-hub/core/cards'
import { matchTypedAnswer } from '@learning-hub/core/exam-sim/answer-policy'
import { capPracticeCards, partitionPracticeCards } from '@learning-hub/core/exam-profiles'
import { matchText } from '@learning-hub/core/practice'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { inCallerWorkspace, requireDeckInCallerScope } from '@/server/deck-scope'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['exam.read', 'exam.sit'],
} as const

const examSimQuerySchema = z.object({
  deckId: z.coerce.number().int().positive().optional(),
  count: z.coerce.number().int().min(1).max(50).default(10),
  durationMinutes: z.coerce.number().int().min(1).max(180).default(15),
})

function inferBloomLevel(type: string, prompt: string): 'remember' | 'understand' | 'apply' {
  const lower = prompt.toLowerCase()
  if (/\b(apply|calculate|derive|compute|solve|implement|design)\b/.test(lower)) return 'apply'
  if (/\b(explain|why|how|distinguish|compare|interpret)\b/.test(lower)) return 'understand'
  if (type === 'exercise') return 'apply'
  if (type === 'mcq') return 'understand'
  return 'remember'
}

function extractPublicQuestion(c: { id: number; type: string; content: unknown }) {
  const content = (c.content ?? {}) as Record<string, unknown>
  const preview = cardPreviewText(c.type, c.content) ?? `Card #${c.id}`
  const unwrapped = (content[c.type] ?? content) as Record<string, unknown>
  let prompt = preview
  let options: string[] | undefined

  if (c.type === 'basic') {
    const front = (unwrapped.front as string) || (content.front as string)
    if (front) prompt = front
  } else if (c.type === 'cloze') {
    const text = (unwrapped.text as string) || (content.text as string)
    if (text) {
      // Mask cloze for mock exam: replace {{c1::word}} with [_____]
      prompt = text.replace(/\{\{c\d+::(.*?)\}\}/g, ' [_____] ')
    }
  } else if (c.type === 'mcq') {
    const q = (unwrapped.question as string) || (content.question as string)
    const opts = (unwrapped.options as string[]) || (content.options as string[])
    if (q) prompt = q
    if (opts) options = opts
  } else if (c.type === 'typein') {
    const q = (unwrapped.question as string) || (content.question as string)
    if (q) prompt = q
  } else if (c.type === 'exercise') {
    const p = (unwrapped.prompt as string) || (content.prompt as string)
    if (p) prompt = p
  }

  const bloomLevel = inferBloomLevel(c.type, prompt)

  return {
    cardId: c.id,
    type: c.type,
    prompt,
    options,
    bloomLevel,
  }
}

function extractAnswerDetails(c: { id: number; type: string; content: unknown }): {
  displayAnswer: string
  accepted: string[]
} {
  const content = (c.content ?? {}) as Record<string, unknown>
  const unwrapped = (content[c.type] ?? content) as Record<string, unknown>

  if (c.type === 'basic') {
    const back = (unwrapped.back as string) || (content.back as string) || ''
    return { displayAnswer: back, accepted: back ? [back] : [] }
  }
  if (c.type === 'cloze') {
    const text = (unwrapped.text as string) || (content.text as string) || ''
    let answers = (unwrapped.answers as string[]) || (content.answers as string[]) || []
    if (answers.length === 0 && text) {
      const parsed = parseCloze(text)
      answers = parsed.answers
    }
    const displayAnswer = answers.join(', ')
    return { displayAnswer, accepted: answers.length > 0 ? answers : [displayAnswer] }
  }
  if (c.type === 'mcq') {
    const opts = (unwrapped.options as string[]) || (content.options as string[]) || []
    const idx = (unwrapped.correctIndex as number) ?? (content.correctIndex as number)
    const correctOpt = opts[idx] ?? (unwrapped.answer as string) ?? ''
    const displayAnswer = String(correctOpt)
    return { displayAnswer, accepted: displayAnswer ? [displayAnswer] : [] }
  }
  if (c.type === 'typein') {
    const accepted =
      (unwrapped.acceptedAnswers as string[]) || (content.acceptedAnswers as string[]) || []
    const singleAns = (unwrapped.answer as string) || (content.answer as string) || ''
    const allAccepted = accepted.length > 0 ? accepted : singleAns ? [singleAns] : []
    return { displayAnswer: allAccepted[0] ?? '', accepted: allAccepted }
  }
  if (c.type === 'exercise') {
    const sol = (unwrapped.solution as string) || (content.solution as string) || ''
    return { displayAnswer: sol, accepted: sol ? [sol] : [] }
  }

  const preview = cardPreviewText(c.type, c.content) ?? ''
  return { displayAnswer: preview, accepted: preview ? [preview] : [] }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'exam.read' })
  // A mock exam is built from the caller's own pool. `exam.read` says the caller may sit an exam
  // somewhere, never on whose cards, so the pool and the deck list are the caller's: both reads
  // below were the whole install's, and a `?deckId=` named another workspace's deck directly (#8225).
  // The predicate is the deck family's, not `sourcesWorkspace`'s: a card's workspace is its deck's
  // and a null one is the install's own content, which only an unpinned owner may reach.
  const workspaceId = principal.workspaceId
  const query = readQuery(req, examSimQuerySchema)

  const deckRows = await db
    .select({ id: decks.id, name: decks.name })
    .from(decks)
    .where(inCallerWorkspace(decks.workspaceId, workspaceId))

  // Fetch candidate cards
  const conditions = [eq(cards.suspended, false), inCallerWorkspace(cards.workspaceId, workspaceId)]
  if (query.deckId) {
    conditions.push(eq(cards.deckId, query.deckId))
  }

  const candidateCards = await db
    .select({
      id: cards.id,
      deckId: cards.deckId,
      type: cards.type,
      content: cards.content,
    })
    .from(cards)
    .where(and(...conditions))
    .limit(100)

  // Shuffle and take query.count
  const shuffled = [...candidateCards].sort(() => Math.random() - 0.5).slice(0, query.count)

  const questions = shuffled.map(extractPublicQuestion)

  return Response.json({
    ok: true,
    examId: `exam-${Date.now()}`,
    durationMinutes: query.durationMinutes,
    totalQuestions: questions.length,
    questions,
    availableDecks: deckRows,
  })
})

const gradePostSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('grade'),
    examId: z.string().optional(),
    submissions: z.array(
      z.object({
        cardId: z.number().int().positive(),
        answer: z.string().default(''),
      }),
    ),
  }),
  z.object({
    action: z.literal('create_cards_from_misses'),
    deckId: z.number().int().positive().optional(),
    misses: z
      .array(
        z.object({
          /** The card this miss came from, when the client knows it: it is how a deck is resolved. */
          cardId: z.number().int().positive().optional(),
          front: z.string().min(1),
          back: z.string().min(1),
        }),
      )
      .min(1),
  }),
])

/**
 * Where the new cards from a sitting's misses go. A deck is never chosen by row
 * order: an earlier version took the first deck in the database, so a learner's
 * missed questions landed in a deck they never picked and nothing said so. The
 * order here is the learner's own choice, then the deck the missed cards
 * actually came from when they all agree, and otherwise a refusal the result
 * screen can turn into a choice. Nothing is created as a side effect.
 */
type RemediationDeck =
  | { ok: true; deckId: number; deckName: string }
  | {
      ok: false
      status: number
      error: 'deck_required' | 'deck_unknown' | 'deck_ambiguous'
      detail: {
        message: string
        decks?: Array<{ id: number; name: string; count: number }>
      }
    }

/** The deck a remediation write may use, or the refusal that says what to ask for. */
async function resolveRemediationDeck(
  deckId: number | undefined,
  misses: ReadonlyArray<{ cardId?: number; front: string; back: string }>,
  workspaceId: string | null,
): Promise<RemediationDeck> {
  if (deckId) {
    const [row] = await db
      .select({ id: decks.id, name: decks.name })
      .from(decks)
      .where(eq(decks.id, deckId))
      .limit(1)
    if (!row) {
      return {
        ok: false,
        status: 400,
        error: 'deck_unknown',
        detail: { message: 'That deck does not exist any more. Choose another one.' },
      }
    }
    return { ok: true, deckId: row.id, deckName: row.name }
  }

  const missedCardIds = [
    ...new Set(misses.map((m) => m.cardId).filter((id): id is number => typeof id === 'number')),
  ]
  if (missedCardIds.length === 0) {
    return {
      ok: false,
      status: 400,
      error: 'deck_required',
      detail: {
        message: 'Choose a deck for these cards: the misses do not say which deck they came from.',
      },
    }
  }

  // The missed card ids arrive in the body, so a card in another workspace would otherwise name its
  // own deck and this function would hand that deck back as the target (#7855). The predicate keeps
  // the attribution inside the caller's workspace, and the guard on the result below refuses the rest.
  const rows = await db
    .select({ id: cards.id, deckId: cards.deckId })
    .from(cards)
    .where(and(inArray(cards.id, missedCardIds), inCallerWorkspace(cards.workspaceId, workspaceId)))
  const perDeck = new Map<number, number>()
  for (const row of rows) perDeck.set(row.deckId, (perDeck.get(row.deckId) ?? 0) + 1)

  if (perDeck.size === 0) {
    return {
      ok: false,
      status: 400,
      error: 'deck_required',
      detail: {
        message: 'The missed cards are no longer in any deck. Choose a deck for the new cards.',
      },
    }
  }

  const deckIds = [...perDeck.keys()]
  const deckRows = await db
    .select({ id: decks.id, name: decks.name })
    .from(decks)
    .where(and(inArray(decks.id, deckIds), inCallerWorkspace(decks.workspaceId, workspaceId)))
  const names = new Map(deckRows.map((d) => [d.id, d.name]))

  if (perDeck.size === 1) {
    const only = deckIds[0]!
    const name = names.get(only)
    if (name !== undefined) return { ok: true, deckId: only, deckName: name }
    return {
      ok: false,
      status: 400,
      error: 'deck_required',
      detail: {
        message:
          'The deck these misses came from no longer exists. Choose a deck for the new cards.',
      },
    }
  }

  return {
    ok: false,
    status: 409,
    error: 'deck_ambiguous',
    detail: {
      message: 'These misses come from more than one deck. Choose where the new cards go.',
      decks: [...perDeck.entries()]
        .map(([id, count]) => ({ id, name: names.get(id) ?? `Deck ${id}`, count }))
        .sort((a, b) => b.count - a.count || a.id - b.id),
    },
  }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'exam.sit' })
  // One value for the read this handler grades (#8225), taken the way the deck family takes it: the
  // pin, with null meaning the install's own content. `sourcesWorkspace` answers null for an
  // unpinned owner too (#8304), and every card written before cards carried a workspace is null,
  // so using it here would make those cards ungradeable for the owner who wrote them.
  const workspaceId = principal.workspaceId
  const body = await readJson(req, gradePostSchema)

  if (body.action === 'create_cards_from_misses') {
    const target = await resolveRemediationDeck(
      body.deckId,
      body.misses,
      sourcesWorkspace(principal),
    )
    if (!target.ok) {
      return Response.json(
        { error: target.error, code: target.error, detail: target.detail },
        { status: target.status },
      )
    }
    // The deck the body names is the caller's, and so is the deck the misses derive (#2421, #7855):
    // the guard used to run only when the body named a deck, so the derived path wrote remediation
    // cards into whichever workspace's deck the missed card ids belonged to. The lookup above keeps
    // its own answer for a deck that is not there at all.
    requireDeckInCallerScope(target.deckId, principal)

    const now = new Date().toISOString()
    // Multi-row transactional insert complying with Rule #6
    withTransaction((tx) => {
      // The card's workspace is its deck's, read in the same transaction as the write (#2421).
      const deck = tx
        .select({ workspaceId: decks.workspaceId })
        .from(decks)
        .where(eq(decks.id, target.deckId))
        .get()
      for (const miss of body.misses) {
        tx.insert(cards)
          .values({
            deckId: target.deckId,
            workspaceId: deck?.workspaceId ?? null,
            type: 'basic',
            content: { basic: { front: miss.front, back: miss.back } },
            due: now,
          })
          .run()
      }
    })
    return Response.json({
      ok: true,
      createdCount: body.misses.length,
      deckId: target.deckId,
      deckName: target.deckName,
    })
  }

  // Action: grade
  const cardIds = body.submissions.map((s) => s.cardId)
  if (cardIds.length === 0) {
    return Response.json({
      ok: true,
      score: 0,
      totalQuestions: 0,
      correctCount: 0,
      bloomBreakdown: {},
      results: [],
      missedCards: [],
      practice: { cardIds: [], total: 0, capped: false, unavailable: [] },
      feedbackSummary: 'No questions submitted.',
    })
  }

  // The ids come from the body and the response carries each card's prompt and correct answer, so
  // the read is the caller's own: a card in another workspace is skipped here exactly as an id that
  // names no card is, which is what keeps the two indistinguishable (#8225).
  const cardRows = await db
    .select({
      id: cards.id,
      type: cards.type,
      content: cards.content,
      suspended: cards.suspended,
      buryUntil: cards.buryUntil,
    })
    .from(cards)
    .where(and(inArray(cards.id, cardIds), inCallerWorkspace(cards.workspaceId, workspaceId)))

  const cardMap = new Map(cardRows.map((c) => [c.id, c]))

  const bloomBreakdown: Record<string, { total: number; correct: number }> = {
    remember: { total: 0, correct: 0 },
    understand: { total: 0, correct: 0 },
    apply: { total: 0, correct: 0 },
  }

  let correctCount = 0
  const results: Array<{
    cardId: number
    prompt: string
    userAnswer: string
    correctAnswer: string
    correct: boolean
    bloomLevel: 'remember' | 'understand' | 'apply'
  }> = []

  const missedCards: Array<{ cardId: number; front: string; back: string }> = []
  /** Questions this sitting refused because the card carries no key, named. */
  const refused: Array<{
    cardId: number
    type: string
    prompt: string
    reason: 'keyless_question'
  }> = []

  for (const sub of body.submissions) {
    const card = cardMap.get(sub.cardId)
    if (!card) continue

    const pub = extractPublicQuestion(card)
    const ans = extractAnswerDetails(card)
    const userTrim = sub.answer.trim()
    const expTrim = ans.displayAnswer.trim()

    // A card with no key cannot be graded, so it is refused here and named, before
    // any scoring: it must not count as wrong, must not enter the Bloom totals and
    // must not become a miss the learner re-learns (ARE-056 rule 1). The paper
    // refuses the same question at build and grade time; this mock is the third
    // surface and had no such guard.
    if (ans.accepted.length === 0) {
      refused.push({
        cardId: sub.cardId,
        type: card.type,
        prompt: pub.prompt,
        reason: 'keyless_question',
      })
      continue
    }

    let isCorrect = false
    if (userTrim && ans.accepted.length > 0) {
      if (card.type === 'mcq') {
        // Strict normalized matching for MCQ: user must select the exact correct option text
        isCorrect = matchText(userTrim, ans.accepted, false) === 'exact'
      } else {
        // Text / cloze / typein: the spec's normalisation first (ARE-041), so an
        // answer that omits a diacritic or a tatweel is still the right word, then
        // the shared lenient match with its case and typo budget.
        const match = matchTypedAnswer(userTrim, ans.accepted)
        if (match !== 'none') {
          isCorrect = true
        } else if (expTrim.length >= 40) {
          // For longer free-text answers, verify 70%+ of substantive keywords (>4 chars) are present
          const expectedKeywords = expTrim
            .toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter((w) => w.length > 4)
          if (expectedKeywords.length > 0) {
            const userNorm = userTrim.toLowerCase()
            const matches = expectedKeywords.filter((k) => userNorm.includes(k)).length
            if (matches / expectedKeywords.length >= 0.7) {
              isCorrect = true
            }
          }
        }
      }
    }

    const bLevel = pub.bloomLevel
    bloomBreakdown[bLevel].total += 1
    if (isCorrect) {
      correctCount += 1
      bloomBreakdown[bLevel].correct += 1
    } else {
      missedCards.push({
        cardId: sub.cardId,
        front: `[Exam Miss] ${pub.prompt}`,
        back: ans.displayAnswer || 'See textbook reference',
      })
    }

    results.push({
      cardId: sub.cardId,
      prompt: pub.prompt,
      userAnswer: sub.answer,
      correctAnswer: ans.displayAnswer,
      correct: isCorrect,
      bloomLevel: bLevel,
    })
  }

  const total = results.length
  const score = total > 0 ? Math.round((correctCount / total) * 100) : 0

  // The misses, ready to practise in the ordinary review queue. `results` holds
  // only graded questions, so a refused keyless card is never a miss here. The
  // queue rejects a whole `cardIds` request when any id is suspended, buried or
  // unknown, so the split is what keeps the practice link followable.
  const capped = capPracticeCards(results.filter((r) => !r.correct).map((r) => r.cardId))
  const practiceRows = partitionPracticeCards(capped.cardIds, cardRows, Date.now())

  return Response.json({
    ok: true,
    score,
    correctCount,
    totalQuestions: total,
    bloomBreakdown,
    results,
    missedCards,
    practice: {
      cardIds: practiceRows.cardIds,
      total: capped.total,
      capped: capped.capped,
      unavailable: practiceRows.unavailable,
    },
    refused,
    feedbackSummary:
      'Delayed feedback complete (Butler & Roediger 2008). Reviewing answers after the entire test strengthens retention far more than instant answer peeking.',
  })
})
