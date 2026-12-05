/**
 * Collaboration digest runs storage (spec 09 COL-039). The grouping, caps, previews
 * and delivery rules live in `@learning-hub/core/notification-center/digest`; this
 * file records each run so the next one starts where the last ended.
 */
import { desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { digestRuns } from '../schema'

export interface DigestRun {
  id: string
  userId: string
  periodStart: number
  periodEnd: number
  eventCount: number
  sentAt: number
}

const toRun = (row: typeof digestRuns.$inferSelect): DigestRun => ({
  id: row.id,
  userId: row.userId,
  periodStart: row.periodStart,
  periodEnd: row.periodEnd,
  eventCount: row.eventCount,
  sentAt: row.sentAt,
})

/** Record a digest that went out. A run with no events is never recorded. */
export function recordDigestRun(
  input: {
    id: string
    userId: string
    periodStart: number
    periodEnd: number
    eventCount: number
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): DigestRun | null {
  if (input.eventCount <= 0) return null
  const db = opts.db ?? getDb()
  const row = {
    id: input.id,
    userId: input.userId,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    eventCount: input.eventCount,
    sentAt: opts.now ?? Date.now(),
  }
  db.insert(digestRuns).values(row).run()
  return toRun(row)
}

/** A person's newest digest run, or null when they have never had one. */
export function latestDigestRun(
  userId: string,
  opts: { db?: LearningHubDB } = {},
): DigestRun | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(digestRuns)
    .where(eq(digestRuns.userId, userId))
    .orderBy(desc(digestRuns.periodEnd))
    .get()
  return row ? toRun(row) : null
}

/** Where the next digest for a person starts: the end of the last run, or the floor given. */
export function digestPeriodStart(
  userId: string,
  floor: number,
  opts: { db?: LearningHubDB } = {},
): number {
  const last = latestDigestRun(userId, opts)
  return last ? Math.max(floor, last.periodEnd) : floor
}
