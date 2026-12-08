/**
 * One seat's schedule for one card (#6794).
 *
 * `cards` holds the ten FSRS columns for the whole install, so two seats in one workspace share one
 * memory schedule. 778 made a review row say who graded; these are the reads and the one write that
 * make the queue per seat. The card's own columns stay the install's own schedule and keep their
 * present meaning, so every reader that has not been converted still answers what it answered before.
 */
import { and, eq, sql } from 'drizzle-orm'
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

/** The ten scheduling columns of a learner row, for overlaying on the card's own row. */
export function scheduleOf(row: LearnerScheduleRow): CardSchedule {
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
