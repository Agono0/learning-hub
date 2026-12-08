/**
 * Learning HUB — Canonical Spaced Repetition Review Engine.
 *
 * Implements the atomic review service contract shared across Web UI, Matching Games,
 * Model Context Protocol (MCP) server, and Terminal CLI.
 *
 * Features:
 * - FSRS-6 state transitions via ts-fsrs and @learning-hub/core
 * - Predicted retrievability calculation (Feature 10 / Addon 10)
 * - Safe streak tracking preserving current and best records (DEF-001)
 * - Unified XP rewards and Elo/BKT skill tree progression (DEF-005)
 * - 100% atomic synchronous transactions with rollback on failure
 */
import { eq, inArray, sql } from 'drizzle-orm'
import { DefaultScheduler, type Grade as FsrsGrade } from 'ts-fsrs'
import { type Grade, type Confidence } from '@learning-hub/core/types'
import { TZ_OFFSET_MAX, TZ_OFFSET_MIN } from '@learning-hub/core/platform-api-envelope'
import { type StreakState, recordActivity } from '@learning-hub/core/streaks'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { outcomeFrom } from '@learning-hub/core/elo'
import { cardRowToFsrs, fsrsToCardRow } from '@learning-hub/core/fsrs'
import { parseFsrsWeights } from '@learning-hub/core/fsrs-optimizer'
import { eventBus } from '@learning-hub/core/events'
import { adjustScheduledInterval } from '@learning-hub/core/deck-options/index'
import { getDb, type LearningHubDB } from './client'
import { withTransaction, type Transaction } from './transaction'
import { applySkillResponse } from './mastery-service'
import { cards, decks, revlog, streaks } from './schema'
import { awardXp } from './repos/xp'
import { effectiveDeckOptions } from './repos/deck-presets'
import {
  freshSchedule,
  isInstallOwnerSeat,
  isSingleSeatInstall,
  learnerSchedule,
  scheduleOf,
  writeLearnerSchedule,
} from './repos/card-learner-state'
import { deckFsrsConfigs, globalFsrsConfig, resolveFsrsConfig } from './repos/fsrs-config'
import { CardNotFoundError, ValidationError } from './review-errors'
import { readStreakRow, streakSeatFor } from './repos/streaks'

export { CardNotFoundError, ValidationError } from './review-errors'

/** One card grade to process (all fields optional except cardId and grade). */
export interface ReviewPayload {
  cardId: number
  grade: Grade // 1 (Again), 2 (Hard), 3 (Good), 4 (Easy)
  confidence?: Confidence // 0 (Uncertain) | 1 (Confident) - defaults to 1
  timeMs?: number // Milliseconds spent on review - defaults to 5000
  /**
   * The moment the review happened, for a caller that already knows it. No public route accepts it
   * any more (#5653): the server decides when a review happened, and the only caller left is a test
   * placing a grade on a chosen day. A value more than {@link REVIEW_TIME_MAX_AHEAD_MS} ahead of the
   * server clock, or more than {@link REVIEW_TIME_MAX_BEHIND_MS} behind it, is refused - never
   * stored, so it can never become the streak's day, a revlog id or an XP timestamp.
   */
  today?: string | Date
  /**
   * `new Date().getTimezoneOffset()` at review time (negative east of UTC, -120 for UTC+2). Recorded
   * on the revlog row so the day the learner lived is auditable (TZX-001.6), and used to bucket the
   * streak in the learner's own day (#5654). Omitted means the caller had no offset to hand: the row
   * keeps null and the streak falls back to the UTC bucket, the same fallback `livedDayKey` uses.
   */
  zoneOffsetMinutes?: number
  /**
   * The seat this review belongs to (#6794). Recorded on the revlog row, so a review written by a
   * member is attributable to them and the owner's own history stays readable beside it. Omitted
   * means the caller has no seat to name - a script, a test - and the row stays unattributable
   * rather than being credited to whoever happens to be first.
   *
   * This does not make the queue per seat: `cards` holds `due`, `state` and `reps`, so the grade
   * moves the schedule for everyone in the workspace until the per-learner state row lands.
   */
  actorId?: string | null
  desiredRetention?: number // Override deck/user setting (0.9)
  fsrsWeights?: readonly number[] | null // Override deck/user FSRS-6 weights
}

