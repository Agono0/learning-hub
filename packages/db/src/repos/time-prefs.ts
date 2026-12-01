/**
 * Learning HUB, streak pauses and calendar feeds repository (L3 B, migrations 080/081).
 *
 * Storage only. Every rule (what a pause may cover, which feed address is
 * allowed, how failures back off) lives in `@learning-hub/core` `time-prefs`
 * and is applied here before a row is written, so no caller can skip it.
 */
import { and, asc, eq, gte, isNull, lte, sql } from 'drizzle-orm'
import {
  checkFeedUrl,
  checkNewPause,
  MAX_FEEDS,
  redactFeedUrl,
  type FeedUrlProblem,
  type PauseProblem,
  type StreakPause,
} from '@learning-hub/core'
import { getDb, type LearningHubDB } from '../index'
import { calendarFeedEvents, calendarFeeds, streakPauses } from '../schema'

type Opts = { db?: LearningHubDB }

/* ---------------- pauses ---------------- */

export function listPauses(opts: Opts = {}): (StreakPause & { habitId: number | null })[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(streakPauses)
    .where(isNull(streakPauses.deletedAt))
    .orderBy(asc(streakPauses.startDate))
    .all()
    .map((r) => ({
      id: r.id,
      habitId: r.habitId,
      startDate: r.startDate,
      endDate: r.endDate,
      createdDate: r.createdDate,
    }))
}

export type AddPauseResult = { ok: true; id: number } | { ok: false; problem: PauseProblem }

/** Validate with the core rules against the live list, then store. `todayKey` is the user's zone day. */
export function addPause(
  input: { startDate: string; endDate: string; habitId?: number | null },
  todayKey: string,
  opts: Opts & { now?: number } = {},
): AddPauseResult {
  const db = opts.db ?? getDb()
  const existing = listPauses({ db }).filter((p) => p.habitId === (input.habitId ?? null))
  const check = checkNewPause(input, todayKey, existing)
  if (!check.ok) return { ok: false, problem: check.problem }
  const row = db
    .insert(streakPauses)
    .values({
      habitId: input.habitId ?? null,
      startDate: check.pause.startDate,
      endDate: check.pause.endDate,
      createdDate: check.pause.createdDate,
      createdAt: opts.now ?? Date.now(),
    })
    .returning({ id: streakPauses.id })
    .get()
  return { ok: true, id: row.id }
}

/** Soft delete. True when a live row was ended. */
export function removePause(id: number, opts: Opts & { now?: number } = {}): boolean {
  const db = opts.db ?? getDb()
  const res = db
    .update(streakPauses)
    .set({ deletedAt: opts.now ?? Date.now() })
    .where(and(eq(streakPauses.id, id), isNull(streakPauses.deletedAt)))
    .run()
  return res.changes > 0
}

/* ---------------- feeds ---------------- */

/** A feed as the UI sees it: the address is always the redacted form. */
export interface FeedView {
  id: string
  name: string
  urlDisplay: string
  enabled: boolean
  lastOkAt: string | null
  lastError: string | null
  failCount: number
  lastAttemptAt: string | null
}

const toView = (r: typeof calendarFeeds.$inferSelect): FeedView => ({
  id: r.id,
  name: r.name,
  urlDisplay: r.urlDisplay,
  enabled: r.enabled,
  lastOkAt: r.lastOkAt,
  lastError: r.lastError,
  failCount: r.failCount,
  lastAttemptAt: r.lastAttemptAt,
})

export function listFeeds(opts: Opts = {}): FeedView[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(calendarFeeds)
    .where(isNull(calendarFeeds.deletedAt))
    .orderBy(asc(calendarFeeds.createdAt))
    .all()
    .map(toView)
}

/** The full address, for the fetcher only. Never send this to the UI. */
export function getFeedSecretUrl(id: string, opts: Opts = {}): string | null {
  const db = opts.db ?? getDb()
  const r = db
    .select({ url: calendarFeeds.url })
    .from(calendarFeeds)
    .where(and(eq(calendarFeeds.id, id), isNull(calendarFeeds.deletedAt)))
    .get()
  return r?.url ?? null
}

export type AddFeedResult =
  | { ok: true; feed: FeedView }
  | { ok: false; problem: FeedUrlProblem | 'too-many' | 'duplicate' | 'name' }

