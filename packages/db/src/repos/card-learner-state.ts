/**
 * One seat's schedule for one card (#6794).
 *
 * `cards` holds the ten FSRS columns for the whole install, so two seats in one workspace share one
 * memory schedule. 778 made a review row say who graded; these are the reads and the one write that
 * make the queue per seat. The card's own columns stay the install's own schedule and keep their
 * present meaning, so every reader that has not been converted still answers what it answered before.
 */
import { and, eq, inArray, sql, type SQL } from 'drizzle-orm'
import type { LearningHubDB } from '../client'
import type { Transaction } from '../transaction'
import { cardLearnerState, cards, ownerIdentity, workspaceMembers } from '../schema'

/** The ten scheduling columns, which `cards` and `card_learner_state` carry identically. */
export type CardSchedule = Pick<
  typeof cards.$inferSelect,
  | 'due'
  | 'stability'
  | 'difficulty'
  | 'elapsedDays'
  | 'scheduledDays'
  | 'reps'
  | 'lapses'
  | 'state'
  | 'lastReview'
  | 'learningStep'
>

export type LearnerScheduleRow = typeof cardLearnerState.$inferSelect

/** The seat's own schedule for a card, or null when this seat has never graded it. */
export function learnerSchedule(
  tx: Transaction,
  cardId: number,
  learnerId: string,
): LearnerScheduleRow | null {
  return (
    tx
      .select()
      .from(cardLearnerState)
      .where(
        and(
          eq(cardLearnerState.cardId, cardId),
          eq(cardLearnerState.learnerId, learnerId),
        ),
      )
      .get() ?? null
  )
}

/**
 * A schedule for a card nobody has graded, at `now`.
 *
 * This is what a seat's first row starts from on an install with more than one seat: the blended
 * value on the card is nobody's memory, so the honest starting point is "we know nothing about this
 * person's recall of this card".
 */
export function freshSchedule(now: Date): CardSchedule {
  return {
    due: now.toISOString(),
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
    reps: 0,
    lapses: 0,
    state: 0,
    lastReview: null,
    learningStep: 0,
  }
}

/**
 * Does this install hold at most one seat?
 *
 * The question the seed rule turns on: on an install with one seat the card's scheduling columns are
 * that person's own history, so their first row copies them; on an install with more than one they
 * are a blend, so the row starts fresh. An install with no workspace row at all counts as one seat,
 * which is what a single-device install is.
 */
export function isSingleSeatInstall(tx: Transaction): boolean {
  const row = tx
    .select({ seats: sql<number>`count(*)` })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.state, 'active'))
    .get()
  return Number(row?.seats ?? 0) <= 1
}

/**
 * Is this actor the install's own seat - the one the `cards` columns describe?
 *
 * A caller with no seat at all (a script, the CLI, a test) is the install acting as itself, which is
 * why a null actor answers true. Everything that keeps the card's columns current hangs off this.
 */
export function isInstallOwnerSeat(tx: Transaction, actorId: string | null): boolean {
  if (actorId === null) return true
  const owner = tx.select({ actorId: ownerIdentity.actorId }).from(ownerIdentity).get()
  return owner?.actorId === actorId
}

/**
 * The ten scheduling columns of a row that carries them - a seat's row, or a card.
 *
 * Both tables carry them under the same names, so this reads either: the write path uses it to take
 * a seat's current schedule, and `writeSeatBury` uses it to seed a seat's first row from the card.
 */
export function scheduleOf(row: CardSchedule): CardSchedule {
  return {
    due: row.due,
    stability: row.stability,
    difficulty: row.difficulty,
    elapsedDays: row.elapsedDays,
    scheduledDays: row.scheduledDays,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    lastReview: row.lastReview,
    learningStep: row.learningStep,
  }
}

/** Write the seat's schedule for a card, creating the row on first grade. */
export function writeLearnerSchedule(
  tx: Transaction,
  cardId: number,
  learnerId: string,
  values: CardSchedule,
): void {
  tx.insert(cardLearnerState)
    .values({ cardId, learnerId, ...values })
    .onConflictDoUpdate({
      target: [cardLearnerState.cardId, cardLearnerState.learnerId],
      set: { ...values },
    })
    .run()
}

/**
 * Record one seat's bury for a card, creating the seat's row if this is the first thing it holds.
 *
 * Burying is per learner, so the card browser's bury action writes here for the seat that ran it and
 * leaves `cards.bury_until` to the install - the same split the grade path makes. A seat with no row
 * yet starts from the schedule it already had: the card's own columns on an install with one seat,
 * a fresh schedule on an install with more.
 */