/** Full outcome of one review: card before/after, revlog row, streak, XP, Elo. */
export interface ReviewResult {
  card: typeof cards.$inferSelect
  preReview: typeof cards.$inferSelect
  revlog: typeof revlog.$inferSelect
  streak: StreakState
  xpEarned: number
  elo?: {
    skillId: number
    ratingBefore: number
    ratingAfter: number
    outcome: number
  } | null
  newElo?: number
  retrievability?: number | null
}

/** Optional overrides for review execution (test-db injection, fixed clock). */
export interface ReviewOptions {
  db?: LearningHubDB
  now?: Date
  /**
   * Runs INSIDE the same atomic transaction, after every review row is
   * applied and before commit. A settlement whose rewards depend on the
   * review outcome uses this hook so grades, rewards and dependent state
   * commit or roll back together. A throw here aborts the whole batch.
   */
  afterReviews?: (tx: Transaction, results: ReviewResult[]) => void
}

/**
 * The code for a refusal a member screen has to explain in the reader's own language. The reasons are
 * the ones the workspace decisions already return; the text is matched exactly and never rewritten
 * here, so the message every existing caller sees stays byte for byte the same. A reason outside this
 * list gets no code, which is the behaviour every other ValidationError still has.
 */
export function refusalCodeFor(reason: string): string | undefined {
  if (reason === 'this is the last owner; transfer ownership first') return 'last_owner'
  if (reason === 'this is the last owner; transfer ownership first, then remove')
    return 'last_owner'
  if (
    reason ===
    'this is the last owner; transfer ownership to another member first (ownership panel), then change the role'
  )
    return 'last_owner'
  if (reason === 'this is the last admin; another admin must stay to restore access')
    return 'last_admin'
  if (reason === 'you are the last admin; make someone else an admin before you step down')
    return 'last_admin'
  if (
    reason ===
    'you are the last admin; make another member an admin first, then lower your own role. You cannot undo this yourself.'
  )
    return 'last_admin'
  if (reason === 'the owner cannot be removed; transfer ownership first') return 'owner_removal'
  return undefined
}

const DAY_MS = 86_400_000

/**
 * How far a caller-supplied review time may sit ahead of the server clock (#5653).
 *
 * The server decides when a review happened. `ReviewPayload.today` survives only as the seam a test
 * uses to place a review on a chosen day - no public route builds it (apps/server routes/review.ts
 * and the web POST /api/review both dropped it). A value a client could invent must never become a
 * boundary: a review dated 2099 froze `streaks.last_active_date` until then, minted a ~4e12 revlog
 * id that poisoned the league cursor, and stamped XP into a future day.
 *
 * AHEAD is the clock skew a real client can have. BEHIND is the offline queue's own expiry
 * (`MAX_QUEUE_AGE_MS` in apps/web/src/lib/offline-queue.ts, 7 days), so a queued grade the queue
 * would still replay is still accepted.
 */
export const REVIEW_TIME_MAX_AHEAD_MS = 5 * 60_000
export const REVIEW_TIME_MAX_BEHIND_MS = 7 * DAY_MS

/**
 * Update one seat's streak row inside an active transaction (DEF-001 fix: safely preserve the
 * existing current and best streaks). Reads that seat's row, applies core's `recordActivity` for
 * `activityAt`, then updates it - or inserts one for the seat when it has none - and returns the
 * resulting StreakState. Shared by the review engine and the route adapters that already hold a tx.
 *
 * `seat` is the actor the activity came from, and it is never taken from the request (#8396): the
 * row it lands in is the install's own for the install's seat and the seat's own otherwise, so one
 * member's review day cannot advance another member's run, spend their freezes or consume the one
 * weekend amulet. A caller that passes nothing writes the install's row, which is what the CLI, the
 * headless server and MCP mean by "record activity".
 *
 * `offsetMinutes` is required on purpose (#5654): it used to default to 0, so every caller bucketed
 * by the UTC day whatever the learner's clock said - a Cairo (UTC+2) review at 01:30 local counted on
 * the previous day. A caller that genuinely means the UTC bucket passes 0 and says so; one that has
 * the client's offset passes it.
 *
 * `now` is the wall clock the row is stamped with. `activityAt` is when the activity happened, for
 * the one caller that names a day other than this instant (a habit checked in for yesterday); it
 * defaults to `now`.
 */
