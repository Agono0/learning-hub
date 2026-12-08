/**
 * Whose streak a row is (#8396).
 *
 * `streaks` was one row for the whole install: every read in the tree was
 * `select().from(streaks).limit(1)`, so on a multi-seat install one member's review day advanced
 * another member's current count, spent another member's freezes and consumed the one weekend amulet,
 * and every seat's page showed the same number. Migration 814 gave the table a nullable `learner_id`
 * and one row per seat; this module is the read and the row-creation that name a seat, so nine call
 * sites do not each invent one.
 *
 * Two answers, and neither is a fallback to the other:
 *
 *   - `null` is the install's own row: the row every install already holds, the row a one-seat
 *     install keeps, and the row the owner's session, an API key acting for the install, and the CLI,
 *     headless server and MCP hosts all name.
 *   - an actor id is that seat's own row. A member with no row of their own reads zeros, not the
 *     install's blended history (#8396).
 *
 * `streakSeatFor` settles which of the two a caller gets from the actor it acts as. The install's own
 * seat is `ownerIdentity`'s actor, or a caller with no actor at all; everyone else is a member seat.
 * That is the same test `card-learner-state` uses to decide whose schedule the `cards` columns
 * describe, so the two per-seat overlays cannot disagree about who the install's own seat is.
 */
import { eq, isNull } from 'drizzle-orm'
import { streaks } from '../schema'
import { getDb, type LearningHubDB } from '../client'
import type { Transaction } from '../transaction'
import { isInstallOwnerSeat } from './card-learner-state'

export type StreakRow = typeof streaks.$inferSelect

/**
 * The condition that holds a read to one seat's row. `null` is the install's own row, never a
 * wildcard: `eq(column, null)` compiles and matches nothing, which is the quiet way to lose the row
 * an install has been keeping its streak in since before this column existed.
 */
export function streakScope(seat: string | null) {
  return seat === null ? isNull(streaks.learnerId) : eq(streaks.learnerId, seat)
}

/** The seat a caller's activity belongs to: the install's own row for the install's seat, else theirs. */
export function streakSeatFor(
  handle: LearningHubDB | Transaction,
  actorId: string | null,
): string | null {
  // `isInstallOwnerSeat` is declared against a transaction because every caller it has holds one, and
  // a database handle answers the same two reads - the same latitude `installHoldsOneSeat` takes.
  return isInstallOwnerSeat(handle as Transaction, actorId) ? null : actorId
}

/** The seat's streak row, or null before that seat has ever been active. */
export function readStreakRow(
  seat: string | null,
  conn?: LearningHubDB | Transaction,
): StreakRow | null {
  const handle = conn ?? getDb()
  return handle.select().from(streaks).where(streakScope(seat)).all()[0] ?? null
}

/**
 * The seat's streak row, created at zero when the seat has none. Used by the surfaces that show a
 * streak, so a member's first visit reads their own zeros instead of the install's history.
 */
export function ensureStreakRow(
  seat: string | null,
  conn?: LearningHubDB | Transaction,
): StreakRow {
  const handle = conn ?? getDb()
  const existing = readStreakRow(seat, handle)
  if (existing) return existing
  handle.insert(streaks).values({ learnerId: seat }).run()
  return readStreakRow(seat, handle) as StreakRow
}
