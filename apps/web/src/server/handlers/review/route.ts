/**
 * /api/review — the review pipeline.
 *
 * GET { deckId?, courseId?, limit, mode } → build a session via `buildSession`
 *   (core/review) from candidate cards joined with each card's most recent
 *   revlog entry (hypercorrection input). With `courseId`, the session covers
 *   the whole course deck regardless of due dates (cram semantics) and is
 *   interleaved across LESSONS (round-robin that preserves the weak-first
 *   priority within each lesson) — Rohrer's mixed practice. Each card carries
 *   `blind` (its deck runs delayed feedback — grade without seeing the answer);
 *   a deck-scoped session of a delayed-feedback deck also returns `corrections`
 *   (last-24h blind-graded misses to restudy first, Butler & Roediger 2008).
 * POST { cardId, grade, confidence, timeMs? } → ONE canonical executeReview()
 *   call (packages/db/review-service): an atomic BEGIN IMMEDIATE transaction
 *   covering cards UPDATE + append-only revlog + xp_events + streak + Elo/BKT
 *   mastery. The response includes the PRE-review card state so the client can
 *   keep an undo buffer (see /api/review/undo).
 */
import { queryLimit } from '@/lib/query-params'
import { and, eq, inArray, notInArray } from 'drizzle-orm'
import {
  TZ_OFFSET_DEFAULT,
  TZ_OFFSET_MAX,
  TZ_OFFSET_MIN,
  tzOffsetQueryValueSchema,
} from '@learning-hub/core/platform-api-envelope'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import {
  listDelayedFeedbackCorrections,
  type DelayedFeedbackCorrection,
} from '@learning-hub/db/repos/delayed-feedback'
import { inReadScope } from '@learning-hub/db/repos/content-scope'
import {
  latestActiveRevlogByCard,
  recentRatingsForDecks,
  servedTodayByDeck,
} from '@learning-hub/db/repos/review-recent'
import {
  deckFsrsConfigs,
  globalFsrsConfig,
  resolveFsrsConfig,
} from '@learning-hub/db/repos/fsrs-config'
import { courseTeaching, teachingAdaptation } from '@learning-hub/db/repos/teaching-systems'
import { executeReview, type ReviewPayload } from '@learning-hub/db/review-service'
import {
  installHoldsOneSeat,
  overlaySeatSchedule,
  seatDueAtMost,
} from '@learning-hub/db/repos/card-learner-state'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { courses } from '@learning-hub/db/schema/04-curriculum'
import { cardEmbeddings } from '@learning-hub/db/schema/15-desktop-mobile-power-tools-m12'
import { buildSession, interleaveBy } from '@learning-hub/core/review'
import {
  checkHypercorrection,
  interleaveBySemanticDistance,
} from '@learning-hub/core/cognitive-load'
import { dayKey } from '@learning-hub/core/streaks'
import { type Grade } from '@learning-hub/core/types'
import { previewGrades } from '@learning-hub/core/fsrs'
import type { SessionMode } from '@learning-hub/core/review'
import {
  describeResolution,
  resolveTeachingConfig,
  shapeTeachingSession,
  teachingConfigValues,
  teachingSystemById,
  type TeachingMaterial,
} from '@learning-hub/core/teaching-systems/index'
import { CARD_NEW, newCardsAllowed, planReviewCap } from '@learning-hub/core/deck-options/index'
import { readJson, withRoute } from '@/lib/api'
import { intervalRecord } from '@/lib/interval-label'
import { requirePrincipal } from '@/lib/auth'
import { requireCardInWorkspace, requireDeckInReadingWorkspace } from '@/server/deck-scope'
import { ensureEnginesLoaded } from '@/server/engine'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'
import { parseCardIds } from './card-ids'
import { isCorrectGrade } from '@learning-hub/core/grades'
import { seatActor } from '@/server/seat-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'study.state'],
} as const

const DAY_MS = 86_400_000

