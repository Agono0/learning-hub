/**
 * The one typed limit table (ENT-001, spec 15.2).
 *
 * Every plan limit is a named, typed entry HERE, in code, and both the app and
 * the server read this table: a screen that shows a limit and a handler that
 * enforces one read the same row, so the two can never disagree (PLN-002).
 * This is a code table, not a database table, because limits ship with the
 * app and change only through review; the table carries a version so a change
 * is visible in a diff and in the audit log (rule 9).
 *
 * Rules this file keeps:
 * - a limit is `{ key, unit, free, paid, hard }`; `hard` says whether passing
 *   it blocks the write or only warns (rule 1);
 * - the unit is one of count/bytes/seconds/requests/seats; a limit whose unit
 *   is unclear is not added (rule 2);
 * - a key is stable and never renamed; a retired key stays in
 *   {@link RETIRED_LIMITS} with a note so old audit rows still resolve (rule 4);
 * - a limit that applies only to a hosted service is marked `hosted`, and a
 *   local-only feature never carries one (rule 6, PLN-001);
 * - "no limit" is the named sentinel {@link UNLIMITED}, never a magic number,
 *   so a JSON round trip cannot turn Infinity into null (rule 7);
 * - every value is `proposal` until measured; nothing here is copied from a
 *   competitor's published page (rule 10).
 */

/** Units a limit can be measured in (rule 2). */
export const LIMIT_UNITS = ['count', 'bytes', 'seconds', 'requests', 'seats'] as const
export type LimitUnit = (typeof LIMIT_UNITS)[number]

/** What happens at the limit (rule 8). */
export type LimitBehavior = 'blocked-write' | 'read-only' | 'throttle'

/**
 * Named "no limit" value (rule 7). It serializes as a string so JSON keeps it,
 * and `resolveLimitValue` maps it back to `Infinity` for arithmetic.
 */
export const UNLIMITED = 'unlimited' as const
export type LimitValue = number | typeof UNLIMITED

export interface PlanLimit {
  /** Stable key; never renamed (rule 4). */
  key: string
  unit: LimitUnit
  /** Value on the free plan. */
  free: LimitValue
  /** Value on the paid plan. */
  paid: LimitValue
  /** True when passing the limit blocks the action; false only warns. */
  hard: boolean
  /** What passing the limit does; the refusal wording matches (rule 8). */
  behavior: LimitBehavior
  /** True when the limit only applies to a hosted service (rule 6). */
  hosted: boolean
  /**
   * Percentage of the limit where the meter enters the `near` state and warns
   * once per session (USE-003 rule 1). Absent on level meters like storage.
   */
  nearPercent?: number
  /** `proposal` until the value is measured against real usage (rule 10). */
  status: 'proposal' | 'measured'
  /**
   * False when the limit is configuration rather than usage (trial length):
   * it has no meter, and the startup check does not ask for one (USE-001 rule 10).
   */
  metered?: boolean
  /** One line saying what the limit protects, for the refusal message. */
  note: string
}

/**
 * Bump on every value change. The version goes into each audit row, so an
 * audit entry always names the table it was written against (rule 9).
 */
export const LIMIT_TABLE_VERSION = 1

/**
 * The live limits. Hosted-only by construction: a local feature has no row
 * here, and the hosted test proves every row is hosted (rule 6).
 *
 * All values are proposals pending measurement (rule 10). Keys are snake_case
 * and permanent.
 */
