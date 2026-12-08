/**
 * FSRS-6 optimization, evaluation, rescheduling, and append-only Undo
 * repository — shared across Web handlers, MCP tools, CLI, and headless server.
 */
import { and, desc, eq, inArray, lte, notInArray, sql } from 'drizzle-orm'
import { notUndoneReview } from './cards'
import { buildSession, type SessionMode } from '@learning-hub/core/review'
import {
  evaluateFsrsWeights,
  optimizeFsrsWeights,
  parseFsrsWeights,
  rescheduleCardHistory,
  type FsrsEvaluation,
  type FsrsOptimizationResult,
  type FsrsOptimizerRevlog,
} from '@learning-hub/core/fsrs-optimizer'
import { getDb, type LearningHubDB } from '../client'
import { CardNotFoundError, ValidationError } from '../review-service'
import { cardLearnerState, cards, decks, revlog, revlogUndos, userSettings } from '../schema'
import { pausedDeckIds } from './deck-pause'
import {
  installHoldsOneSeat,
  overlaySeatSchedule,
  seatDueAtMost,
} from './card-learner-state'
import { latestActiveRevlogByCard } from './review-recent'
import { withTransaction } from '../transaction'
import { FSRS_DEFAULT_RETENTION } from './fsrs-config'
import type { ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'

/** Snapshot of card FSRS fields restored by an Undo operation. */
export interface PreReviewSnapshot {
  id: number
  due: string
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  reps: number
  lapses: number
  state: number
  lastReview: string | null
  learningStep: number
}

/**
 * Load non-undone `revlog` rows (globally or scoped to a single `deckId`),
 * suitable for FSRS-6 evaluation, optimization, and rescheduling.
 */
export function loadActiveRevlogs(
  opts: { deckId?: number; db?: LearningHubDB } = {},
): FsrsOptimizerRevlog[] {
  const database = opts.db ?? getDb()
  if (opts.deckId !== undefined) {
    return database.all<FsrsOptimizerRevlog>(sql`
      SELECT r.id AS id,
             r.card_id AS cardId,
             r.rating AS rating,
             r.reviewed_at AS reviewedAt,
             r.elapsed_days AS elapsedDays
      FROM revlog r
      JOIN cards c ON c.id = r.card_id
      WHERE c.deck_id = ${opts.deckId}
        AND ${notUndoneReview(sql`r.id`)}
      ORDER BY r.reviewed_at ASC, r.id ASC
    `)
  }
  return database.all<FsrsOptimizerRevlog>(sql`
    SELECT r.id AS id,
           r.card_id AS cardId,
           r.rating AS rating,
           r.reviewed_at AS reviewedAt,
           r.elapsed_days AS elapsedDays
    FROM revlog r
    WHERE ${notUndoneReview(sql`r.id`)}
    ORDER BY r.reviewed_at ASC, r.id ASC
  `)
}

/** One card's non-undone history, in the order the replay reads it. */
function activeHistory(
  database: Pick<LearningHubDB, 'all'>,
  cardId: number,
): FsrsOptimizerRevlog[] {
  return database.all<FsrsOptimizerRevlog>(sql`
    SELECT r.id AS id,
           r.card_id AS cardId,
           r.rating AS rating,
           r.reviewed_at AS reviewedAt,
           r.elapsed_days AS elapsedDays
    FROM revlog r
    WHERE r.card_id = ${cardId}
      AND ${notUndoneReview(sql`r.id`)}
    ORDER BY r.reviewed_at ASC, r.id ASC
  `)
}

/**
 * Inspect current FSRS-6 status (active weights, retention, default vs active
 * Log-Loss & calibration RMSE) globally or for a specific deck.
 */
export function getFsrsStatus(opts: { deckId?: number; db?: LearningHubDB } = {}): {
  deckId: number | null
  desiredRetention: number
  customWeights: number[] | null
  baseline: FsrsEvaluation
  active: FsrsEvaluation
} {
  const database = opts.db ?? getDb()
  const settings = database.select().from(userSettings).limit(1).get()
  let desiredRetention = settings?.desiredRetention ?? FSRS_DEFAULT_RETENTION
  let customWeights: number[] | null = settings?.fsrsWeights ?? null

  if (opts.deckId !== undefined) {
    const deck = database.select().from(decks).where(eq(decks.id, opts.deckId)).limit(1).get()
    if (deck) {
      if (deck.desiredRetention !== null && deck.desiredRetention !== undefined) {
        desiredRetention = deck.desiredRetention
      }
      if (deck.fsrsWeights && deck.fsrsWeights.length > 0) {
        customWeights = deck.fsrsWeights
      }
    }
  }

  const revlogs = loadActiveRevlogs(opts)
  const baseline = evaluateFsrsWeights(revlogs)
  const active = customWeights ? evaluateFsrsWeights(revlogs, customWeights) : baseline
  return {
    deckId: opts.deckId ?? null,
    desiredRetention,
    customWeights,
    baseline,
    active,
  }
}

/**
 * Optimize (or explicitly set / reset) FSRS-6 weights for a deck or globally,
 * optionally rescheduling all reviewed cards by replaying their active `revlog`
 * history through `ts-fsrs`'s `Reschedule` engine.
 */
export async function optimizeAndPersistFsrs(
  opts: {
    deckId?: number
    mode?: 'optimize' | 'set' | 'reset'
    weights?: unknown
    desiredRetention?: number | null
    reschedule?: boolean
    db?: LearningHubDB
  } = {},
): Promise<{
  mode: 'optimize' | 'set' | 'reset'
  deckId: number | null
  optimization?: FsrsOptimizationResult
  weights: number[] | null
  desiredRetention: number
  rescheduledCards: number
}> {
  const database = opts.db ?? getDb()
  const mode = opts.mode ?? 'optimize'
  const revlogs = loadActiveRevlogs({ deckId: opts.deckId, db: database })

  let nextWeights: number[] | null = null
  let optimization: FsrsOptimizationResult | undefined

  if (mode === 'reset') {
    nextWeights = null
  } else if (mode === 'set') {
    nextWeights = parseFsrsWeights(opts.weights)
  } else {
    optimization = optimizeFsrsWeights(revlogs)
    nextWeights = optimization.status === 'optimized' ? optimization.weights : null
  }

  const settingsRow = database
    .select()
    .from(userSettings)
    .where(eq(userSettings.id, 'default'))
    .get()
  const globalRetention = settingsRow?.desiredRetention ?? FSRS_DEFAULT_RETENTION
  const clampedRetention =
    opts.desiredRetention !== undefined && opts.desiredRetention !== null
      ? Math.max(0.5, Math.min(0.97, opts.desiredRetention))
      : opts.desiredRetention === null
        ? null
        : undefined

  // Resolve effective retention after update for optional rescheduling
  let effectiveRetention = typeof clampedRetention === 'number' ? clampedRetention : globalRetention

  if (opts.deckId !== undefined) {
    const deck = database.select().from(decks).where(eq(decks.id, opts.deckId)).get()
    if (deck && clampedRetention === undefined && deck.desiredRetention !== null) {
      effectiveRetention = deck.desiredRetention
    }
  }

  // Pre-compute rescheduled card patches BEFORE opening synchronous transaction (Rule #6).
  // The replay awaits once per card, so a review can land on a card before its patch is written.
  // Each patch therefore remembers the history it was built from, and the write below applies it
  // only while that is still the card's active history (see `replayCards`).
  type CardPatch = NonNullable<Awaited<ReturnType<typeof rescheduleCardHistory>>>
  const patches = new Map<number, { patch: CardPatch; builtFrom: string }>()
  const historyKey = (history: readonly FsrsOptimizerRevlog[]): string =>
    history.map((h) => h.id).join(',')
  const replayCards = async (byCard: Map<number, FsrsOptimizerRevlog[]>): Promise<void> => {
    for (const [cardId, history] of byCard.entries()) {
      const patch = await rescheduleCardHistory(history, {
        desiredRetention: effectiveRetention,
        weights: nextWeights,
      })
      if (patch) patches.set(cardId, { patch, builtFrom: historyKey(history) })
    }
  }
  if (opts.reschedule) {
    const byCard = new Map<number, FsrsOptimizerRevlog[]>()
    for (const r of revlogs) {
      let arr = byCard.get(r.cardId)
      if (!arr) {
        arr = []
        byCard.set(r.cardId, arr)
      }
      arr.push(r)
    }
    await replayCards(byCard)
  }

  const nowIso = new Date().toISOString()
  let rescheduledCards = 0
  const moved = new Set<number>()
  const applyCardPatches = (tx: Parameters<Parameters<typeof withTransaction>[0]>[0]): void => {
    if (patches.size === 0) return
    const existingCards = tx
      .select({ id: cards.id })
      .from(cards)
      .where(inArray(cards.id, [...patches.keys()]))
      .all()
    for (const row of existingCards) {
      const entry = patches.get(row.id)
      if (!entry) continue
      if (historyKey(activeHistory(tx, row.id)) !== entry.builtFrom) {
        moved.add(row.id)
        continue
      }
      tx.update(cards).set(entry.patch).where(eq(cards.id, row.id)).run()
      rescheduledCards += 1
    }
  }

  withTransaction((tx) => {
    if (opts.deckId !== undefined) {
      const deckPatch: Partial<typeof decks.$inferInsert> = {
        fsrsWeights: nextWeights,
      }
      if (clampedRetention !== undefined) {
        deckPatch.desiredRetention = clampedRetention
      }
      tx.update(decks).set(deckPatch).where(eq(decks.id, opts.deckId)).run()
    } else {
      const existing = tx.select().from(userSettings).where(eq(userSettings.id, 'default')).get()
      if (!existing) {
        tx.insert(userSettings)
          .values({
            id: 'default',
            fsrsWeights: nextWeights,
            desiredRetention: typeof clampedRetention === 'number' ? clampedRetention : 0.9,
            updatedAt: nowIso,
          })
          .run()
      } else {
        const settingsPatch: Partial<typeof userSettings.$inferInsert> = {
          fsrsWeights: nextWeights,
          updatedAt: nowIso,
        }
        if (typeof clampedRetention === 'number') {
          settingsPatch.desiredRetention = clampedRetention
        }
        tx.update(userSettings).set(settingsPatch).where(eq(userSettings.id, 'default')).run()
      }
    }

    applyCardPatches(tx)
  }, database)

  // Cards that took a review while their replay was pending are replayed again from their current
  // history, a bounded number of rounds. A card still moving after that keeps the schedule its own
  // review wrote, which is correct up to the one review.
  for (let round = 0; round < 3 && moved.size > 0; round++) {
    const again = new Map<number, FsrsOptimizerRevlog[]>()
    for (const cardId of moved) {
      const history = activeHistory(database, cardId)
      if (history.length > 0) again.set(cardId, history)
    }
    moved.clear()
    patches.clear()
    await replayCards(again)
    withTransaction((tx) => applyCardPatches(tx), database)
  }

  return {
    mode,
    deckId: opts.deckId ?? null,
    optimization,
    weights: nextWeights,
    desiredRetention: effectiveRetention,
    rescheduledCards,
  }
}

/**
 * Thrown by `undoCardReview` when the undo no longer applies: the revlog row is
 * not this card's, is already undone, or is not the card's latest active
 * review (a newer review happened, or the request is a replay). The card row is
 * left untouched (→ 409).
 */
export class UndoConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UndoConflictError'
  }
}

