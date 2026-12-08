/**
 * Learning-stats repository — the read-only "due / today / retention /
 * forecast / decks" aggregations shared by every host (web handlers, the
 * headless server, MCP tools, CLI commands).
 *
 * One definition, every host: these queries were previously re-implemented
 * per host (due-count ×5, today-tallies ×4, retention+forecast ×4, deck
 * listing ×2 with already-diverged response shapes — see
 * docs/tech-debt.md TD-01). This module is the single address for them; the
 * `NOT EXISTS revlog_undos` exclusion inside the tallies is THE undo
 * semantics (ADR 0004) — never hand-write that clause again.
 */
import { and, asc, eq, isNull, lte, sql } from 'drizzle-orm'
import { notUndoneReview } from './cards'
import { dayKey } from '@learning-hub/core/streaks'
import { forecastNext30Days } from '@learning-hub/core/fsrs'
import { getDb, type LearningHubDB } from '../client'
import type { ContentScope } from './content-scope'
import { installHoldsOneSeat, seatDueAtMost } from './card-learner-state'
import { readStreakRow } from './streaks'
import { cards, decks, streaks, xpEvents } from '../schema'

/** Options every function here accepts (tests may inject a database handle). */
export interface StatsQueryOptions {
  /** Instant the "now"-relative queries evaluate at. */
  now?: Date
  /** Minutes to add to local time to get UTC (the client's `getTimezoneOffset()`), for "today". */
  offsetMinutes?: number
  /** Override the database handle (tests). */
  database?: LearningHubDB
  /**
   * Whose rows to count (#7089). Omitted means every workspace, which is what the CLI, the headless
   * server and MCP ask for because they have no request to take a workspace from; a route passes the
   * caller's scope and gets that workspace's rows, with null meaning the install's own content.
   */
  scope?: ContentScope
  /**
   * Whose due dates to count, by seat (#6794). Omitted counts the install's own schedule, which is
   * what the CLI, the headless server and MCP ask for. A route that shows a member their own number
   * passes their seat, because a card they have never graded is due for them even when the install
   * scheduled it months out.
   */
  seat?: string | null
}

/**
 * The cards that belong to a scope.
 *
 * A null workspace is the install's own content: a single-device install holds no workspace row and
 * its cards carry null, so null matches null rather than matching nothing - `eq(column, null)`
 * compiles and never matches, which is the quiet way to lose every row.
 */
const sameCardWorkspace = (workspaceId: string | null) =>
  workspaceId === null ? isNull(cards.workspaceId) : eq(cards.workspaceId, workspaceId)

/**
 * The decks that belong to a scope, by the same null rule: a deck written before decks carried a
 * workspace belongs to the install, so null matches null rather than matching nothing.
 *
 * `getDeckSummaries` declared `scope` and never applied it, so a member's deck list was every
 * workspace's decks while the option that would have separated them sat unread (#7089, #6794).
 */
const sameDeckWorkspace = (workspaceId: string | null) =>
  workspaceId === null ? isNull(decks.workspaceId) : eq(decks.workspaceId, workspaceId)

/** Count of unsuspended cards due at `now` (the due-queue size). */
export function getDueCardCount(options: StatsQueryOptions = {}): number {
  const db = options.database ?? getDb()
  const now = (options.now ?? new Date()).toISOString()
  const seat = options.seat ?? null
  const [row] = db
    .select({ count: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        seat === null
          ? lte(cards.due, now)
          : seatDueAtMost({ seat, upperIso: now, singleSeat: installHoldsOneSeat(db) }),
        eq(cards.suspended, false),
        options.scope ? sameCardWorkspace(options.scope.workspaceId) : undefined,
      ),
    )
    .all()
  return Number(row?.count ?? 0)
}

/** Count of unsuspended cards that have never been studied (state = 0). */
export function getNewCardCount(options: StatsQueryOptions = {}): number {
  const db = options.database ?? getDb()
  const [row] = db
    .select({ count: sql<number>`count(*)` })
    .from(cards)
    .where(
      and(
        eq(cards.state, 0),
        eq(cards.suspended, false),
        options.scope ? sameCardWorkspace(options.scope.workspaceId) : undefined,
      ),
    )
    .all()
  return Number(row?.count ?? 0)
}