const reviewBodySchema = z.object({
  cardId: z.number().int().positive(),
  grade: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
  confidence: z.union([z.literal(0), z.literal(1)]),
  timeMs: z.number().min(0).optional(),
  // The server decides when the review happened; the client only says where it is (#5653, #5654).
  // `today` used to be accepted here: a far-future value froze the streak until 2099, minted a
  // ~4e12 revlog id and stamped XP into a future day. No route offers it any more.
  tzOffset: z
    .number()
    .int()
    .min(TZ_OFFSET_MIN)
    .max(TZ_OFFSET_MAX)
    .optional()
    .default(0),
})

function toPreviewRecord(items: { grade: Grade; label: string }[]): Record<Grade, string> {
  const out = { 1: '', 2: '', 3: '', 4: '' } as Record<Grade, string>
  for (const item of items) {
    out[item.grade] = item.label
  }
  return out
}

export const GET = withRoute(async (req: Request) => {
  // A member seat reads its own queue (#6794). The seat arm is what admits the session; whose rows
  // the session shows is decided below by `seatActor`, so a member gets their own due dates and
  // memory state rather than the workspace's.
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const url = new URL(req.url)
  const deckId = url.searchParams.get('deckId')
  const deckIdsParam = url.searchParams.get('deckIds')
  const courseId = url.searchParams.get('courseId')
  let limit = queryLimit(url.searchParams, 20, 100)
  const mode = (url.searchParams.get('mode') ?? 'normal') as SessionMode
  const now = new Date()
  // Whose queue (#6794). The due dates and memory state a session shows belong to the seat reading
  // it: `cards` holds the install's own schedule, and every value below that comes from a card row
  // is overlaid with this seat's row before anything decides what is due.
  const seat = seatActor(principal)
  const singleSeat = installHoldsOneSeat(db)
  const upperIso = new Date(now.getTime() + 7 * DAY_MS).toISOString()

  // A deck id in the query is an id from the request, so `content.read` says nothing about it
  // (#6433): the queue is built only over decks this caller can read. Reads resolve their
  // workspace through the reading family's rule - the install's own content carries a null
  // workspace and belongs to every workspace on the install, another named workspace's deck is
  // refused - which is the reference /api/export uses too. The write below keeps its own, stricter
  // check (requireCardInWorkspace): a write may be stricter than a read, a read may not be
  // narrower than the rest of the app.
  const workspaceId = sourcesWorkspace(principal)
  // The same admission rule, over the cards themselves rather than only over a deck the query
  // names (#7089). `requireDeckInReadingWorkspace` answers for a deck id in the request and for
  // nothing else, so a session that named no deck and no course read every workspace's cards, front
  // and back included. `inReadScope` is the tree's read rule and not a stricter one: a null
  // workspace is the install's own content and matches, so shared curriculum stays in a member's
  // queue. This is the one place the predicate is written; the candidate query and the explicit
  // card list both filter through `filters`, so neither can drift from the other.
  const filters = [eq(cards.suspended, false), inReadScope(cards.workspaceId, workspaceId)]

  // Multi-deck request support (interleaved queue across selected decks)
  const requestedDeckIds = deckIdsParam
    ? deckIdsParam
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isInteger(n) && n > 0)
    : deckId
      ? [Number(deckId)]
      : []
  for (const id of requestedDeckIds) requireDeckInReadingWorkspace(id, workspaceId)

  // Mixed practice: a whole-course session ignores due dates (cram semantics)
  // and interleaves lessons — course cards live in the course's own deck.
  let course: { id: number; title: string; slug: string | null; deckId: number | null } | null =
    null
  if (courseId) {
    const [row] = await db
      .select({ id: courses.id, title: courses.title, slug: courses.slug, deckId: courses.deckId })
      .from(courses)
      .where(eq(courses.id, Number(courseId)))
      .limit(1)
    if (!row || row.deckId == null) {
      return Response.json({ ok: true, cards: [], mode, course: null })
    }
    // A course is reached through its own deck, so the same rule answers for it: a course whose
    // deck sits in another named workspace is refused before any card is read.
    requireDeckInReadingWorkspace(row.deckId, workspaceId)
    course = row
    filters.push(eq(cards.deckId, row.deckId))
  } else if (requestedDeckIds.length === 1) {
    filters.push(eq(cards.deckId, requestedDeckIds[0]!))
  } else if (requestedDeckIds.length > 1) {
    filters.push(inArray(cards.deckId, requestedDeckIds))
  }
  // Teaching system (packages/core/src/teaching-systems): the course's choice, the learner's
  // profile record and the app default resolve into ONE config, once, here — every later step acts
  // on the same config, and the response says which layer set each field.
  const teaching = resolveSessionTeaching(course, principal.actorId)
  const teachingConfig = teachingConfigValues(teaching.resolution)
  // The session states its size; an explicit `limit` from the caller still wins, because that is
  // the learner asking for a specific number right now.
  if (!url.searchParams.has('limit')) limit = teachingConfig.sessionLimit
  // Retrieval effort (Rowland 2014): a course may leave multiple-choice cards out entirely, which
  // is a selection change rather than a presentation one, so it belongs in the query.
  if (!teachingConfig.recognitionAllowed) filters.push(notInArray(cards.type, RECOGNITION_FORMATS))

  // Explicit card list (exam-prep days): the learner picked these cards, so the due window and
  // buildSession are skipped. Eligibility is NOT: the deck/course scope above, suspended and
  // buried cards all still apply, and every id must pass or the whole request is rejected.
  // Cards come back in the order given. Non-due cards are allowed: reviewing early is what
  // exam prep is for, and the answer still goes through the canonical POST below.
  const explicitParsed = parseCardIds(url.searchParams.get('cardIds'))
  if (!explicitParsed.ok)
    return Response.json({ ok: false, error: explicitParsed.error }, { status: 400 })
  const explicitIds = explicitParsed.ids
  let explicitRows: (typeof cards.$inferSelect)[] | null = null
  if (explicitIds) {
    const rows = overlaySeatSchedule(
      await db.select().from(cards).where(and(...filters, inArray(cards.id, explicitIds))),
      { seat, singleSeat, now, handle: db },
    )
    const byId = new Map(rows.map((r) => [r.id, r]))
    const bad = explicitIds.filter((id) => {
      const r = byId.get(id)
      return !r || (r.buryUntil != null && r.buryUntil > now.toISOString())
    })
    if (bad.length > 0)
      return Response.json(
        {
          ok: false,
          error: 'some cards are unknown, suspended, buried or outside the chosen deck/course',
          cardIds: bad,
        },
        { status: 400 },
      )
    explicitRows = explicitIds.map((id) => byId.get(id)!)
  }
  // candidates: everything due or newer (buildSession filters precisely per mode)
  // Only the fields buildSession reads. Selecting whole rows here pulled the content of up
  // to a thousand cards into memory on every session request; the full rows are fetched
  // afterwards, and only for the cards the session actually keeps.
  const candidateRowsRaw = explicitRows
    ? []
    : await db
        .select({
          id: cards.id,
          deckId: cards.deckId,
          due: cards.due,
          state: cards.state,
          reps: cards.reps,
          stability: cards.stability,
          suspended: cards.suspended,
          buryUntil: cards.buryUntil,
        })
        .from(cards)
        // The filter is the overlay's own expression: a card this seat has never graded is due now,
        // and filtering on `cards.due` first would drop exactly those cards before the overlay could
        // call them new (#6794).
        .where(and(...filters, seatDueAtMost({ seat, upperIso, singleSeat })))
        .limit(1000)
  // Most recent active revlog entry per card — hypercorrection signal (excludes undone reviews).
  // Scoped to the candidates: an explicit card list has none, and an unscoped scan would walk
  // the whole review history on every session open.
  const candidateRows = overlaySeatSchedule(candidateRowsRaw, {
    seat,
    singleSeat,
    now,
    handle: db,
  })
  const recentByCard = latestActiveRevlogByCard(
    candidateRows.map((row) => row.id),
    { actorId: seat },
  )

  const session = buildSession({
    rows: candidateRows.map((row) => ({
      id: row.id,
      deckId: row.deckId,
      due: row.due,
      state: row.state,
      reps: row.reps,
      stability: row.stability,
      suspended: row.suspended,
      buryUntil: row.buryUntil,
      recentRevlog: recentByCard.has(row.id)
        ? {
            rating: recentByCard.get(row.id)!.rating,
            confidence: recentByCard.get(row.id)!.confidence,
            reviewedAt: recentByCard.get(row.id)!.reviewed_at,
          }
        : null,
    })),
    limit,
    mode: course ? 'cram' : mode, // mixed practice ignores due dates
    asOf: now,
  })

  // The full rows, for the cards the session kept and nobody else.
  const sessionIds = session.map((r) => r.id)
  const fullRows = sessionIds.length
    ? overlaySeatSchedule(
        await db.select().from(cards).where(inArray(cards.id, sessionIds)),
        { seat, singleSeat, now, handle: db },
      )
    : []
  const fullById = new Map(fullRows.map((row) => [row.id, row]))
  // preserve buildSession ordering
  const orderedAll = session
    .map((r) => fullById.get(r.id))
    .filter((c): c is (typeof fullRows)[number] => c !== undefined)

  // Deck review cap (spec 10/96): per deck, serve at most the cap of due reviews today, most
  // overdue first. Learning steps are never counted or blocked; unserved reviews stay due and
  // unchanged. New cards are held at a spent cap unless the deck's toggle is on. Only normal
  // sessions are capped: cram, course and explicit-list sessions are explicit choices (rule 8).
  let ordered = orderedAll
  let cappedRemainder = 0
  if (mode === 'normal' && !course && !explicitRows && orderedAll.length > 0) {
    const capDeckIds = [...new Set(orderedAll.map((c) => c.deckId))]
    const capRows = await db
      .select({
        id: decks.id,
        cap: decks.maxReviewsPerDay,
        ignore: decks.newCardsIgnoreReviewCap,
      })
      .from(decks)
      .where(inArray(decks.id, capDeckIds))
    const capped = capRows.filter((d) => d.cap != null)
    if (capped.length > 0) {
      // The one offset window, the same one the body schema uses: the widest real zone is UTC+14,
      // which `Date#getTimezoneOffset()` writes as -840. The clamp here used to be -720..840, the
      // inverted window, so a Kiribati or Samoa client was pinned to UTC+12 and its "today" came
      // out a day off (#3142).
      const parsed = tzOffsetQueryValueSchema.safeParse(
        url.searchParams.get('tzOffset') ?? TZ_OFFSET_DEFAULT,
      )
      const off = parsed.success ? parsed.data : TZ_OFFSET_DEFAULT
      const localNow = now.getTime() - off * 60_000
      const dayStartIso = new Date(
        Math.floor(localNow / DAY_MS) * DAY_MS + off * 60_000,
      ).toISOString()
      // The ledger the cap is measured against comes from the repo that owns revlog reads: the
      // route does not decide what counts as a review that already happened.
      const servedBy = servedTodayByDeck({ sinceIso: dayStartIso, db })
      const keep = new Set<number>()
      for (const d of capped) {
        const rows = orderedAll.filter((c) => c.deckId === d.id)
        const plan = planReviewCap(
          rows.map((c) => ({ id: c.id, state: c.state, due: c.due })),
          d.cap,
          servedBy.get(d.id) ?? 0,
        )
        const allowNew = newCardsAllowed(
          { maxReviewsPerDay: d.cap, newCardsIgnoreReviewCap: d.ignore ?? false },
          plan,
        )
        cappedRemainder += plan.remainder
        for (const c of rows) {
          if (c.state === CARD_NEW) {
            if (allowNew) keep.add(c.id)
          } else if (plan.serve.includes(c.id)) keep.add(c.id)
        }
      }
      const cappedDecks = new Set(capped.map((d) => d.id))
      ordered = orderedAll.filter((c) => !cappedDecks.has(c.deckId) || keep.has(c.id))
    }
  }

  // Contrastive semantic interleaving (Kornell & Bjork 2008): if card embeddings are indexed,
  // interleave to avoid concept clumping; otherwise keep weak-first buildSession order. It is
  // handed to the shaper as an interleaver rather than applied here, because whether it runs at all
  // is the teaching system's decision.
  const cardIds = ordered.map((c) => c.id)
  let semanticInterleave: ((rows: typeof ordered) => typeof ordered) | undefined
  if (!course && cardIds.length > 2) {
    const embRows = await db
      .select({ cardId: cardEmbeddings.cardId, embedding: cardEmbeddings.embedding })
      .from(cardEmbeddings)
      .where(inArray(cardEmbeddings.cardId, cardIds))
    if (embRows.length > 0) {
      const embMap = new Map(embRows.map((r) => [r.cardId, r.embedding]))
      semanticInterleave = (rows) =>
        interleaveBySemanticDistance(rows.map((c) => ({ ...c, embedding: embMap.get(c.id) })))
    }
  }

  // Mixed practice: alternate lessons while keeping the per-lesson priority
  // (weak-first) intact. sourceKey is `lhcf:<course>/<lesson>/<n>` for course
  // cards; anything else stays a single group.
  const lessonInterleave: ((rows: typeof ordered) => typeof ordered) | undefined = course
    ? (rows) =>
        interleaveBy(rows, (c) => {
          const parts = (c.sourceKey ?? '').split('/')
          return parts.length >= 2 && parts[0]!.startsWith('lhcf:') ? parts[1]! : ''
        })
    : undefined

  // The shaper applies the teaching system: the order (blocked undoes the queue's own interleaving,
  // `auto` follows the material), the session size, and the new-card dose. An explicit card list is
  // the learner's own choice of cards and is never reordered or trimmed; the shape still reports
  // what the config resolved to.
  // Recent accuracy, for the adaptive new-card dose: the last 50 graded reviews on these decks,
  // undone reviews excluded. Fewer than 10 reviews is no measurement, and the dose stays full —
  // the app does not guess a learner's ability from two answers.
  let recentAccuracy: number | null = null
  if (teachingConfig.newItemPolicy === 'target-accuracy' && ordered.length > 0) {
    const accuracyDeckIds = [...new Set(ordered.map((c) => c.deckId))]
    const recentRatings = recentRatingsForDecks({ deckIds: accuracyDeckIds, limit: 50, db })
    if (recentRatings.length >= 10) {
      recentAccuracy = recentRatings.filter(isCorrectGrade).length / recentRatings.length
    }
  }

  const shaped = shapeTeachingSession({
    rows: ordered,
    resolution: teaching.resolution,
    courseSession: Boolean(course),
    material: materialOf(ordered),
    recentAccuracy,
    interleavers: { lessons: lessonInterleave, decks: semanticInterleave },
  })

  const finalCards = explicitRows ?? shaped.rows
  const globalCfg = globalFsrsConfig({ db })
  const deckIds = [...new Set(finalCards.map((c) => c.deckId))]
  const deckRows = deckIds.length
    ? await db
        .select({ id: decks.id, delayedFeedback: decks.delayedFeedback })
        .from(decks)
        .where(inArray(decks.id, deckIds))
    : []
  const deckById = new Map(deckRows.map((d) => [d.id, d]))
  const fsrsByDeck = deckFsrsConfigs(deckIds, { db })

  const cardsWithPreviews = await Promise.all(
    finalCards.map(async (c) => {
      const { desiredRetention: retention, fsrsWeights: weights } = resolveFsrsConfig(
        c.deckId,
        fsrsByDeck,
        globalCfg,
      )
      const gradePreviews = await previewGrades(c, retention, { now, weights })
      const previews = toPreviewRecord(gradePreviews)
      // The same intervals as data, so a surface can format them in the reader's locale (#3222).
      // The finished strings stay: they are the fallback until the surfaces all read the parts.
      const intervals = intervalRecord(gradePreviews)
      // Delayed feedback (Butler & Roediger 2008): the answer stays hidden and
      // the grade is committed blind, so per-card `blind` travels with the card.
      return { ...c, previews, intervals, blind: deckById.get(c.deckId)?.delayedFeedback ?? false }
    }),
  )

  // Deck-scoped delayed-feedback session: surface the last 24h of blind-graded
  // misses (rating 1–2) for restudy before the queue — the repo owns the query.
  // All-decks and course sessions interleave decks, so they carry no corrections.
  let corrections: DelayedFeedbackCorrection[] = []
  if (requestedDeckIds.length === 1 && !course) {
    const singleDeckId = requestedDeckIds[0]!
    const [deck] = await db
      .select({ id: decks.id, delayedFeedback: decks.delayedFeedback })
      .from(decks)
      .where(eq(decks.id, singleDeckId))
      .limit(1)
    if (deck?.delayedFeedback) {
      corrections = listDelayedFeedbackCorrections({ deckId: deck.id, now })
    }
  }

  return Response.json({
    ok: true,
    cards: cardsWithPreviews,
    explicit: explicitRows !== null,
    // explicit lists only: how many of the listed cards are not due yet (an early review)
    earlyCount: explicitRows ? explicitRows.filter((r) => r.due > now.toISOString()).length : 0,
    mode: course ? 'cram' : mode,
    course: course ? { id: course.id, title: course.title } : null,
    retention: globalCfg.desiredRetention,
    corrections,
    /**
     * The teaching system this session ran under: the resolved config with the layer that set each
     * field, what it did to the session, and the lines a screen shows ("session limit 20 — set by
     * the learner profile"). This is what makes two courses provably different.
     */
    teaching: {
      systemId: teaching.resolution.systemId,
      systemLabel: teaching.resolution.systemLabel,
      resolved: teaching.resolution.config,
      shape: shaped.shape,
      why: describeResolution(teaching.resolution),
    },
    /** Due reviews held back today by deck review caps (they stay due, nothing is rewritten). */
    cappedRemainder,
  })
})