function assertValidSnapshot(cardId: number, snap: PreReviewSnapshot): void {
  const bad = (what: string): never => {
    throw new ValidationError(`Invalid preReview: ${what}`)
  }
  const int = (v: unknown, min: number, max = Number.MAX_SAFE_INTEGER) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max
  const num = (v: unknown, min: number, max = Number.MAX_VALUE) =>
    typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
  if (!snap || typeof snap !== 'object') bad('missing snapshot')
  if (snap.id !== cardId) bad('id must match cardId')
  if (!int(snap.state, 0, 3)) bad('state must be an integer 0-3')
  if (!num(snap.stability, 0)) bad('stability must be a finite number >= 0')
  if (!num(snap.difficulty, 0, 10)) bad('difficulty must be a finite number 0-10')
  if (!int(snap.elapsedDays, 0)) bad('elapsedDays must be an integer >= 0')
  if (!int(snap.scheduledDays, 0)) bad('scheduledDays must be an integer >= 0')
  if (!int(snap.reps, 0)) bad('reps must be an integer >= 0')
  if (!int(snap.lapses, 0)) bad('lapses must be an integer >= 0')
  if (!int(snap.learningStep, 0)) bad('learningStep must be an integer >= 0')
  if (typeof snap.due !== 'string' || Number.isNaN(Date.parse(snap.due)))
    bad('due must be an ISO date')
  if (
    snap.lastReview !== null &&
    (typeof snap.lastReview !== 'string' || Number.isNaN(Date.parse(snap.lastReview)))
  )
    bad('lastReview must be an ISO date or null')
}

