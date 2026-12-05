/**
 * The deck's daily goal and today's count against it (spec 10.110 DGT-001).
 *
 * The count comes from `revlog` joined to the deck's cards, so a review done in an ordinary, custom
 * or ahead session counts the same and undone reviews do not count at all. Nothing here writes a
 * card row: setting a goal touches one column on the deck.
 */
import { and, eq, gte, lt, sql } from 'drizzle-orm'
import { cards, decks, revlog, revlogUndos } from '../schema'
import { getDb, type LearningHubDB } from '../client'

export interface GoalWindow {
  dayStartIso: string
  dayEndIso: string
}

export function setDeckDailyGoal(
  deckId: number,
  goal: number | null,
  options: { database?: LearningHubDB } = {},
): { ok: boolean; goal: number | null } {
  const db = options.database ?? getDb()
  const value = goal === null ? null : Math.max(0, Math.floor(goal))
  db.update(decks)
    .set({ dailyGoal: value && value > 0 ? value : null })
    .where(eq(decks.id, deckId))
    .run()
  return { ok: true, goal: value && value > 0 ? value : null }
}

export function readDeckDailyGoal(
  deckId: number,
  options: { database?: LearningHubDB } = {},
): number | null {
  const db = options.database ?? getDb()
  const [row] = db
    .select({ dailyGoal: decks.dailyGoal })
    .from(decks)
    .where(eq(decks.id, deckId))
    .limit(1)
    .all()
  return row?.dailyGoal ?? null
}

/** Reviews on this deck inside the window, from every session kind, undone ones excluded. */
export function deckReviewsInWindow(
  deckId: number,
  window: GoalWindow,
  options: { database?: LearningHubDB } = {},
): number {
  const db = options.database ?? getDb()
  const [row] = db
    .select({ count: sql<number>`count(*)` })
    .from(revlog)
    .innerJoin(cards, eq(cards.id, revlog.cardId))
    .where(
      and(
        eq(cards.deckId, deckId),
        gte(revlog.reviewedAt, window.dayStartIso),
        lt(revlog.reviewedAt, window.dayEndIso),
        sql`${revlog.id} NOT IN (SELECT ${revlogUndos.revlogId} FROM ${revlogUndos})`,
      ),
    )
    .all()
  return Number(row?.count ?? 0)
}

/**
 * One count per UTC day of the deck's reviews since `sinceIso`, oldest first: the history the
 * suggestion is drawn from. Days with no reviews are left out, which the suggestion treats as no
 * history at all when every count is zero.
 */
export function deckDailyReviewCounts(
  deckId: number,
  sinceIso: string,
  options: { database?: LearningHubDB; untilIso?: string } = {},
): number[] {
  const db = options.database ?? getDb()
  const rows = db
    .select({
      day: sql<string>`substr(${revlog.reviewedAt}, 1, 10)`,
      count: sql<number>`count(*)`,
    })
    .from(revlog)
    .innerJoin(cards, eq(cards.id, revlog.cardId))
    .where(
      and(
        eq(cards.deckId, deckId),
        gte(revlog.reviewedAt, sinceIso),
        options.untilIso ? lt(revlog.reviewedAt, options.untilIso) : undefined,
        sql`${revlog.id} NOT IN (SELECT ${revlogUndos.revlogId} FROM ${revlogUndos})`,
      ),
    )
    .groupBy(sql`substr(${revlog.reviewedAt}, 1, 10)`)
    .orderBy(sql`substr(${revlog.reviewedAt}, 1, 10)`)
    .all()
  return rows.map((row) => Number(row.count ?? 0))
}
