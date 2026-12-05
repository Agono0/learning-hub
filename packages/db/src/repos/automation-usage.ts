/**
 * Per-rule run counts for the usage surface (AUE-009 rule 9).
 *
 * The same rows `countRunsSince` counts, grouped by rule, so the workspace number and the per-rule
 * numbers cannot disagree: the sum of the groups is the workspace count for the same window.
 * Drops never appear here, they are in `automation_run_drops` and not in the run table.
 */
import { and, eq, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { automationRuns } from '../schema'

export function runsPerRuleSince(
  workspaceId: string,
  since: number,
  db: LearningHubDB = getDb(),
): { ruleId: string; runs: number }[] {
  return db
    .select({ ruleId: automationRuns.ruleId, runs: sql<number>`count(*)` })
    .from(automationRuns)
    .where(
      and(
        eq(automationRuns.workspaceId, workspaceId),
        sql`${automationRuns.startedAt} >= ${since}`,
      ),
    )
    .groupBy(automationRuns.ruleId)
    .all()
}
