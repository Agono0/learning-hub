/**
 * Subscribable calendar feed addresses (spec 10.54). The rules live in
 * `@learning-hub/core/calendar-feed`; this file stores the row, hands the address back once and
 * keeps a revoked row so the owner's list keeps its history.
 *
 * The plaintext address is never written: a stored row reads back with `token: null`, and the only
 * place a token appears is the response that created or rotated it. A calendar app that loses its
 * address therefore rotates it instead of recovering it.
 */
import { and, desc, eq, isNull, lt, or } from 'drizzle-orm'
import {
  feedTokenHash,
  normalizeFeedScopes,
  planCreateFeed,
  planRevokeFeed,
  planRotateFeed,
  type FeedScope,
  type FeedTokenRecord,
} from '@learning-hub/core/calendar-feed'
import { getDb, type LearningHubDB } from '../client'
import { calendarFeedTokens } from '../schema'

/** A calendar app polls all day; the read stamp is written at most once per window. */
const TOUCH_AFTER_MS = 5 * 60 * 1000

function toRecord(row: typeof calendarFeedTokens.$inferSelect): FeedTokenRecord {
  return {
    id: row.id,
    label: row.label,
    scopes: normalizeFeedScopes(row.scopes),
    createdAt: row.createdAt,
    lastUsedAt: row.lastUsedAt ?? null,
    revokedAt: row.revokedAt ?? null,
    rotatedFromHash: row.rotatedFromHash ?? null,
    token: null,
  }
}

function rowById(id: string, db: LearningHubDB) {
  return db.select().from(calendarFeedTokens).where(eq(calendarFeedTokens.id, id)).all()[0]
}

/** Every address this install has made, newest first, revoked ones included. */
export function listFeedTokens(db: LearningHubDB = getDb()): FeedTokenRecord[] {
  return db
    .select()
    .from(calendarFeedTokens)
    .orderBy(desc(calendarFeedTokens.createdAt))
    .all()
    .map(toRecord)
}

export function getFeedToken(id: string, db: LearningHubDB = getDb()): FeedTokenRecord | null {
  const row = rowById(id, db)
  return row ? toRecord(row) : null
}

/** Make an address. The returned record carries the token; nothing stored does. */
export function createFeedToken(
  input: { label: string; scopes?: readonly FeedScope[]; token: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): FeedTokenRecord {
  const plan = planCreateFeed({
    id: crypto.randomUUID(),
    label: input.label,
    scopes: input.scopes,
    token: input.token,
    now,
  })
  if (!plan.ok) throw new Error('a new feed cannot be refused')
  db.insert(calendarFeedTokens)
    .values({
      id: plan.record.id,
      tokenHash: feedTokenHash(input.token),
      label: plan.record.label,
      scopes: [...plan.record.scopes],
      createdAt: now,
      lastUsedAt: null,
      revokedAt: null,
      rotatedFromHash: null,
    })
    .run()
  return plan.record
}

/**
 * A new address for the same feed. The old one stops answering at once, because only the new hash
 * is stored and the old hash is kept as history. `null` when the feed is gone or already revoked.
 */
export function rotateFeedToken(
  id: string,
  token: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): FeedTokenRecord | null {
  const row = rowById(id, db)
  if (!row) return null
  const plan = planRotateFeed({ record: toRecord(row), token, now })
  if (!plan.ok) return null
  db.update(calendarFeedTokens)
    .set({ tokenHash: feedTokenHash(token), lastUsedAt: null, rotatedFromHash: row.tokenHash })
    .where(eq(calendarFeedTokens.id, id))
    .run()
  return { ...plan.record, rotatedFromHash: row.tokenHash, token }
}

/** Take the address down. The row stays, so the owner's list keeps its history. */
export function revokeFeedToken(
  id: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): FeedTokenRecord | null {
  const row = rowById(id, db)
  if (!row) return null
  const plan = planRevokeFeed({ record: toRecord(row), now })
  if (!plan.ok) return null
  if (row.revokedAt === null) {
    db.update(calendarFeedTokens).set({ revokedAt: now }).where(eq(calendarFeedTokens.id, id)).run()
  }
  return plan.record
}

/**
 * The live row for an address, or `null`. An unknown address and a revoked one are the same answer
 * on purpose: the public route cannot tell them apart, so it cannot confirm that an address existed.
 */
export function findLiveFeedByToken(
  token: string,
  db: LearningHubDB = getDb(),
): FeedTokenRecord | null {
  const row = db
    .select()
    .from(calendarFeedTokens)
    .where(
      and(
        eq(calendarFeedTokens.tokenHash, feedTokenHash(token)),
        isNull(calendarFeedTokens.revokedAt),
      ),
    )
    .all()[0]
  return row ? toRecord(row) : null
}

/** Record that a calendar app read the feed, at most once per window. */
export function touchFeedLastUsed(
  id: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): void {
  db.update(calendarFeedTokens)
    .set({ lastUsedAt: now })
    .where(
      and(
        eq(calendarFeedTokens.id, id),
        or(
          isNull(calendarFeedTokens.lastUsedAt),
          lt(calendarFeedTokens.lastUsedAt, now - TOUCH_AFTER_MS),
        ),
      ),
    )
    .run()
}