export function updateStreakInTx(
  tx: Transaction,
  now: Date,
  offsetMinutes: number,
  activityAt: Date = now,
  seat: string | null = null,
): StreakState {
  const rowSeat = streakSeatFor(tx, seat)
  const streakRow = readStreakRow(rowSeat, tx)
  const initialStreak: StreakState = {
    current: streakRow?.current ?? 0,
    best: streakRow?.best ?? 0,
    lastActiveDate: streakRow?.lastActiveDate ?? null,
    freezes: streakRow?.freezes ?? 2,
    weekendAmulet: Boolean(streakRow?.weekendAmulet),
  }
  const nextStreak = recordActivity(initialStreak, activityAt, offsetMinutes)
  const streakValues = {
    current: nextStreak.current,
    best: nextStreak.best,
    lastActiveDate: nextStreak.lastActiveDate,
    freezes: nextStreak.freezes,
    weekendAmulet: nextStreak.weekendAmulet,
    updatedAt: now.toISOString(),
  }
  if (streakRow) {
    tx.update(streaks).set(streakValues).where(eq(streaks.id, streakRow.id)).run()
  } else {
    tx.insert(streaks).values({ ...streakValues, learnerId: rowSeat }).run()
  }
  return nextStreak
}

/** Cache schedulers by (desiredRetention, weights). */
const schedulerCache = new Map<string, Promise<DefaultScheduler<'FSRS-6'>>>()

function schedulerKey(desiredRetention: number, weights?: readonly number[] | null): string {
  const clamped = Math.max(0.5, Math.min(0.97, desiredRetention))
  const wKey =
    weights && weights.length > 0 ? weights.map((n) => n.toFixed(4)).join(',') : 'default'
  return `${clamped.toFixed(3)}:${wKey}`
}

/**
 * Get (and cache) the FSRS-6 scheduler for a desired retention (0.5–0.97) and
 * optional 21-parameter weight vector.
 */
export async function getScheduler(
  desiredRetention: number,
  weights?: readonly number[] | null,
): Promise<DefaultScheduler<'FSRS-6'>> {
  const clamped = Math.max(0.5, Math.min(0.97, desiredRetention))
  let validWeights: number[] | undefined
  if (weights && weights.length > 0) {
    try {
      validWeights = parseFsrsWeights(weights)
    } catch {
      validWeights = undefined
    }
  }
  const key = schedulerKey(clamped, validWeights)
  let cached = schedulerCache.get(key)
  if (!cached) {
    cached = DefaultScheduler({
      version: 'FSRS-6',
      desiredRetention: clamped,
      weights: validWeights,
      enableShortTerm: true,
    })
    schedulerCache.set(key, cached)
  }
  return cached
}

/**
 * Executes a single card review grading inside an active transaction.
 */