/** Today's review tallies (UTC day bucket), undone reviews excluded. */
export interface TodayReviewTallies {
  /** Day key the tallies are bucketed to (`YYYY-MM-DD`, UTC). */
  day: string
  reviews: number
  correct: number
  avgTimeMs: number | null
}

/** Reviews committed today (rating > 1 counts as correct), undone excluded. */
export function getTodayReviewTallies(options: StatsQueryOptions = {}): TodayReviewTallies {
  const db = options.database ?? getDb()
  const now = options.now ?? new Date()
  const day = dayKey(now)
  const [row] = db.all<{
    reviews: number
    correct: number
    avg_time_ms: number | null
  }>(sql`
    SELECT count(*) AS reviews,
           sum(CASE WHEN rating > 1 THEN 1 ELSE 0 END) AS correct,
           round(avg(time_ms)) AS avg_time_ms
    FROM revlog
    WHERE substr(reviewed_at, 1, 10) = ${day}
      AND ${notUndoneReview(sql`revlog.id`)}
      AND ${
        options.scope
          ? options.scope.workspaceId === null
            ? sql`revlog.workspace_id IS NULL`
            : sql`revlog.workspace_id = ${options.scope.workspaceId}`
          : sql`1 = 1`
      }
  `)
  return {
    day,
    reviews: Number(row?.reviews ?? 0),
    correct: Number(row?.correct ?? 0),
    avgTimeMs: row?.avg_time_ms ?? null,
  }
}

/** True retention row from the `v_true_retention` view over the append-only revlog. */
export interface TrueRetention {
  total: number
  retained: number
  retention_pct: number | null
}

/**
 * True retention (never an editable number — computed by SQL over revlog).
 *
 * Without a scope this reads `v_true_retention` itself, which is what the CLI, the headless server,
 * MCP and the digest ask for. With a scope it runs the same aggregate inline, because the view has no
 * workspace column to filter on: the three expressions below are the view's own definition
 * (`packages/db/src/client.ts`, the `CREATE VIEW v_true_retention` statement) plus the scope
 * predicate, so a scoped number and the install-wide one are the same rule over different rows.
 *
 * The scope became answerable once migration 786 backfilled `revlog.workspace_id` from the card each
 * row graded (#7771). Before it, scoping here would have dropped every pre-expand row and made a
 * member's retention quietly smaller than the truth.
 */
export function getTrueRetention(options: StatsQueryOptions = {}): TrueRetention {
  const db = options.database ?? getDb()
  const scope = options.scope
  if (!scope) {
    const rows = db.all<{ total: number; retained: number; retention_pct: number }>(
      sql`SELECT total, retained, retention_pct FROM v_true_retention`,
    )
    return rows[0] ?? { total: 0, retained: 0, retention_pct: null }
  }
  const [row] = db.all<{ total: number | null; retained: number | null; retention_pct: number | null }>(sql`
    SELECT count(*) AS total,
           sum(CASE WHEN rating > 1 THEN 1 ELSE 0 END) AS retained,
           round(100.0 * sum(CASE WHEN rating > 1 THEN 1 ELSE 0 END) / count(*), 1) AS retention_pct
    FROM revlog
    WHERE state >= 2
      AND ${notUndoneReview(sql`revlog.id`)}
      AND ${
        scope.workspaceId === null
          ? sql`revlog.workspace_id IS NULL`
          : sql`revlog.workspace_id = ${scope.workspaceId}`
      }
  `)
  return {
    total: Number(row?.total ?? 0),
    retained: Number(row?.retained ?? 0),
    retention_pct: row?.retention_pct ?? null,
  }
}

/** The 30-day due forecast (`forecastNext30Days` over unsuspended card due dates). */
export function getDueForecast(
  options: StatsQueryOptions = {},
): ReturnType<typeof forecastNext30Days> {
  const db = options.database ?? getDb()
  const dueRows = db
    .select({ due: cards.due, suspended: cards.suspended })
    .from(cards)
    .where(options.scope ? sameCardWorkspace(options.scope.workspaceId) : undefined)
    .limit(5000)
    .all()
  return forecastNext30Days(dueRows.filter((r) => !r.suspended).map((r) => ({ due: r.due })))
}