export const POST = withRoute(async (req: Request) => {
  // A grade writes the schedule and the review log, so it asks for the capability that names a
  // learner's study state (#3901, #3130). A key cannot hold it: `SCOPE_CAPABILITIES` maps no scope
  // to `study.state`, so every key is refused here until a `review:write` scope exists, which is the
  // deliberate answer rather than un-gating this route.
  //
  // A member seat grades its own schedule (#6794). The question this gate used to wait on - which
  // learner a member's grade belongs to - is answered: the seat's own row. `executeReview` writes
  // `card_learner_state` for the seat that graded and moves `cards` only for the install's own seat,
  // so a member's grade no longer moves the owner's queue. The option and the `study.state` grant to
  // `editor` ship together, because either one alone is refused on the next line.
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  ensureEnginesLoaded()
  const body = await readJson(req, reviewBodySchema)
  // A grade is written against a card the caller can reach, or it is not written (#2421).
  requireCardInWorkspace(body.cardId, principal.workspaceId)
  const payload: ReviewPayload = {
    cardId: body.cardId,
    grade: body.grade,
    confidence: body.confidence,
    timeMs: body.timeMs,
    // The offset is not only for the response `day` any more: the engine records it on the revlog
    // row and buckets the streak by it, so the streak runs on the learner's calendar (#5654).
    zoneOffsetMinutes: body.tzOffset,
    // The seat that graded, so the review row is attributable (#6794).
    actorId: seatActor(principal),
  }
  const now = new Date()

  // One atomic, collision-safe engine call: cards + revlog + XP + streak + Elo/BKT.
  // CardNotFoundError (→ 404 via withRoute) propagates if the card is missing.
  const result = await executeReview(payload)

  const nextConfig = resolveFsrsConfig(
    result.card.deckId,
    deckFsrsConfigs([result.card.deckId], { db }),
    globalFsrsConfig({ db }),
  )
  const nextGradePreviews = await previewGrades(result.card, nextConfig.desiredRetention, {
    now,
    weights: nextConfig.fsrsWeights,
  })
  const nextPreviews = toPreviewRecord(nextGradePreviews)
  const nextIntervals = intervalRecord(nextGradePreviews)

  const cardContent =
    typeof result.card.content === 'object' && result.card.content
      ? (result.card.content as Record<string, unknown>)
      : null
  const rawBack =
    cardContent?.back ??
    (cardContent?.basic as Record<string, unknown> | undefined)?.back ??
    (cardContent?.typein as { acceptedAnswers?: string[] } | undefined)?.acceptedAnswers?.[0] ??
    ''
  const correctAnswer = String(rawBack)
  const hypercorrection = checkHypercorrection({
    cardId: result.card.id,
    confidence: body.confidence === 1 ? 5 : 1,
    grade: body.grade,
    correctAnswer,
  })

  return Response.json({
    ok: true,
    card: result.card,
    preReview: result.preReview, // full pre-review snapshot for the client undo buffer
    revlogId: result.revlog.id,
    nextPreviews,
    nextIntervals,
    due: result.card.due,
    intervalDays: result.card.scheduledDays,
    xp: result.xpEarned,
    streak: { current: result.streak.current, best: result.streak.best },
    elo: result.elo,
    retrievability: result.retrievability,
    hypercorrection,
    day: dayKey(now, body.tzOffset),
  })
})