function executeReviewInTx(
  tx: Transaction,
  payload: ReviewPayload,
  sched: DefaultScheduler<'FSRS-6'>,
  now: Date,
): ReviewResult {
  const confidence: Confidence = payload.confidence === 0 ? 0 : 1
  const timeMs = typeof payload.timeMs === 'number' && payload.timeMs >= 0 ? payload.timeMs : 5000
  const zoneOffset = payload.zoneOffsetMinutes ?? 0

  // a. Load Card
  const card = tx.select().from(cards).where(eq(cards.id, payload.cardId)).get()
  if (!card) {
    throw new CardNotFoundError(payload.cardId)
  }
  // a2. The seat's own schedule (#6794). The card's ten columns are the install's own schedule: a
  // seat that has graded this card has a row of its own, and the scheduler runs on that row rather
  // than on the blended one. A seat with no row yet starts from the card's state on an install that
  // holds one seat, where that state is their own history, and from a new card otherwise.
  const seat = payload.actorId ?? null
  const seatRow = seat === null ? null : learnerSchedule(tx, card.id, seat)
  const base =
    seatRow !== null
      ? { ...card, ...scheduleOf(seatRow) }
      : seat !== null && !isSingleSeatInstall(tx)
        ? { ...card, ...freshSchedule(now) }
        : card
  const preReview = { ...base }

  // b. Compute next FSRS state
  const input = cardRowToFsrs(base)
  const { card: nextFsrs } = sched.review({
    card: input,
    grade: payload.grade as FsrsGrade,
    now,
  })

  const elapsedDays = base.lastReview
    ? Math.max(0, Math.round((now.getTime() - Date.parse(base.lastReview)) / DAY_MS))
    : 0

  // c. Compute predicted retrievability (Feature 10 / Addon 10)
  const retrievability =
    base.state !== 0 && base.stability > 0
      ? Math.round(
          sched.model.forgettingCurve(
            { stability: base.stability, difficulty: base.difficulty },
            Math.max(0, elapsedDays),
          ) * 10000,
        ) / 10000
      : null

  const patch = fsrsToCardRow(nextFsrs)

  // Deck options (spec 10, 95 and 113): clamp the interval to the deck's maximum and move a
  // review date off an easy weekday inside its slack. Only scheduledDays and due change; stability
  // and difficulty keep the values FSRS computed, so the optimizer's input is not distorted.
  // A deck attached to a preset schedules by the preset, so a reset that re-points it also changes
  // what the next review does (RSD-001.1). A detached deck keeps its own columns.
  const deckRow = tx.select().from(decks).where(eq(decks.id, card.deckId)).get()
  if (deckRow) {
    const effective = effectiveDeckOptions(deckRow, tx)
    const adjusted = adjustScheduledInterval(
      {
        maxIntervalDays: effective.maxIntervalDays,
        easyWeekdays: effective.easyWeekdays,
      },
      patch,
      now.toISOString(),
    )
    patch.scheduledDays = adjusted.scheduledDays
    patch.due = adjusted.due
  }

  // d. The seat's own row, and the card's columns only when this seat is the install's own (#6794).
  // The card's columns are the install's schedule, so a member's grade must not move them - that is
  // the shared queue this row removes - while the owner's grade still must, because every reader
  // that has not been converted to the seat's row yet reads them.
  let updatedCard = { ...card, ...patch, elapsedDays }
  if (isInstallOwnerSeat(tx, seat)) {
    const [row] = tx
      .update(cards)
      .set({ ...patch, elapsedDays })
      .where(eq(cards.id, card.id))
      .returning()
      .all()
    updatedCard = row!
  }
  if (seat !== null) {
    writeLearnerSchedule(tx, card.id, seat, {
      due: patch.due,
      stability: patch.stability,
      difficulty: patch.difficulty,
      scheduledDays: patch.scheduledDays,
      reps: patch.reps,
      lapses: patch.lapses,
      state: patch.state,
      lastReview: patch.lastReview,
      learningStep: patch.learningStep,
      elapsedDays,
    })
  }

  // e. Insert revlog entry with collision-safe epoch ms
  let revlogId = now.getTime()
  const collision = tx.select({ id: revlog.id }).from(revlog).where(eq(revlog.id, revlogId)).get()
  if (collision) {
    const maxRow = tx
      .select({ maxId: sql<number>`max(id)` })
      .from(revlog)
      .get()
    revlogId = Math.max(revlogId + 1, (maxRow?.maxId ?? revlogId) + 1)
  }

  const cardDeck = tx
    .select({ workspaceId: decks.workspaceId })
    .from(decks)
    .where(eq(decks.id, card.deckId))
    .get()

  const revlogValues = {
    id: revlogId,
    cardId: card.id,
    workspaceId: cardDeck?.workspaceId ?? null,
    actorId: payload.actorId ?? null,
    rating: payload.grade,
    state: card.state, // Pre-review state (Anki specification)
    elapsedDays,
    scheduledDays: patch.scheduledDays,
    timeMs,
    confidence,
    retrievability,
    reviewedAt: now.toISOString(),
    zoneOffsetMinutes:
      typeof payload.zoneOffsetMinutes === 'number' && Number.isFinite(payload.zoneOffsetMinutes)
        ? Math.trunc(payload.zoneOffsetMinutes)
        : null,
  }
  const [revlogEntry] = tx.insert(revlog).values(revlogValues).returning().all()

  // f. Award XP (append-only) — via the canonical awardXp path (rule 7);
  //    composite amount: review base + confident-correct recall bonus.
  const xpAmount =
    XP_REWARDS.review + (payload.grade >= 3 && confidence === 1 ? XP_REWARDS.reviewRecall : 0)
  awardXp(tx, {
    source: 'review',
    amount: xpAmount,
    meta: { cardId: card.id, grade: payload.grade, confidence },
    atMs: now.getTime(),
  })

  // g. Update Streak (DEF-001 fix, shared helper). The learner's offset buckets the day (#5654); a
  // caller that sent none is on UTC as far as this row knows, which is what the revlog row records.
  const nextStreak = updateStreakInTx(tx, now, zoneOffset, now, seat)

  // h. Elo & Mastery updates (if card linked to curriculum skillId)
  let eloResult = null
  if (card.skillId) {
    const outcome = outcomeFrom(payload.grade, confidence)
    const isCorrect = payload.grade >= 3
    // Rule 7: routed through the ONE canonical mastery path (mastery-service.ts).
    // The review path passes the card's FSRS reps as the Elo K-decay attempt
    // count — exam submit keeps mastery-attempts semantics (documented there).
    const applied = applySkillResponse(tx, {
      skillId: card.skillId,
      outcome,
      correct: isCorrect,
      learnerAttempts: base.reps,
      atMs: now.getTime(),
      // The row this grades belongs to the deck's workspace, the same one the revlog row above
      // carries: a mastery row written with no workspace is invisible to every scoped read (#7072).
      workspaceId: cardDeck?.workspaceId ?? null,
      // And it belongs to the seat that graded, which is the actor the revlog row above records
      // (#7072). A caller with no seat - the CLI, a script - keeps the blended row, which is the row
      // a one-seat install reads as its own.
      learnerId: seat,
    })

    eloResult = {
      skillId: card.skillId,
      ratingBefore: applied.ratingBefore,
      ratingAfter: applied.ratingAfter,
      outcome,
    }
  }

  return {
    card: updatedCard!,
    preReview,
    revlog: revlogEntry!,
    streak: nextStreak,
    xpEarned: xpAmount,
    elo: eloResult,
    newElo: eloResult?.ratingAfter,
    retrievability,
  }
}