/**
 * Who is undoing a review, in the shape the row layer needs (#6794).
 *
 * `workspace` is the owner's seat: the workspace's whole history is theirs to put back, including
 * the rows written before a review carried an actor at all. `actor` is a member's seat: only a
 * review that seat wrote may be undone, and only while it is still the card's newest - the card
 * holds one schedule for the whole workspace, so undoing an older review of one's own would wipe a
 * newer grade another seat made.
 */
export type UndoSeat = { kind: 'workspace' | 'actor'; actorId: string }

/**
 * Atomically undo a card review: restores `cards` to `preReview` AND records an
 * append-only tombstone in `revlog_undos` (never runs `DELETE FROM revlog`,
 * strictly upholding Hard Rule #8).
 *
 * The snapshot is client-supplied, so its fields are validated strictly
 * (`ValidationError`, → 400) and cross-checked against what is recorded: its
 * state must equal the revlog's recorded pre-review state, and its reps,
 * lapses and lastReview must not exceed the card's current values / the review
 * time (a pre-review value cannot be newer than the review). The revlog does
 * not store stability, difficulty or due, so those stay client-trusted within
 * the validated ranges.
 *
 * Only the card's latest ACTIVE (non-undone) review can be undone. A stale or
 * replayed request (older review, already-undone review, another card's
 * revlog id, nothing to undo) throws `UndoConflictError` before any write, so
 * the card row can never diverge from its active revlog.
 */