// ─── Teaching system helpers ────────────────────────────────────────────────

/**
 * Card formats that only ask the learner to recognise an answer. A course teaching with the
 * `recall-formats` system has these excluded from its sessions entirely (Rowland 2014: recall
 * formats beat recognition formats), which is a change to what is served, not to how it is shown.
 */
const RECOGNITION_FORMATS: 'mcq'[] = ['mcq']

/** Formats whose cards are word-like, where the interleaving evidence reverses (Brunmair & Richter 2019). */
const WORD_FORMATS = new Set(['basic', 'cloze', 'typein', 'grammar', 'matching'])

/**
 * What this session's cards are made of, which is what `order: 'auto'` follows. Majority wins, and
 * a session with nothing recognisable reports `unknown` — which interleaves, because the overall
 * effect favours interleaving.
 */
function materialOf(rows: { type?: string | null }[]): TeachingMaterial {
  let words = 0
  let problems = 0
  for (const row of rows) {
    const format = row.type ?? ''
    if (WORD_FORMATS.has(format)) words += 1
    else if (format) problems += 1
  }
  if (words === 0 && problems === 0) return 'unknown'
  return words >= problems ? 'words' : 'problems'
}

/**
 * Resolve the teaching config for this session: the course's chosen system, the course's own
 * overrides, and the learner's own record for that course. The learner's record is written by the
 * learner (a profile screen or their own edit), which is why it sits above the course — a course
 * may not stretch an ADHD learner's session, and that is not a preference a course gets to hold.
 */
function resolveSessionTeaching(
  course: { id: number; title: string } | null,
  actorId: string,
): { resolution: ReturnType<typeof resolveTeachingConfig> } {
  const chosen = course ? courseTeaching(course.id) : null
  const system = teachingSystemById(chosen?.systemId ?? null)
  const adaptation = course ? teachingAdaptation(course.id, actorId) : null
  return {
    resolution: resolveTeachingConfig({
      systemId: chosen?.systemId ?? null,
      system,
      course: course ? { title: course.title, patch: chosen?.patch ?? null } : null,
      profile: adaptation ? { label: adaptation.label, patch: adaptation.teaching } : null,
    }),
  }
}