export const LIMITS: readonly PlanLimit[] = [
  {
    key: 'ai_requests_monthly',
    unit: 'requests',
    free: 100,
    paid: 5000,
    hard: true,
    behavior: 'blocked-write',
    hosted: true,
    nearPercent: 80,
    status: 'proposal',
    note: 'hosted AI requests served per calendar month',
  },
  {
    key: 'hosted_storage_bytes',
    unit: 'bytes',
    free: 104_857_600, // 100 MiB
    paid: 10_737_418_240, // 10 GiB
    hard: true,
    behavior: 'blocked-write',
    hosted: true,
    status: 'proposal',
    note: 'bytes of hosted content, attachments and version history included (PLN-006)',
  },
  {
    key: 'published_pages',
    unit: 'count',
    free: 5,
    paid: UNLIMITED,
    hard: true,
    behavior: 'blocked-write',
    hosted: true,
    nearPercent: 80,
    status: 'proposal',
    note: 'hosted pages that exist; re-publishing does not consume the quota (USE-001 rule 8)',
  },
  {
    key: 'automation_runs_monthly',
    unit: 'requests',
    free: 100,
    paid: 10_000,
    hard: true,
    behavior: 'throttle',
    hosted: true,
    nearPercent: 80,
    status: 'proposal',
    note: 'automation runs served per calendar month',
  },
  {
    key: 'saved_search_runs_monthly',
    unit: 'requests',
    free: 200,
    paid: 200,
    hard: true,
    behavior: 'throttle',
    hosted: true,
    nearPercent: 80,
    status: 'proposal',
    // The cap exists to stop an unbounded loop, not to ration a feature people use daily: 200 runs a
    // month is far past what a real study habit produces and far below what a script produces. The
    // paid figure repeats 200 deliberately - there is no usage data yet that argues for a tier, and
    // this table is where that argument gets made when there is.
    note: 'saved-search runs served per workspace per calendar month',
  },
  {
    key: 'automations_enabled',
    unit: 'count',
    free: 5,
    paid: UNLIMITED,
    hard: true,
    behavior: 'blocked-write',
    hosted: true,
    // Configuration of what may be switched on, read live from the rules themselves (ACL-002), so it
    // has no meter and the startup check does not ask for one.
    metered: false,
    status: 'proposal',
    note: 'automation rules that are switched on at once; a rule that exists but is off does not count (ACL-001)',
  },
  {
    key: 'workspace_seats',
    unit: 'seats',
    free: 1,
    paid: UNLIMITED,
    hard: false,
    behavior: 'read-only',
    hosted: true,
    status: 'proposal',
    note: 'billable members; a member over the free limit turns hosted features read-only (ENT-005 rule 8)',
  },
  {
    key: 'trial_days',
    unit: 'seconds',
    free: 14 * 86_400,
    paid: 14 * 86_400,
    hard: false,
    behavior: 'blocked-write',
    hosted: true,
    status: 'proposal',
    metered: false,
    note: 'trial length; it lives here, not in code, so a change is a table diff (ENT-005 rule 9)',
  },
]

/** A retired key with the reason it left, so old audit rows still resolve (rule 4). */
export interface RetiredLimit {
  key: string
  retiredAtVersion: number
  note: string
}

export const RETIRED_LIMITS: readonly RetiredLimit[] = []

/** Look up a live limit by key. */
export function getLimit(key: string): PlanLimit | null {
  return LIMITS.find((limit) => limit.key === key) ?? null
}

/** Resolve any key, live or retired, for audit display. Null when it never existed. */
export function describeLimitKey(
  key: string,
): { key: string; retired: boolean; note: string } | null {
  const live = getLimit(key)
  if (live) return { key, retired: false, note: live.note }
  const retired = RETIRED_LIMITS.find((entry) => entry.key === key)
  if (retired) return { key, retired: true, note: retired.note }
  return null
}

/** The value for a plan as a number, with the sentinel mapped to Infinity. */
export function resolveLimitValue(value: LimitValue): number {
  return value === UNLIMITED ? Number.POSITIVE_INFINITY : value
}

/** JSON-safe form of a limit value (rule 7). */
export function serializeLimitValue(value: LimitValue): number | string {
  return value === UNLIMITED ? UNLIMITED : value
}

/** Parse the JSON form back; unknown values are a loud error, never a guess. */
export function deserializeLimitValue(raw: unknown): LimitValue {
  if (raw === UNLIMITED) return UNLIMITED
  if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) return raw
  throw new Error(`not a limit value: ${String(raw)}`)
}

/** The three meter states at a limit (USE-003 rule 1). */
export type MeterState = 'under' | 'near' | 'over'

/**
 * The state of a value against a limit. `near` starts at the limit's
 * `nearPercent`; a limit without one has no near band. An unlimited limit is
 * always `under`.
 */
export function meterStateAt(value: number, limit: PlanLimit, plan: 'free' | 'paid'): MeterState {
  const cap = resolveLimitValue(plan === 'paid' ? limit.paid : limit.free)
  if (!Number.isFinite(cap)) return 'under'
  if (value > cap) return 'over'
  if (limit.nearPercent !== undefined && value >= (cap * limit.nearPercent) / 100) return 'near'
  return 'under'
}