export function undoCardReview(
  payload: {
    cardId: number
    revlogId?: number
    preReview: PreReviewSnapshot
    /** Who is undoing. Omitted means the workspace's own seat, which is what every caller was. */
    seat?: UndoSeat
  },
  opts: { db?: LearningHubDB } = {},
): { card: typeof cards.$inferSelect; revlogUndone: boolean; revlogId: number | null } {
  const database = opts.db ?? getDb()
  const snap = payload.preReview
  assertValidSnapshot(payload.cardId, snap)

  return withTransaction((tx) => {
    const existing = tx.select().from(cards).where(eq(cards.id, payload.cardId)).limit(1).get()
    if (!existing) throw new CardNotFoundError(payload.cardId)
    // A member's undo restores the member's own schedule (#6794). The card's columns are the
    // install's, so writing the snapshot there would move the owner's queue back to a state one
    // member happened to hold before their review - the same false claim as a shared queue, in
    // reverse. The seat's row is the baseline the snapshot is checked against, and the row the
    // restore lands in; a seat with no row has nothing to undo, because grading creates one.
    const seatRow =
      payload.seat?.kind === 'actor'
        ? tx
            .select()
            .from(cardLearnerState)
            .where(
              and(
                eq(cardLearnerState.cardId, payload.cardId),
                eq(cardLearnerState.learnerId, payload.seat.actorId),
              ),
            )
            .get()
        : undefined
    if (payload.seat?.kind === 'actor' && !seatRow) {
      throw new UndoConflictError('No active review to undo for this card')
    }
    const baseline = seatRow ?? existing

    const notUndone = notUndoneReview(revlog.id)
    const latestActive = tx
      .select({
        id: revlog.id,
        state: revlog.state,
        reviewedAt: revlog.reviewedAt,
        actorId: revlog.actorId,
      })
      .from(revlog)
      .where(and(eq(revlog.cardId, payload.cardId), notUndone))
      .orderBy(desc(revlog.id))
      .limit(1)
      .get()

    if (!latestActive) throw new UndoConflictError('No active review to undo for this card')
    // A member's undo reaches only their own review (#6794). The owner holds the workspace, so no
    // check applies there - including to rows written before the column existed, which are the
    // workspace's own. A row with no actor is nobody's but the workspace's, so a member is refused.
    if (payload.seat?.kind === 'actor' && latestActive.actorId !== payload.seat.actorId) {
      throw new UndoConflictError(
        "that review was not yours to undo: this card's newest review was written by another seat",
      )
    }
    if (payload.revlogId !== undefined) {
      if (latestActive.id !== payload.revlogId) {
        throw new UndoConflictError(
          'revlogId is not the latest active review of this card (stale or already undone)',
        )
      }
    } else if (latestActive.state !== snap.state) {
      throw new UndoConflictError('preReview does not match the latest active review')
    }
    if (
      snap.state !== latestActive.state ||
      snap.reps > baseline.reps ||
      snap.lapses > baseline.lapses ||
      (snap.lastReview !== null &&
        Date.parse(snap.lastReview) > Date.parse(latestActive.reviewedAt))
    ) {
      throw new ValidationError('Invalid preReview: inconsistent with the recorded review')
    }
    const targetRevlogId = latestActive.id

    const restore = {
      due: snap.due,
      stability: snap.stability,
      difficulty: snap.difficulty,
      elapsedDays: snap.elapsedDays,
      scheduledDays: snap.scheduledDays,
      reps: snap.reps,
      lapses: snap.lapses,
      state: snap.state,
      lastReview: snap.lastReview,
      learningStep: snap.learningStep,
    }
    if (seatRow) {
      tx.update(cardLearnerState).set(restore).where(eq(cardLearnerState.id, seatRow.id)).run()
    } else {
      tx.update(cards).set(restore).where(eq(cards.id, payload.cardId)).run()
    }

    const undoneCard = tx
      .select({ deckId: cards.deckId })
      .from(cards)
      .where(eq(cards.id, payload.cardId))
      .get()
    const undoneDeck = undoneCard
      ? tx
          .select({ workspaceId: decks.workspaceId })
          .from(decks)
          .where(eq(decks.id, undoneCard.deckId))
          .get()
      : undefined
    const res = tx
      .insert(revlogUndos)
      .values({
        revlogId: targetRevlogId,
        cardId: payload.cardId,
        workspaceId: undoneDeck?.workspaceId ?? null,
        // Null for the owner's undo: the workspace undid its own review, which is what a row with
        // no actor has always meant here. A member's undo names them.
        actorId: payload.seat?.kind === 'actor' ? payload.seat.actorId : null,
        undoneAt: new Date().toISOString(),
      })
      .onConflictDoNothing()
      .run()
    const revlogUndone = res.changes > 0

    const restored = tx.select().from(cards).where(eq(cards.id, payload.cardId)).limit(1).get()
    // The caller sees the schedule it just restored: the seat's, for a member, and the card's for the
    // install's own seat - which is what the card row already holds there.
    return {
      card: seatRow ? { ...restored!, ...restore } : restored!,
      revlogUndone,
      revlogId: targetRevlogId,
    }
  }, database)
}