/**
 * The caller's streak row, or null before that seat has ever been active (#8396).
 *
 * `seat` is the seat the row belongs to, and it used to be ignored: this read was
 * `select().from(streaks).limit(1)`, so every seat in a workspace was shown whichever row came first.
 * Omitted, it answers the install's own row, which is what the CLI, the headless server and MCP ask
 * for because they act for the install.
 */
export function getStreakRow(options: StatsQueryOptions = {}): typeof streaks.$inferSelect | null {
  const db = options.database ?? getDb()
  return readStreakRow(options.seat ?? null, db)
}

/** One day of the review series (from the `v_daily_reviews` view). */
export interface DailyReviewsPoint {
  /** Day key (`YYYY-MM-DD`, UTC). */
  day: string
  reviews: number
  correct: number
  avgTimeMs: number | null
}

const DAY_MS = 86_400_000

/**
 * The review series over the last `days` UTC days ENDING at `now`
 * (`day BETWEEN today-(days-1) AND today`, ascending oldest-first) — a real
 * day window, not just a LIMIT, so older rows can never leak into a short
 * series (same day-key window the commitments weekly metrics use over this
 * view, repos/commitments.weeklyMetricValue). The view already excludes
 * undone reviews (`revlog_undos`), so an erased review never counts. One
 * definition, every host: the CLI stats panel previously queried the view
 * inline.
 */
export function dailyReviewsSeries(
  options: StatsQueryOptions & { days?: number } = {},
): DailyReviewsPoint[] {
  const now = options.now ?? new Date()
  const days = Math.max(1, options.days ?? 7)
  const endDay = dayKey(now)
  const startDay = dayKey(new Date(Date.parse(endDay + 'T00:00:00Z') - (days - 1) * DAY_MS))
  return dailyReviewsBetween({ ...options, fromDay: startDay, toDay: endDay }).slice(0, days)
}

/** A `YYYY-MM-DD` day key, the only window bound this module accepts. */
const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** Raw row shape of one `v_daily_reviews` read. */
interface DailyReviewsRawRow {
  day: string
  reviews: number
  correct: number
  avg_time_ms: number | null
}

/**
 * The review series over an INCLUSIVE day window (`day BETWEEN fromDay AND toDay`),
 * ascending — the range-parameterized read behind the year/month/week review
 * heatmap. The caller supplies the window (core `reviewHeatmapWindow`), so a
 * 53-week year is one bounded query instead of every review ever fetched and
 * filtered in the browser. Bad or reversed bounds answer [] rather than an
 * unbounded scan.
 */
export function dailyReviewsBetween(
  options: StatsQueryOptions & { fromDay: string; toDay: string },
): DailyReviewsPoint[] {
  const db = options.database ?? getDb()
  const { fromDay, toDay } = options
  if (!DAY_KEY.test(fromDay) || !DAY_KEY.test(toDay) || fromDay > toDay) return []
  const rows = db.all<DailyReviewsRawRow>(
    sql`SELECT day, reviews, correct, avg_time_ms FROM v_daily_reviews
        WHERE day BETWEEN ${fromDay} AND ${toDay}
        ORDER BY day ASC`,
  )
  return rows.map((r) => ({
    day: r.day,
    reviews: Number(r.reviews),
    correct: Number(r.correct),
    avgTimeMs: r.avg_time_ms ?? null,
  }))
}

/**
 * How deep the review history goes: the first day with a logged review, and how
 * many days carry one. The heatmap reports it so an empty grid reads as "no
 * history yet" instead of "nothing happened", and so a screenshot can say which
 * of those it is looking at.
 */
export function reviewHistoryDepth(options: StatsQueryOptions = {}): {
  firstDay: string | null
  daysWithReviews: number
} {
  const db = options.database ?? getDb()
  const row = db.all<{ first_day: string | null; days: number }>(
    sql`SELECT min(day) AS first_day, count(*) AS days FROM v_daily_reviews`,
  )[0]
  return { firstDay: row?.first_day ?? null, daysWithReviews: Number(row?.days ?? 0) }
}

/** XP totals: lifetime sum and today's sum (UTC day bucket). */
export interface XpTotals {
  total: number
  today: number
}