export function addFeed(
  input: { id: string; name: string; url: string },
  opts: Opts & { now?: number } = {},
): AddFeedResult {
  const db = opts.db ?? getDb()
  const name = input.name.trim()
  if (!name || name.length > 80) return { ok: false, problem: 'name' }
  const check = checkFeedUrl(input.url)
  if (!check.ok) return { ok: false, problem: check.problem }
  const live = db.select().from(calendarFeeds).where(isNull(calendarFeeds.deletedAt)).all()
  if (live.length >= MAX_FEEDS) return { ok: false, problem: 'too-many' }
  if (live.some((f) => f.url === check.url)) return { ok: false, problem: 'duplicate' }
  const row = db
    .insert(calendarFeeds)
    .values({
      id: input.id,
      name,
      url: check.url,
      urlDisplay: redactFeedUrl(check.url),
      createdAt: opts.now ?? Date.now(),
    })
    .returning()
    .get()
  return { ok: true, feed: toView(row) }
}

export function setFeedEnabled(id: string, enabled: boolean, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(calendarFeeds)
      .set({ enabled })
      .where(and(eq(calendarFeeds.id, id), isNull(calendarFeeds.deletedAt)))
      .run().changes > 0
  )
}

/** Record one refresh attempt. Success clears the error and the fail count. */
export function recordFeedAttempt(
  id: string,
  result: { ok: true } | { ok: false; error: string },
  nowIso: string,
  opts: Opts = {},
): void {
  const db = opts.db ?? getDb()
  const row = db.select().from(calendarFeeds).where(eq(calendarFeeds.id, id)).get()
  if (!row) return
  db.update(calendarFeeds)
    .set(
      result.ok
        ? { lastOkAt: nowIso, lastError: null, failCount: 0, lastAttemptAt: nowIso }
        : {
            lastError: result.error.slice(0, 200),
            failCount: row.failCount + 1,
            lastAttemptAt: nowIso,
          },
    )
    .where(eq(calendarFeeds.id, id))
    .run()
}

/** Remove a feed. Its events were never copied anywhere, so nothing else needs cleanup. */
export function removeFeed(id: string, opts: Opts & { now?: number } = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .update(calendarFeeds)
      .set({ deletedAt: opts.now ?? Date.now() })
      .where(and(eq(calendarFeeds.id, id), isNull(calendarFeeds.deletedAt)))
      .run().changes > 0
  )
}

/* ---------------- feed events ---------------- */

/** One event as a feed refresh hands it over. The description is never stored (CAL-021). */
export interface FeedEventInput {
  uid: string
  title: string
  start: string
  end: string | null
  allDay: boolean
  cancelled: boolean
}

/**
 * Replaces every stored event for one feed with this snapshot. A refresh is the whole truth for
 * its feed, so the delete and the inserts share one transaction: a failed write leaves the
 * previous snapshot in place rather than a half-imported calendar.
 */
export function replaceFeedEvents(
  feedId: string,
  events: readonly FeedEventInput[],
  opts: Opts & { now?: string } = {},
): number {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  db.transaction((tx) => {
    tx.delete(calendarFeedEvents).where(eq(calendarFeedEvents.feedId, feedId)).run()
    for (const e of events) {
      tx.insert(calendarFeedEvents)
        .values({
          id: `feed:${feedId}:${e.uid}`,
          feedId,
          uid: e.uid,
          title: e.title.slice(0, 200),
          start: e.start,
          end: e.end,
          allDay: e.allDay,
          cancelled: e.cancelled,
          updatedAt: now,
        })
        .onConflictDoNothing()
        .run()
    }
  })
  return events.length
}

/**
 * Events that touch [fromIso, toIso] for the enabled feeds, joined to the feed's colour so the
 * caller can build read-only layer items without a second query.
 */
export function listFeedEvents(
  fromIso: string,
  toIso: string,
  opts: Opts = {},
): {
  feedId: string
  uid: string
  title: string
  start: string
  end: string | null
  allDay: boolean
  cancelled: boolean
}[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      feedId: calendarFeedEvents.feedId,
      uid: calendarFeedEvents.uid,
      title: calendarFeedEvents.title,
      start: calendarFeedEvents.start,
      end: calendarFeedEvents.end,
      allDay: calendarFeedEvents.allDay,
      cancelled: calendarFeedEvents.cancelled,
    })
    .from(calendarFeedEvents)
    .innerJoin(calendarFeeds, eq(calendarFeeds.id, calendarFeedEvents.feedId))
    .where(
      and(
        isNull(calendarFeeds.deletedAt),
        eq(calendarFeeds.enabled, true),
        lte(calendarFeedEvents.start, toIso),
        gte(sql`coalesce(${calendarFeedEvents.end}, ${calendarFeedEvents.start})`, fromIso),
      ),
    )
    .orderBy(asc(calendarFeedEvents.start))
    .all()
}