const DAY_MS = 86_400_000

/**
 * The day a pause is read against. A pause stores the owner's calendar day; the queue has no zone of
 * its own, so it reads the day in UTC, which is at most a few hours early or late at the boundary.
 */
function todayKey(now: Date): string {
  return now.toISOString().slice(0, 10)
}

/** Options for the shared review due queue. */
export interface DueQueueOptions {
  /** Max cards returned (default 20, capped at 100 by the callers' clamps). */
  limit?: number
  /** 'normal' (default) | 'pretest' | 'cram' — core `buildSession` modes. */
  mode?: SessionMode
  /** Restrict the queue to one deck. */
  deckId?: number
  /** Instant the due-window and ordering evaluate at. */
  now?: Date
  /** Override the database handle (tests). */
  db?: LearningHubDB
  /**
   * Whose queue (#7089). Omitted means every workspace, which is what the CLI and MCP ask for because
   * they have no request to take one from; a route passes the caller's scope.
   */
  scope?: ContentScope
  /**
   * Whose queue, by seat (#6794). Omitted means the install's own schedule, which is the card's
   * columns; a route passes the caller's seat and gets the due dates and memory state that seat's
   * rows hold.
   */
  seat?: string | null
}

/**
 * THE review queue — the web session builder's candidate fetch + ordering as
 * one shared repo function (apps/web/src/server/handlers/review/route.ts is
 * canonical): unsuspended cards due within 7 days, each card's most recent
 * ACTIVE revlog entry joined with `NOT EXISTS revlog_undos` (undone reviews
 * are erased history and never drive hypercorrection), then core
 * `buildSession` ordering — confident-wrong cards first (Butler et al.
 * hypercorrection), then most-overdue first (tie: lowest id), decks
 * interleaved. Returns full card rows in session order.
 *
 * Hosts (CLI review session, MCP, web) previously re-implemented slices of
 * this; the CLI copy had no undo exclusion, so erased reviews leaked back into
 * its queue semantics.
 */