export function writeSeatBury(
  handle: LearningHubDB,
  opts: { cardId: number; seat: string; buryUntil: string | null; now?: Date },
): void {
  const existing = handle
    .select({ id: cardLearnerState.id })
    .from(cardLearnerState)
    .where(
      and(
        eq(cardLearnerState.cardId, opts.cardId),
        eq(cardLearnerState.learnerId, opts.seat),
      ),
    )
    .get()
  if (existing) {
    handle
      .update(cardLearnerState)
      .set({ buryUntil: opts.buryUntil })
      .where(eq(cardLearnerState.id, existing.id))
      .run()
    return
  }
  const card = handle.select().from(cards).where(eq(cards.id, opts.cardId)).get()
  if (!card) return
  const base = installHoldsOneSeat(handle) ? scheduleOf(card) : freshSchedule(opts.now ?? new Date())
  handle
    .insert(cardLearnerState)
    .values({ cardId: opts.cardId, learnerId: opts.seat, ...base, buryUntil: opts.buryUntil })
    .onConflictDoUpdate({
      target: [cardLearnerState.cardId, cardLearnerState.learnerId],
      set: { buryUntil: opts.buryUntil },
    })
    .run()
}

/** SQLite bounds bound variables per statement; the queue caps its candidates at 1000, so chunk below that. */
const ID_CHUNK = 500

/** The seat's schedules for a set of cards, keyed by card id: one query per chunk, not one per card. */
export function learnerSchedules(
  handle: LearningHubDB,
  cardIds: readonly number[],
  learnerId: string,
): Map<number, LearnerScheduleRow> {
  const out = new Map<number, LearnerScheduleRow>()
  const unique = [...new Set(cardIds)]
  for (let i = 0; i < unique.length; i += ID_CHUNK) {
    const chunk = unique.slice(i, i + ID_CHUNK)
    const rows = handle
      .select()
      .from(cardLearnerState)
      .where(
        and(
          inArray(cardLearnerState.cardId, chunk),
          eq(cardLearnerState.learnerId, learnerId),
        ),
      )
      .all()
    for (const row of rows) out.set(row.cardId, row)
  }
  return out
}

/**
 * The read-side twin of `isSingleSeatInstall`: the same question against a database handle instead of
 * a transaction, because the reads run outside `withTransaction` and a transaction type is not a
 * database type. Two bodies, one rule - and the rule is the one the seed depends on.
 */
export function installHoldsOneSeat(handle: LearningHubDB | Transaction): boolean {
  const row = handle
    .select({ seats: sql<number>`count(*)` })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.state, 'active'))
    .get()
  return Number(row?.seats ?? 0) <= 1
}

/**
 * The `where` condition a seat's queue filters on, in SQL.
 *
 * This is the half of the overlay that cannot happen after the query. `cards.due` is the install's
 * schedule; a member's own due date lives in their row, and a card they have never graded is due
 * now. Filtering on `cards.due` and overlaying afterwards would drop exactly those unseen cards - a
 * card the owner scheduled months out never reaches the overlay that would have called it new - and
 * the queue would look plausible and be short. So the same expression decides the filter here and
 * the values the row carries once the overlay runs.
 *
 * A correlated subquery rather than a join because both callers already have a `cards` select they
 * do not want to reshape; `card_learner_state_uq` is the index it seeks.
 */
export function seatDueAtMost(opts: {
  seat: string
  upperIso: string
  singleSeat: boolean
}): SQL {
  const fallback = opts.singleSeat ? sql`${cards.due}` : sql`${opts.upperIso}`
  return sql`(CASE WHEN EXISTS (
      SELECT 1 FROM card_learner_state s
      WHERE s.card_id = ${cards.id} AND s.learner_id = ${opts.seat}
    ) THEN (
      SELECT s.due FROM card_learner_state s
      WHERE s.card_id = ${cards.id} AND s.learner_id = ${opts.seat}
    ) ELSE ${fallback} END) <= ${opts.upperIso}`
}

/**
 * The card rows with the seat's schedule in them.
 *
 * A seat with a row reads it. A seat without one reads the card on an install with one seat, because
 * there the card is that person's history; on an install with more it reads a fresh schedule, because
 * a blend of everyone's reviews is nobody's memory. `suspended` stays the card's: a card pulled from
 * study is a content decision, not a memory state.
 */
export function overlaySeatSchedule<T extends { id: number }>(
  rows: readonly T[],
  opts: { seat: string; singleSeat: boolean; now: Date; handle: LearningHubDB },
): T[] {
  if (rows.length === 0) return rows as T[]
  const byCard = learnerSchedules(
    opts.handle,
    rows.map((row) => row.id),
    opts.seat,
  )
  const fresh = freshSchedule(opts.now)
  return rows.map((row) => {
    const seatRow = byCard.get(row.id)
    if (seatRow) return { ...row, ...scheduleOf(seatRow), buryUntil: seatRow.buryUntil } as T
    if (opts.singleSeat) return row
    return { ...row, ...fresh, buryUntil: null } as T
  })
}
