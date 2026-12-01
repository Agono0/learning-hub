/**
 * Event retention (spec 22/21 REL-2305, 22/05 REL-605).
 *
 * Every family of record states how long it is kept and what happens at the
 * end of that period. The plan is pure: it takes rows with a timestamp and
 * returns the ids to delete, batched, oldest first. A row is never deleted
 * without a family rule, so "we forgot to add a rule" cannot become "keep
 * forever by accident" in one direction or "delete the wrong thing" in the
 * other.
 */

export type RetentionFamily =
  | 'app-event'
  | 'worker-event'
  | 'crash-report'
  | 'support-report'
  | 'access-log'
  | 'decision-record'
  | 'local-log'

export type RetentionAction = 'delete' | 'anonymise'

export interface FamilyRetention {
  readonly family: RetentionFamily
  /** Days. Kept in days so a rule reads the same everywhere. */
  readonly periodDays: number
  readonly action: RetentionAction
  /** Why this period; one sentence. */
  readonly reason: string
}

/**
 * The schedule. These periods are proposals, not a legal requirement, and the
 * doc says so; they exist so no family is kept "forever, probably".
 */
export const EVENT_RETENTION: readonly FamilyRetention[] = [
  {
    family: 'app-event',
    periodDays: 90,
    action: 'delete',
    reason: 'Product debugging only; three months covers a release cycle.',
  },
  {
    family: 'worker-event',
    periodDays: 90,
    action: 'delete',
    reason: 'Same as app events, and the worker stores only counters.',
  },
  {
    family: 'crash-report',
    periodDays: 180,
    action: 'delete',
    reason: 'Long enough to fix a slow crash, short enough to forget a person.',
  },
  {
    family: 'support-report',
    periodDays: 365,
    action: 'delete',
    reason: 'A support thread may reopen within a year.',
  },
  {
    family: 'access-log',
    periodDays: 365,
    action: 'anonymise',
    reason: 'The action stays for security review; the actor handle goes after a year.',
  },
  {
    family: 'decision-record',
    periodDays: 730,
    action: 'delete',
    reason: 'Two years explains a historical decision without keeping it forever.',
  },
  {
    family: 'local-log',
    periodDays: 30,
    action: 'delete',
    reason: 'A device log is a debugging aid; a month is more than support asks for.',
  },
]

const BY_FAMILY = new Map<RetentionFamily, FamilyRetention>(
  EVENT_RETENTION.map((rule) => [rule.family, rule]),
)

/** The rule for a family. Throws when a family has none, which is a bug. */
export function retentionFor(family: RetentionFamily): FamilyRetention {
  const rule = BY_FAMILY.get(family)
  if (!rule) throw new Error(`No retention rule for "${family}"`)
  return rule
}

/** The instant before which rows of this family are due for their action. */
export function retentionCutoffMs(family: RetentionFamily, nowMs: number): number {
  return nowMs - retentionFor(family).periodDays * 86_400_000
}

/** True when a row written at `atMs` is past its family's period. */
export function isExpired(family: RetentionFamily, atMs: number, nowMs: number): boolean {
  return atMs < retentionCutoffMs(family, nowMs)
}

/** One prune call touches at most this many rows, so a job cannot run long. */
export const MAX_PRUNE_BATCH = 500

export interface PrunableRow {
  readonly id: string
  /** When the row was written. */
  readonly atMs: number
}

export interface PrunePlan {
  readonly family: RetentionFamily
  readonly action: RetentionAction
  /** Oldest first, at most the batch limit. */
  readonly ids: readonly string[]
  /** Rows due but left for the next run because the batch was full. */
  readonly deferred: number
  /** Rows still inside their period. */
  readonly retained: number
}

/**
 * Plan one batch. Oldest rows go first so repeated runs drain the backlog in a
 * predictable order instead of sampling it.
 */
export function planEventPrune(
  family: RetentionFamily,
  rows: readonly PrunableRow[],
  nowMs: number,
  limit: number = MAX_PRUNE_BATCH,
): PrunePlan {
  const rule = retentionFor(family)
  const due = rows.filter((row) => row.atMs < retentionCutoffMs(family, nowMs))
  due.sort((a, b) => a.atMs - b.atMs || a.id.localeCompare(b.id))
  const batch = Math.max(0, Math.floor(limit))
  return {
    family,
    action: rule.action,
    ids: due.slice(0, batch).map((row) => row.id),
    deferred: Math.max(0, due.length - batch),
    retained: rows.length - due.length,
  }
}