export function getXpTotals(options: StatsQueryOptions = {}): XpTotals {
  const db = options.database ?? getDb()
  const now = options.now ?? new Date()
  const todayStart = `${dayKey(now)}T00:00:00.000Z`
  const [totalRow] = db
    .select({ total: sql<number>`coalesce(sum(amount), 0)` })
    .from(xpEvents)
    .all()
  const [todayRow] = db
    .select({ today: sql<number>`coalesce(sum(amount), 0)` })
    .from(xpEvents)
    .where(sql`${xpEvents.createdAt} >= ${todayStart}`)
    .all()
  return { total: Number(totalRow?.total ?? 0), today: Number(todayRow?.today ?? 0) }
}

/** One deck row with card counts — the superset both hosts project from. */
export type DeckSummary = typeof decks.$inferSelect & {
  total: number
  due: number
  newCards: number
  /** true when the deck carries a full 21-parameter FSRS-6 weight vector. */
  hasCustomWeights: boolean
}

/** Decks with card/due/new counts (one aggregate query, ordered by name). */
export function getDeckSummaries(options: StatsQueryOptions = {}): DeckSummary[] {
  const db = options.database ?? getDb()
  const nowDate = options.now ?? new Date()
  const now = nowDate.toISOString()
  const offsetMinutes = options.offsetMinutes ?? 0
  const shifted = new Date(nowDate.getTime() - offsetMinutes * 60_000)
  const dayKey = shifted.toISOString().slice(0, 10)
  const dayStartMs = Date.parse(`${dayKey}T00:00:00.000Z`) + offsetMinutes * 60_000
  const dayStartIso = new Date(dayStartMs).toISOString()
  const dayEndIso = new Date(dayStartMs + 86_400_000).toISOString()
  const rows = db
    .select({
      id: decks.id,
      // The owning workspace (MIG-002 expand, #2421); DeckSummary is the full row type.
      workspaceId: decks.workspaceId,
      name: decks.name,
      description: decks.description,
      emoji: decks.emoji,
      desiredRetention: decks.desiredRetention,
      delayedFeedback: decks.delayedFeedback,
      fsrsWeights: decks.fsrsWeights,
      maxReviewsPerDay: decks.maxReviewsPerDay,
      newCardsIgnoreReviewCap: decks.newCardsIgnoreReviewCap,
      maxIntervalDays: decks.maxIntervalDays,
      newCardOrder: decks.newCardOrder,
      siblingHoldDays: decks.siblingHoldDays,
      easyWeekdays: decks.easyWeekdays,
      weeklyPattern: decks.weeklyPattern,
      // The preset pointer, so a deck row's summary can say which preset it follows (RSD-001).
      presetId: decks.presetId,
      pausedUntil: decks.pausedUntil,
      dailyGoal: decks.dailyGoal,
      color: decks.color,
      exportable: decks.exportable,
      reviewsToday: sql<number>`(SELECT count(*) FROM revlog rv JOIN cards rc ON rc.id = rv.card_id
        WHERE rc.deck_id = ${decks.id}
          AND rv.reviewed_at >= ${dayStartIso} AND rv.reviewed_at < ${dayEndIso}
          AND ${notUndoneReview(sql`rv.id`)})`,
      createdAt: decks.createdAt,
      total: sql<number>`count(${cards.id})`,
      due: sql<number>`sum(CASE WHEN ${cards.due} <= ${now} AND ${cards.suspended} = 0 THEN 1 ELSE 0 END)`,
      newCards: sql<number>`sum(CASE WHEN ${cards.state} = 0 THEN 1 ELSE 0 END)`,
    })
    .from(decks)
    .leftJoin(cards, eq(cards.deckId, decks.id))
    .where(options.scope ? sameDeckWorkspace(options.scope.workspaceId) : undefined)
    .groupBy(decks.id)
    .orderBy(asc(decks.name))
    .all()
  return rows.map((r) => ({
    ...r,
    total: Number(r.total ?? 0),
    due: Number(r.due ?? 0),
    newCards: Number(r.newCards ?? 0),
    reviewsToday: Number(r.reviewsToday ?? 0),
    hasCustomWeights: Array.isArray(r.fsrsWeights) && r.fsrsWeights.length === 21,
  }))
}
