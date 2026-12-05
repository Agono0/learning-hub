/**
 * Cross domain synthesis dismissals (spec 05 KNW-207 rule 4). The 90 day window lives in
 * `@learning-hub/core/pages/synthesis`; this file stores the date and hands the rows back.
 */
import { and, eq } from 'drizzle-orm'
import { synthesisPairKey } from '@learning-hub/core/pages/synthesis'
import { getDb, type LearningHubDB } from '../client'
import { synthesisDismissals } from '../schema'

/** Store a dismissal for one pair, replacing the date if it was dismissed before. */
export function dismissSynthesis(
  input: { workspaceId: string; from: string; to: string; now?: number },
  db: LearningHubDB = getDb(),
): number {
  const now = input.now ?? Date.now()
  const [a, b] = input.from < input.to ? [input.from, input.to] : [input.to, input.from]
  db.insert(synthesisDismissals)
    .values({ workspaceId: input.workspaceId, fromPageId: a, toPageId: b, dismissedAt: now })
    .onConflictDoUpdate({
      target: [
        synthesisDismissals.workspaceId,
        synthesisDismissals.fromPageId,
        synthesisDismissals.toPageId,
      ],
      set: { dismissedAt: now },
    })
    .run()
  return now
}

/** Every dismissal of a workspace, keyed the way the pair is keyed elsewhere. */
export function listSynthesisDismissals(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): Map<string, number> {
  const rows = db
    .select()
    .from(synthesisDismissals)
    .where(eq(synthesisDismissals.workspaceId, workspaceId))
    .all()
  return new Map(
    rows.map((row) => [synthesisPairKey(row.fromPageId, row.toPageId), row.dismissedAt]),
  )
}

/** Drop the dismissal of one pair, which is what a fresh accept does. */
export function clearSynthesisDismissal(
  input: { workspaceId: string; from: string; to: string },
  db: LearningHubDB = getDb(),
): void {
  const [a, b] = input.from < input.to ? [input.from, input.to] : [input.to, input.from]
  db.delete(synthesisDismissals)
    .where(
      and(
        eq(synthesisDismissals.workspaceId, input.workspaceId),
        eq(synthesisDismissals.fromPageId, a),
        eq(synthesisDismissals.toPageId, b),
      ),
    )
    .run()
}
