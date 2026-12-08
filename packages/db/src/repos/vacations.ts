/**
 * Vacation mode (spec 10.48). The rules live in `@learning-hub/core/decks/vacation`; this file records
 * the span and applies the plan through the ordinary per-deck pause, so no second pause mechanism
 * exists.
 */
import { desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'
import type { PauseRefusal } from '@learning-hub/core/decks/pause'
import {
  planEndVacation,
  planVacation,
  type DeckPauseState,
  type VacationPlan,
} from '@learning-hub/core/decks/vacation'
import { getDb, type LearningHubDB } from '../client'
import { cards, decks, vacations } from '../schema'

export interface VacationRow {
  id: number
  startedAt: number
  returnDate: string
  endedAt: number | null
}

function toRow(row: typeof vacations.$inferSelect): VacationRow {
  return {
    id: row.id,
    startedAt: row.startedAt,
    returnDate: row.returnDate,
    endedAt: row.endedAt ?? null,
  }
}

/** Every deck with its pause day, the shape the vacation plan reads. */
function deckPauses(db: LearningHubDB): DeckPauseState[] {
  return db
    .select({ deckId: decks.id, pausedUntil: decks.pausedUntil })
    .from(decks)
    .all()
    .map((row) => ({ deckId: row.deckId, pausedUntil: row.pausedUntil ?? null }))
}

/**
 * What the switch would cover right now: the decks with no pause of their own, and how many cards
 * sit in them. A deck already paused keeps its own day, so it is not counted here. (Named apart from
 * `pauseSize`, which measures the decks a pause already covers.)
 */
export function vacationCoverage(
  db: LearningHubDB = getDb(),
  scope?: ContentScope,
): { decks: number; cards: number } {
  const open = db
    .select({ deckId: decks.id })
    .from(decks)
    .where(
      and(
        isNull(decks.pausedUntil),
        scope ? inCurriculumWorkspace(decks.workspaceId, scope.workspaceId) : undefined,
      ),
    )
    .all()
    .map((row) => row.deckId)
  if (open.length === 0) return { decks: 0, cards: 0 }
  const total = db
    .select({ n: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        inArray(cards.deckId, open),
        scope ? inCurriculumWorkspace(cards.workspaceId, scope.workspaceId) : undefined,
      ),
    )
    .all()[0]
  return { decks: open.length, cards: total?.n ?? 0 }
}

/** The vacation running now, if any. */
export function currentVacation(db: LearningHubDB = getDb()): VacationRow | null {
  const row = db
    .select()
    .from(vacations)
    .where(isNull(vacations.endedAt))
    .orderBy(desc(vacations.startedAt))
    .all()[0]
  return row ? toRow(row) : null
}

export type StartVacationResult =
  { ok: true; vacation: VacationRow; plan: VacationPlan } | { ok: false; refusal: PauseRefusal }

/**
 * Take the switch: pause every deck until the return day, keep a longer pause a learner already set,
 * and record the span. Taking it twice while one runs extends the running one rather than stacking a
 * second holiday.
 */
export function startVacation(
  input: { returnDate: unknown; today: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): StartVacationResult {
  const planned = planVacation({
    returnDate: input.returnDate,
    today: input.today,
    decks: deckPauses(db),
  })
  if (!planned.ok) return { ok: false, refusal: planned.refusal }

  const running = currentVacation(db)
  for (const pause of planned.plan.pauses) {
    db.update(decks).set({ pausedUntil: pause.until }).where(eq(decks.id, pause.deckId)).run()
  }
  const vacation = running
    ? (db
        .update(vacations)
        .set({ returnDate: planned.plan.returnDate })
        .where(eq(vacations.id, running.id))
        .returning()
        .all()[0] as typeof vacations.$inferSelect)
    : (db
        .insert(vacations)
        .values({ startedAt: now, returnDate: planned.plan.returnDate, endedAt: null })
        .returning()
        .all()[0] as typeof vacations.$inferSelect)

  return { ok: true, vacation: toRow(vacation), plan: planned.plan }
}

/**
 * End the vacation early: clear exactly the pauses it set, and leave a deck whose own pause ran past
 * the return day as it was. Returns the decks that came back, or null when no vacation is running.
 */
export function endVacation(
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { vacation: VacationRow; resumed: number[] } | null {
  const running = currentVacation(db)
  if (!running) return null
  const resumed = planEndVacation({ returnDate: running.returnDate, decks: deckPauses(db) })
  for (const deckId of resumed) {
    db.update(decks).set({ pausedUntil: null }).where(eq(decks.id, deckId)).run()
  }
  db.update(vacations).set({ endedAt: now }).where(eq(vacations.id, running.id)).run()
  return { vacation: { ...running, endedAt: now }, resumed }
}