export function dueQueue(opts: DueQueueOptions = {}): (typeof cards.$inferSelect)[] {
  const database = opts.db ?? getDb()
  const now = opts.now ?? new Date()
  const limit = Math.max(1, opts.limit ?? 20)
  const seat = opts.seat ?? null
  const upperIso = new Date(now.getTime() + 7 * DAY_MS).toISOString()
  const singleSeat = seat === null ? true : installHoldsOneSeat(database)

  // Candidates: everything due or newer — buildSession filters precisely per
  // mode ('normal' keeps only cards due at `now`).
  const filters = [
    eq(cards.suspended, false),
    // A seat's due date is its own row's, and a card it has never graded is due now: the filter has
    // to be the overlay's expression, not `cards.due`, or the cards this seat has never seen are
    // filtered out before the overlay can call them new (#6794).
    seat === null ? lte(cards.due, upperIso) : seatDueAtMost({ seat, upperIso, singleSeat }),
  ]
  if (opts.deckId !== undefined) filters.push(eq(cards.deckId, opts.deckId))
  if (opts.scope) filters.push(inCurriculumWorkspace(cards.workspaceId, opts.scope.workspaceId))
  // A paused deck is out of the queue for its span (spec 10.35 CFD-002): a filter, so no card row and
  // no due date is touched, and the deck rejoins by itself the day it comes back.
  const pausedIds = pausedDeckIds(todayKey(now), database)
  if (pausedIds.length > 0) filters.push(notInArray(cards.deckId, pausedIds))
  const candidateRows = database
    .select()
    .from(cards)
    .where(and(...filters))
    .limit(1000)
    .all()
  const rows =
    seat === null
      ? candidateRows
      : overlaySeatSchedule(candidateRows, { seat, singleSeat, now, handle: database })

  // Most recent ACTIVE revlog entry per card — hypercorrection signal that
  // excludes undone reviews (append-only tombstones, ADR 0004), scoped to the
  // candidates so the cost follows the queue, not the whole review history. A
  // seat's own reviews only: another seat's last grade is not this person's lapse.
  const recentByCard = latestActiveRevlogByCard(
    rows.map((row) => row.id),
    { db: database, actorId: seat ?? undefined },
  )

  const session = buildSession({
    rows: rows.map((row) => ({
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
    mode: opts.mode ?? 'normal',
    asOf: now,
  })

  const byId = new Map(rows.map((c) => [c.id, c]))
  return session
    .map((r) => byId.get(r.id))
    .filter((c): c is typeof cards.$inferSelect => c !== undefined)
}
