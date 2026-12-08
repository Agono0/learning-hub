/**
 * Saved-search run rows: the counter the monthly cap reads (spec 09 COL-435, USE-001 rule 3).
 *
 * Two calls only. `countSavedSearchRunsSince` is what the quota resolver asks before a run is served,
 * and `recordSavedSearchRun` is what the route calls once the run is allowed. Nothing writes a row for
 * a refused run, so the count cannot move on a refusal.
 */
import { randomUUID } from 'node:crypto'
import { and, eq, gte, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { savedSearchRuns } from '../schema'

/** Runs served in one workspace at or after `since` (a millisecond timestamp). */
export function countSavedSearchRunsSince(
  workspaceId: string,
  since: number,
  db: LearningHubDB = getDb(),
): number {
  const rows = db
    .select({ runs: sql<number>`count(*)` })
    .from(savedSearchRuns)
    .where(and(eq(savedSearchRuns.workspaceId, workspaceId), gte(savedSearchRuns.ranAt, since)))
    .all()
  return rows[0]?.runs ?? 0
}

/** Record one served run and return its id. */
export function recordSavedSearchRun(
  run: { workspaceId: string; actorId: string; name: string; at?: number },
  db: LearningHubDB = getDb(),
): string {
  const id = randomUUID()
  db.insert(savedSearchRuns)
    .values({
      id,
      workspaceId: run.workspaceId,
      actorId: run.actorId,
      name: run.name,
      ranAt: run.at ?? Date.now(),
    })
    .run()
  return id
}
