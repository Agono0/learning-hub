/**
 * Reads the two queues the ahead offer needs (spec 10.61 SAH-001): how many cards are due today, and
 * which cards sit inside the window. Nothing is written here; the ahead session grades through the
 * ordinary review path.
 *
 * Both reads are bounded. The due count is one aggregate over the same predicate the review queue
 * applies (`dueQueueSelector`, packages/core/src/fsrs.ts:288), so "empty" still means empty by the
 * queue's own rules - without reading the queue's rows or sorting them. The window is one count for
 * the whole window plus one page of rows, so a large library costs a count and a page instead of
 * every card due in it. When the page is smaller than the window, the view says so: `windowTotal`
 * carries the real number and `shown` carries what the response holds.
 */
import { and, asc, eq, gt, isNull, lt, lte, or, sql } from 'drizzle-orm'
import { db } from '@learning-hub/db/client'
import { cards } from '@learning-hub/db/schema/01-content'
import type { ContentScope } from '@learning-hub/db/repos/content-scope'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { cardFormatLabel, cardFrontText } from '@learning-hub/core/cards-text'
import {
  isAheadWindowValid,
  planAheadSession,
  type AheadCandidate,
  type AheadResult,
} from '@learning-hub/core/review/ahead'

/** The most cards one ahead window hands to the screen. The rest are counted, not sent. */
export const AHEAD_MAX_ROWS = 200

export interface AheadCardView extends AheadCandidate {
  deckId: number
  /** Whatever the card's front holds, for the list; a card whose front is a picture gets the
   * format's name instead of an empty string (#7694). */
  front: string
}

export interface AheadView {
  dueCount: number
  plan: AheadResult
  /** Card id to the deck it belongs to, so the screen can group without a second read. */
  deckIds: Record<number, number>
  /** Every card in the window, counted in SQL. What the offer would pull if the screen showed all. */
  windowTotal: number
  /** Cards this response actually carries, at most {@link AHEAD_MAX_ROWS}. */
  shown: number
}

const DAY_MS = 24 * 60 * 60 * 1000

function frontOf(content: unknown, type: string): string {
  return cardFrontText(content) ?? cardFormatLabel(type)
}

/**
 * The exclusive end of the window, matching `endOfWindow` in the core planner: midnight UTC at the
 * start of the day after the window's last day, so a window of 1 covers tomorrow only.
 */
function windowEnd(now: Date, windowDays: number): string {
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  return new Date(start + (windowDays + 1) * DAY_MS).toISOString()
}

/** Nothing is read for the window, so the view carries no cards and no window total. */
const NO_WINDOW = { deckIds: {} as Record<number, number>, windowTotal: 0, shown: 0 }

/**
 * The scope is required, and `{ workspaceId: null }` is the install-wide read (#7745).
 *
 * It used to be optional, and a missing scope dropped the workspace predicate entirely rather than
 * meaning "the install": an optional parameter that is a security boundary fails open. A caller that
 * wants every workspace on the install now says so with `INSTALL_WIDE_SCOPE`.
 */
export const INSTALL_WIDE_SCOPE: ContentScope = { workspaceId: null }

export function readAhead(now: Date, windowDays: number, scope: ContentScope): AheadView {
  const nowIso = now.toISOString()

  // Due today by the queue's own rule: active, not buried, due at or before now. One row, one number.
  const dueCount =
    db
      .select({ n: sql<number>`count(*)` })
      .from(cards)
      .where(
        and(
          eq(cards.suspended, false),
          lte(cards.due, nowIso),
          or(isNull(cards.buryUntil), lte(cards.buryUntil, nowIso)),
          inCurriculumWorkspace(cards.workspaceId, scope.workspaceId),
        ),
      )
      .get()?.n ?? 0

  // The offer only exists on an empty queue, inside a valid window. Both refusals are the planner's,
  // in the planner's order, and neither needs a window read to decide.
  if (dueCount > 0) {
    return { dueCount, plan: { ok: false, reason: 'queue_not_empty' }, ...NO_WINDOW }
  }
  if (!isAheadWindowValid(windowDays)) {
    return { dueCount, plan: { ok: false, reason: 'bad_window' }, ...NO_WINDOW }
  }

  // The candidate predicate `selectAheadCards` applies, in SQL: not suspended, not buried, not
  // mid-learning, due after now and before the end of the window.
  const candidate = and(
    gt(cards.due, nowIso),
    lt(cards.due, windowEnd(now, windowDays)),
    eq(cards.suspended, false),
    or(isNull(cards.buryUntil), lte(cards.buryUntil, nowIso)),
    inCurriculumWorkspace(cards.workspaceId, scope.workspaceId),
    eq(cards.learningStep, 0),
  )

  const windowTotal =
    db
      .select({ n: sql<number>`count(*)` })
      .from(cards)
      .where(candidate)
      .get()?.n ?? 0

  const windowRows = db
    .select({
      id: cards.id,
      deckId: cards.deckId,
      due: cards.due,
      suspended: cards.suspended,
      buryUntil: cards.buryUntil,
      learningStep: cards.learningStep,
      type: cards.type,
      content: cards.content,
    })
    .from(cards)
    .where(candidate)
    .orderBy(asc(cards.due), asc(cards.id))
    .limit(AHEAD_MAX_ROWS)
    .all()

  const rows: AheadCardView[] = windowRows.map((r) => ({
    id: r.id,
    deckId: r.deckId,
    due: r.due,
    suspended: r.suspended,
    buryUntil: r.buryUntil,
    learningStep: r.learningStep,
    front: frontOf(r.content, r.type),
  }))

  const deckIds: Record<number, number> = {}
  for (const row of rows) deckIds[row.id] = row.deckId

  return {
    dueCount,
    plan: planAheadSession({ rows, now, windowDays, dueCount }),
    deckIds,
    windowTotal,
    shown: rows.length,
  }
}
