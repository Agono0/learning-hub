/**
 * The mastery rows one learner may read (#7072).
 *
 * `mastery` was one row per skill per workspace, holding a blended value that belonged to everyone in
 * the workspace and therefore to nobody. 780 gave the row a `learner_id`, and every writer now names
 * the person it graded, so a read that does not name one returns a mix of several people's values and
 * a reader that keeps the last row shows an arbitrary person's competence.
 *
 * Two rules, in this order:
 * - A row that names the learner is theirs, and it wins over any other row for the same skill.
 * - A row that names nobody is the blended value written before the column existed. It is read only on
 *   an install that holds one seat, where it is that person's own history; on an install with more than
 *   one seat it is a blend of several people's answers and is shown to none of them. This is the rule
 *   the per-seat card schedule uses (#6794, `installHoldsOneSeat`), and it exists so that adding the
 *   column did not silently blank every existing single-seat install's mastery page.
 *
 * A skill with no row at all is not in the map: the readers default it to 0.1, which is what "nothing
 * known about this person yet" means.
 */
import type { LearningHubDB } from '../client'
import type { Transaction } from '../transaction'
import { mastery } from '../schema'
import { installHoldsOneSeat } from './card-learner-state'
import { inCurriculumWorkspace } from './curriculum-scope'

export type MasteryRow = typeof mastery.$inferSelect

export function masteryForLearner(
  handle: LearningHubDB | Transaction,
  workspaceId: string | null,
  learner: string | null,
): Map<number, MasteryRow> {
  const rows = handle
    .select()
    .from(mastery)
    .where(inCurriculumWorkspace(mastery.workspaceId, workspaceId))
    .all()
  const out = new Map<number, MasteryRow>()
  // The blended rows first so a row that names the learner always overwrites them: a person who has
  // graded a skill has their own value and it is not the workspace's average.
  if (installHoldsOneSeat(handle)) {
    for (const row of rows) if (row.learnerId === null) out.set(row.skillId, row)
  }
  if (learner !== null) for (const row of rows) if (row.learnerId === learner) out.set(row.skillId, row)
  return out
}
