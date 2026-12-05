/**
 * Collaboration digest deliveries (spec 09 COL-039 rule 5): one row per event a
 * digest carried, so the next digest never repeats it. Keyed by the event key the
 * feed gives each event, not by row id, because an event can come from any table.
 */
import { and, eq, inArray } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { digestDeliveries } from '../schema'

/** Keys already carried by an earlier digest for this person. */
export function deliveredDigestKeys(
  userId: string,
  keys: readonly string[],
  opts: { db?: LearningHubDB } = {},
): Set<string> {
  if (keys.length === 0) return new Set()
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(digestDeliveries)
    .where(and(eq(digestDeliveries.userId, userId), inArray(digestDeliveries.eventKey, [...keys])))
    .all()
  return new Set(rows.map((row) => row.eventKey))
}

/**
 * Mark the events one run carried as delivered. A key that is already delivered is
 * left alone, so a re-run of the same period never doubles the rows.
 */
export function markDigestDelivered(
  input: { userId: string; runId: string; keys: readonly string[] },
  opts: { db?: LearningHubDB; now?: number } = {},
): number {
  if (input.keys.length === 0) return 0
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const already = deliveredDigestKeys(input.userId, input.keys, { db })
  const fresh = [...new Set(input.keys)].filter((key) => !already.has(key))
  for (const key of fresh) {
    db.insert(digestDeliveries)
      .values({
        id: `${input.runId}:${key}`,
        userId: input.userId,
        eventKey: key,
        runId: input.runId,
        deliveredAt: now,
      })
      .run()
  }
  return fresh.length
}
