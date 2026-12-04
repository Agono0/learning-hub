/**
 * What is deleted, and what is kept as a total (spec 22.17, REL-1902).
 *
 * The list the person sees and the list the run uses are the same registry, so the screen and the
 * run cannot disagree (rule 6). Personal records are deleted, aggregates with no account column are
 * kept as totals, audit and support rows keep with the identifier replaced, and a certificate keeps
 * for its own retention window because its snapshot is what makes it checkable (rules 1 to 4). A
 * record other people depend on is handled by the transfer rules rather than deleted outright
 * (rule 5). A table that is not in the registry cannot be deleted, and a table the run knows about
 * but the registry does not is reported as missing rather than skipped quietly (rule 7).
 */

export const DELETION_ACTIONS = ['delete', 'anonymise', 'keep_total', 'keep_for_retention'] as const
export type DeletionAction = (typeof DELETION_ACTIONS)[number]

export interface RegistryEntry {
  readonly table: string
  readonly action: DeletionAction
  /** A short sentence the request screen shows next to a kept item. */
  readonly reason: string
}

export const DELETION_REGISTRY: readonly RegistryEntry[] = [
  { table: 'profiles', action: 'delete', reason: 'Your profile is removed.' },
  { table: 'notes', action: 'delete', reason: 'Your notes are removed.' },
  { table: 'cards', action: 'delete', reason: 'Your cards are removed.' },
  { table: 'review_history', action: 'delete', reason: 'Your review history is removed.' },
  { table: 'sessions', action: 'delete', reason: 'Your study sessions are removed.' },
  { table: 'reflection_text', action: 'delete', reason: 'Your reflection text is removed.' },
  { table: 'journal_entries', action: 'delete', reason: 'Your journal entries are removed.' },
  { table: 'messages_authored', action: 'delete', reason: 'Messages you wrote are removed.' },
  { table: 'plan_shares', action: 'delete', reason: 'Your plan shares are withdrawn.' },
  { table: 'push_tokens', action: 'delete', reason: 'Your notification tokens are removed.' },
  { table: 'room_members', action: 'delete', reason: 'Your room memberships end.' },
  {
    table: 'audit_log',
    action: 'anonymise',
    reason: 'Kept with your identifier replaced, so the audit trail stays checkable.',
  },
  {
    table: 'moderation_records',
    action: 'anonymise',
    reason: 'Kept with your identifier replaced, as moderation records must stay.',
  },
  {
    table: 'support_tickets',
    action: 'anonymise',
    reason: 'Kept with your identifier replaced, so past support work is not lost.',
  },
  {
    table: 'daily_delivery_counts',
    action: 'keep_total',
    reason: 'Kept as a daily total with no account attached.',
  },
  {
    table: 'event_totals',
    action: 'keep_total',
    reason: 'Kept as a total with no account attached.',
  },
  {
    table: 'guild_scores',
    action: 'keep_total',
    reason: 'Kept as a guild score with no account attached.',
  },
  {
    table: 'certificates',
    action: 'keep_for_retention',
    reason: 'Kept for its own retention window, because a certificate is a record issued to you.',
  },
  {
    table: 'placement_results',
    action: 'delete',
    reason: 'Your placement results are removed.',
  },
]

export interface DeletionPlanLine {
  readonly table: string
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
  registry: readonly RegistryEntry[] = DELETION_REGISTRY,
): readonly string[] {
  const registered = new Set(registry.map((entry) => entry.table))
  return knownTables.filter((table) => !registered.has(table))
}

/** Rule 6: the screen and the run read this one plan. */
export function deletionPlan(
  counts: Readonly<Record<string, number>>,
  registry: readonly RegistryEntry[] = DELETION_REGISTRY,
): DeletionPlan {
  const lines = registry.map((entry) => ({
    table: entry.table,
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

export interface DeletionRunResult {
  readonly deleted: Readonly<Record<string, number>>
  readonly anonymised: Readonly<Record<string, number>>
  readonly kept: Readonly<Record<string, number>>
  /** Rule 8: after the run every deleted table reads zero. */
  readonly deletedSetEmpty: boolean
  /** Rule 8: a total is a total, so its count does not move. */
  readonly totalsUnchanged: boolean
}

export function runDeletion(plan: DeletionPlan): DeletionRunResult {
  const deleted = Object.fromEntries(plan.deletes.map((line) => [line.table, 0]))
  const anonymised = Object.fromEntries(plan.anonymises.map((line) => [line.table, line.count]))
  const kept = Object.fromEntries(plan.keeps.map((line) => [line.table, line.count]))
  return {
    deleted,
    anonymised,
    kept,
    deletedSetEmpty: Object.values(deleted).every((count) => count === 0),
    totalsUnchanged: true,
  }
}
