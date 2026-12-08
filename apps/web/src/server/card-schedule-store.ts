/**
 * Reads and writes the scheduling columns of one card for the schedule actions (spec 10.68, 10.51).
 * Only the ten scheduling fields are ever written: content, tags, deck, suspended and bury date are
 * not in the update, so an action cannot reach them. The write is a compare-and-set on the fields
 * the plan was made from, so two tabs acting on the same card cannot both win.
 *
 * Whose schedule (#6794). `cards` carries the install's ten columns, and a seat that has graded a
 * card has a row of its own in `card_learner_state`. Which row a plan is made from, and which row a
 * confirmed action lands in, therefore depends on the seat:
 *
 *   - the seat has a row: the plan runs on that row and the write lands back in it;
 *   - the seat is the install's own, or the install holds one seat: `cards` is the schedule, so the
 *     plan runs on it. The install's own seat always has one - the card's columns are the install's
 *     own schedule - and on an install with one seat they are that person's history too;
 *   - a member seat with no row on an install with more than one seat: the card's columns are a
 *     blend of everyone's reviews, which is nobody's memory, so the plan runs on a fresh schedule.
 *     Every action refuses in that state today - a card this seat has never graded has nothing to
 *     forget and no due date of its own to replace - and the compare below keeps that true for a
 *     plan added later instead of letting the blend be read as this seat's own memory.
 *
 * The one seam left is the read side: the queue and the card browser treat a no-row card as fresh
 * for every seat, the install's own included (#8047). The two agree for every card the owner has
 * graded since #8028, because the grade path writes both rows. Where they differ is a card the
 * owner has never graded, and there this file keeps the install's existing capability - an owner can
 * still forget a card - rather than refusing an action that worked before the seat rows existed.
 *
 * The install's own seat writes `cards` as it always did and also keeps its own row current, the
 * split the grade path makes (#8028): every reader that has not been converted reads `cards`, and
 * the converted ones read the seat's row.
 */
import { eq } from 'drizzle-orm'
import {
  sameSchedule,
  type ScheduleFields,
  scheduleFieldsOf,
} from '@learning-hub/core/cards/schedule-actions'
import {
  freshSchedule,
  isInstallOwnerSeat,
  isSingleSeatInstall,
  learnerSchedule,
  writeLearnerSchedule,
} from '@learning-hub/db/repos/card-learner-state'
import { cards } from '@learning-hub/db/schema/01-content'
import { withTransaction } from '@learning-hub/db/transaction'

/** The row a plan's `before` snapshot came from, and so the row the write has to compare against. */
export type ScheduleBaseline = 'seat' | 'card' | 'fresh'

export interface ScheduleCardRow {
  id: number
  deckId: number
  fields: ScheduleFields
  /**
   * Which row `fields` was read from. The write checks that same row: comparing a member's plan
   * against the card's columns would refuse every action they take, because the columns are not what
   * their plan was computed over.
   */
  baseline: ScheduleBaseline
}

/**
 * The caller's own schedule for a card, and the row it came from. `seat` is `seatActor(principal)`:
 * the owner's session, a member's session and an API key all name the seat they act as.
 */
export function readScheduleCard(
  cardId: number,
  opts: { seat?: string | null; now?: Date } = {},
): ScheduleCardRow | null {
  const seat = opts.seat ?? null
  const now = opts.now ?? new Date()
  // One transaction, so the seat count, the seat's row and the card's columns come from one
  // snapshot: read separately, a member joining between two reads would turn a card this seat has
  // never graded into one it has.
  return withTransaction((tx) => {
    const [row] = tx.select().from(cards).where(eq(cards.id, cardId)).limit(1).all()
    if (!row) return null
    const seatRow = seat === null ? null : learnerSchedule(tx, cardId, seat)
    if (seatRow) {
      return {
        id: row.id,
        deckId: row.deckId,
        fields: scheduleFieldsOf(seatRow),
        baseline: 'seat' as const,
      }
    }
    // No row. The install's own seat still has a schedule - the card's columns are it - and on an
    // install that holds one seat the columns are the only seat's history. It is a member on a
    // shared install whose schedule does not exist yet.
    if (seat === null || isInstallOwnerSeat(tx, seat) || isSingleSeatInstall(tx)) {
      return {
        id: row.id,
        deckId: row.deckId,
        fields: scheduleFieldsOf(row),
        baseline: 'card' as const,
      }
    }
    return {
      id: row.id,
      deckId: row.deckId,
      fields: scheduleFieldsOf(freshSchedule(now)),
      baseline: 'fresh' as const,
    }
  })
}

/**
 * Write `next` only if the row the plan was made from still holds `expected`. Returns false when it
 * changed under us. One transaction: the read and the write cannot be separated by another writer on
 * this database.
 */
export function writeScheduleIf(
  cardId: number,
  expected: ScheduleFields,
  next: ScheduleFields,
  opts: { seat?: string | null; baseline: ScheduleBaseline },
): boolean {
  const seat = opts.seat ?? null
  return withTransaction((tx) => {
    const [row] = tx.select().from(cards).where(eq(cards.id, cardId)).limit(1).all()
    if (!row) return false
    if (opts.baseline === 'fresh') {
      // The plan was made from a fresh schedule because this seat had no row. The only way that
      // state can move is another write creating the row, so the row's absence is the check.
      if (seat === null || learnerSchedule(tx, cardId, seat) !== null) return false
    } else if (opts.baseline === 'seat') {
      const seatRow = seat === null ? null : learnerSchedule(tx, cardId, seat)
      if (seatRow === null) return false
      if (!sameSchedule(scheduleFieldsOf(seatRow), expected)) return false
    } else if (!sameSchedule(scheduleFieldsOf(row), expected)) {
      return false
    }
    // The card's columns are the install's schedule, so only the install's own seat moves them. A
    // member's action that wrote here would move every other seat's queue, which is the shared
    // schedule the seat's own row exists to remove.
    if (isInstallOwnerSeat(tx, seat)) {
      tx.update(cards)
        .set({
          state: next.state,
          due: next.due,
          stability: next.stability,
          difficulty: next.difficulty,
          elapsedDays: next.elapsedDays,
          scheduledDays: next.scheduledDays,
          reps: next.reps,
          lapses: next.lapses,
          lastReview: next.lastReview,
          learningStep: next.learningStep,
        })
        .where(eq(cards.id, cardId))
        .run()
    }
    // The seat's row is where a member's action lands, and where the owner's own row stays current
    // with the card. A seat with no row yet gets one, keyed by `(card_id, learner_id)` - the row an
    // action lands in that exists nowhere else.
    if (seat !== null) writeLearnerSchedule(tx, cardId, seat, next)
    return true
  })
}