/**
 * Execute multiple card reviews atomically in a single SQLite transaction.
 * Schedulers and settings are resolved asynchronously prior to opening the transaction.
 */
export async function executeBatchReview(
  payloads: ReviewPayload[],
  opts?: ReviewOptions,
): Promise<ReviewResult[]> {
  if (!Array.isArray(payloads) || payloads.length === 0) {
    return []
  }

  const database = opts?.db ?? getDb()

  // 1. Validate payloads. Two of these are the boundary rule the whole batch rests on (#5653,
  // #5654): the server owns the clock, and an offset it cannot place is refused rather than stored.
  const serverNow = opts?.now ?? new Date()
  for (const payload of payloads) {
    if (!payload.cardId || typeof payload.cardId !== 'number') {
      throw new ValidationError('Invalid cardId: must be a positive integer')
    }
    if (![1, 2, 3, 4].includes(payload.grade)) {
      throw new ValidationError('Invalid grade: must be 1, 2, 3, or 4')
    }
    if (payload.today !== undefined) {
      const at = payload.today instanceof Date ? payload.today : new Date(payload.today)
      if (Number.isNaN(at.getTime())) {
        throw new ValidationError('Invalid review time: today is not a date', 'review_time_invalid')
      }
      const aheadMs = at.getTime() - serverNow.getTime()
      if (aheadMs > REVIEW_TIME_MAX_AHEAD_MS || aheadMs < -REVIEW_TIME_MAX_BEHIND_MS) {
        throw new ValidationError(
          'Review time is outside the window the server accepts',
          'review_time_out_of_range',
        )
      }
    }
    if (
      payload.zoneOffsetMinutes !== undefined &&
      !(
        Number.isInteger(payload.zoneOffsetMinutes) &&
        payload.zoneOffsetMinutes >= TZ_OFFSET_MIN &&
        payload.zoneOffsetMinutes <= TZ_OFFSET_MAX
      )
    ) {
      throw new ValidationError(
        'Invalid tzOffset: must be minutes of Date#getTimezoneOffset() in a real zone',
        'tz_offset_out_of_range',
      )
    }
  }

  // 2. Pre-transaction Async Preparation: resolve deck + global retention & weights
  // One owner for the resolution (repos/fsrs-config): the arena's previews read the same function,
  // so a preview and the settlement that follows it cannot disagree about retention or weights.
  const globalConfig = globalFsrsConfig({ db: database })

  const uniqueCardIds = [...new Set(payloads.map((p) => p.cardId))]
  const cardDeckRows =
    uniqueCardIds.length > 0
      ? database
          .select({ id: cards.id, deckId: cards.deckId })
          .from(cards)
          .where(inArray(cards.id, uniqueCardIds))
          .all()
      : []
  const deckByCard = new Map<number, number>(cardDeckRows.map((r) => [r.id, r.deckId]))

  const uniqueDeckIds = [...new Set(cardDeckRows.map((r) => r.deckId))]
  const deckConfig = deckFsrsConfigs(uniqueDeckIds, { db: database })

  const schedulers = new Map<string, DefaultScheduler<'FSRS-6'>>()
  const payloadKeys: string[] = []
  for (const payload of payloads) {
    const deckId = deckByCard.get(payload.cardId)
    const { desiredRetention: ret, fsrsWeights: weights } = resolveFsrsConfig(
      deckId,
      deckConfig,
      globalConfig,
      { desiredRetention: payload.desiredRetention, fsrsWeights: payload.fsrsWeights },
    )
    const key = schedulerKey(ret, weights)
    payloadKeys.push(key)
    if (!schedulers.has(key)) {
      schedulers.set(key, await getScheduler(ret, weights))
    }
  }

  // Streak state before the batch — used to publish streak events (updated /
  // broken) after the commit. A break is any decrease of `current`.
  const prevStreak = readStreakRow(streakSeatFor(database, payloads[0]?.actorId ?? null), database)

  // 3. Synchronous Atomic Transaction Execution
  const results = withTransaction((tx) => {
    const results: ReviewResult[] = []
    for (let i = 0; i < payloads.length; i++) {
      const payload = payloads[i]!
      const sched = schedulers.get(payloadKeys[i]!)!
      // The payload's own time wins when it carries one: in a batch that replays grades made at
      // different moments, each row keeps the moment it names. `opts.now` is the fixed clock a test
      // hands the whole run, and the default is the server's clock now.
      const now = payload.today
        ? typeof payload.today === 'string'
          ? new Date(payload.today)
          : payload.today
        : (opts?.now ?? new Date())
      results.push(executeReviewInTx(tx, payload, sched, now))
    }
    opts?.afterReviews?.(tx, results)
    return results
  }, database)

  // 4. Publish platform events — AFTER the commit, so listeners observe
  // durable state (results[i] corresponds to payloads[i]).
  for (let i = 0; i < results.length; i++) {
    eventBus.emit('review.completed', {
      cardId: results[i]!.card.id,
      grade: payloads[i]!.grade,
      xpEarned: results[i]!.xpEarned,
    })
  }

  // Streak facts. Each result carries the streak as it stood after that review, so the committed row
  // state is the LAST result, not the first (#5655): a batch whose items cross a day boundary used to
  // publish the stale snapshot the batch started from.
  const streakNow = results[results.length - 1]!.streak
  if (prevStreak && streakNow.current < prevStreak.current) {
    eventBus.emit('streak.broken', {})
  } else if (
    !prevStreak ||
    streakNow.current !== prevStreak.current ||
    streakNow.best !== prevStreak.best
  ) {
    eventBus.emit('streak.updated', { current: streakNow.current, best: streakNow.best })
  }

  eventBus.emit('review.batch.completed', { count: results.length })

  return results
}

/**
 * Executes a card review grading atomically inside a single SQLite transaction.
 */
export async function executeReview(
  payload: ReviewPayload,
  opts?: ReviewOptions,
): Promise<ReviewResult> {
  const [result] = await executeBatchReview([payload], opts)
  return result!
}
