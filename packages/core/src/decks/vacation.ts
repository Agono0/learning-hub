/**
 * Vacation mode (spec 10.48, VAC-001 to VAC-003): one switch pauses every deck until a stated day,
 * using the same per-deck pause (10.35) rather than a second mechanism.
 *
 * Three rules decide what the switch touches:
 * - a deck that is not paused is paused until the return day;
 * - a deck already paused to a later day keeps that later day, because a holiday never shortens a
 *   break the learner already chose;
 * - a deck created during the vacation is not paused, because the pause is a snapshot of what
 *   existed when the switch was taken.
 *
 * The rules are pure; the rows live in `@learning-hub/db` (`vacations`) and the routes in
 * `apps/web/src/server/handlers/vacation`.
 */
import { planPause, type PauseRefusal } from './pause'

/** One deck's pause as the vacation sees it. */
export interface DeckPauseState {
  deckId: number
  pausedUntil: string | null
}

export interface VacationPlan {
  /** The day every covered deck comes back. */
  returnDate: string
  /** The decks this vacation pauses, and the day it sets. */
  pauses: { deckId: number; until: string }[]
  /** The decks left alone because their own pause runs longer. */
  kept: { deckId: number; until: string }[]
}

export type VacationResult = { ok: true; plan: VacationPlan } | { ok: false; refusal: PauseRefusal }

function later(a: string, b: string): boolean {
  return a > b
}

/**
 * What taking the vacation switch would do. The return day is checked by the pause rules, so an
 * open-ended holiday is refused for the same reason an open-ended deck pause is.
 */
export function planVacation(input: {
  returnDate: unknown
  today: string
  decks: readonly DeckPauseState[]
}): VacationResult {
  const checked = planPause({ pausedUntil: input.returnDate, today: input.today })
  if (!checked.ok) return { ok: false, refusal: checked.refusal }
  const returnDate = checked.pausedUntil
  const pauses: VacationPlan['pauses'] = []
  const kept: VacationPlan['kept'] = []
  for (const deck of input.decks) {
    if (deck.pausedUntil && later(deck.pausedUntil, returnDate)) {
      kept.push({ deckId: deck.deckId, until: deck.pausedUntil })
    } else {
      pauses.push({ deckId: deck.deckId, until: returnDate })
    }
  }
  return { ok: true, plan: { returnDate, pauses, kept } }
}

/**
 * What ending the vacation early does: exactly the pauses it set are cleared, and a deck whose own
 * pause ran past the return day is left as it was.
 */
export function planEndVacation(input: {
  returnDate: string
  decks: readonly DeckPauseState[]
}): number[] {
  return input.decks
    .filter((deck) => deck.pausedUntil === input.returnDate)
    .map((deck) => deck.deckId)
}

/** How many decks a plan covers, for the line the switch shows before it is taken. */
export function vacationSize(plan: VacationPlan): { decks: number; kept: number } {
  return { decks: plan.pauses.length, kept: plan.kept.length }
}
