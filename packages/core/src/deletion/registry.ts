/**
 * The deletion registry: what is deleted, what keeps with the identifier replaced, and what keeps
 * for its own retention window (spec 22.17, REL-1902).
 *
 * The list the person sees and the list the run uses are the same registry, so the screen and the
 * run cannot disagree (rule 6). A record other people depend on keeps with the identifier replaced
 * rather than disappearing (rule 3), a certificate keeps for its own window because its snapshot is
 * what makes it checkable (rule 4), and a table that is not in the registry cannot be deleted
 * (rule 7).
 *
 * This module holds the decisions only. The registry itself is data and lives where the schema
 * lives (`packages/db/src/deletion-inventory.ts`), because a registry that names a table the schema
 * does not have is a promise nothing can keep: the copy this file used to carry named thirteen
 * tables that exist nowhere in this tree (`profiles`, `review_history`, `audit_log`, `guild_scores`
 * and nine more), so every one of its lines was unenforceable. `registryGaps` is the check that
 * keeps that from coming back, and `packages/db/tests/deletion-inventory.test.ts` runs it against
 * the real schema on every test run.
 *
 * One class of row can never be a line here: a row that grants a person access while naming neither
 * a person nor a column the person owns. A plan-share invite names a share and a handle; a workspace
 * invite names a workspace and an address. There is no key column to match, so no delete, anonymise
 * or keep line describes them, and the delete loop cannot see them. That class is "access granted by
 * a row that belongs to someone else" (REL-1904, #3793). `packages/db/src/deletion-orphans.ts` lists
 * every table with one, each marked `needs-revocation`, and the account's transaction revokes them by
 * name in `revokeAccount` before the delete loop runs. A new surface that grants access this way
 * belongs in both places.
 */

export const DELETION_ACTIONS = ['delete', 'anonymise', 'keep_total', 'keep_for_retention'] as const
export type DeletionAction = (typeof DELETION_ACTIONS)[number]

export interface RegistryEntry {
  readonly table: string
  /** The column that names the person: `user_id`, `owner_id` or `account_id`. */
  readonly key: string
  readonly action: DeletionAction
  /** A short sentence the request screen shows next to the item. */
  readonly reason: string
}

export interface DeletionPlanLine {
  readonly table: string
  readonly key: string
  readonly action: DeletionAction
  readonly count: number
  readonly reason: string
}

export interface DeletionPlan {
  readonly deletes: readonly DeletionPlanLine[]
  readonly anonymises: readonly DeletionPlanLine[]
  readonly keeps: readonly DeletionPlanLine[]
}

/** Rule 7: a table the run touches but the registry does not know is a failure, not a skip. */
export function registryGaps(
  knownTables: readonly string[],
  registry: readonly RegistryEntry[],
): readonly string[] {
  // Required, and enforced here rather than by the type checker alone: a run that falls back to the
  // whole registry checks nothing, and no workflow type-checks a head (#4467, #4981, #5113).
  if (registry === undefined) {
    throw new TypeError('registryGaps needs the registry: omitting it checks against every kind')
  }
  const registered = new Set(registry.map((entry) => entry.table))
  return knownTables.filter((table) => !registered.has(table))
}

/** Rule 6: the screen and the run read this one plan. */
export function deletionPlan(
  counts: Readonly<Record<string, number>>,
  registry: readonly RegistryEntry[],
): DeletionPlan {
  if (registry === undefined) {
    throw new TypeError('deletionPlan needs the registry: omitting it plans nothing')
  }
  const lines = registry.map((entry) => ({
    table: entry.table,
    key: entry.key,
    action: entry.action,
    count: counts[entry.table] ?? 0,
    reason: entry.reason,
  }))
  return {
    deletes: lines.filter((line) => line.action === 'delete'),
    anonymises: lines.filter((line) => line.action === 'anonymise'),
    keeps: lines.filter(
      (line) => line.action === 'keep_total' || line.action === 'keep_for_retention',
    ),
  }
}

/** Every line, in registry order, for a screen that lists the groups one after another. */
export function planLines(plan: DeletionPlan): readonly DeletionPlanLine[] {
  return [...plan.deletes, ...plan.anonymises, ...plan.keeps]
}

/** The tables a run has to touch: everything that is deleted or rewritten, never a kept one. */
export function planTables(plan: DeletionPlan): readonly string[] {
  return [...plan.deletes, ...plan.anonymises].map((line) => line.table)
}

/** Rule 1 and 2: the counts the screen states, and the counts it states for what stays. */
export function planTotals(plan: DeletionPlan): {
  readonly deleted: number
  readonly anonymised: number
  readonly kept: number
} {
  const sum = (lines: readonly DeletionPlanLine[]) =>
    lines.reduce((total, line) => total + line.count, 0)
  return {
    deleted: sum(plan.deletes),
    anonymised: sum(plan.anonymises),
    kept: sum(plan.keeps),
  }
}
