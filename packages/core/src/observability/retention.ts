/**
 * How long an observability record is kept (spec 22.21, REL-2305).
 *
 * Every family states a period and where the period comes from, so a reader can tell a number the
 * app controls from one the platform does. The shortest period that still answers the question wins
 * (rule 1): a delivery record lives as long as the notification log, an event that feeds a person's
 * own history is not an observability record at all and is kept by its own rules (rule 2), and the
 * worker's log is the platform's, which this file says rather than claiming (rule 3).
 *
 * A record whose only purpose is a count is deleted once the count is rolled up, and the rollup keeps
 * no identifier (rule 4), so a rolled-up day cannot be traced back to a person.
 */

export type PeriodSource = 'configuration' | 'platform' | 'person-history'

export interface RecordFamily {
  readonly key: string
  readonly what: string
  /** Days kept, or null when the family is not kept on a period this app sets. */
  readonly days: number | null
  readonly source: PeriodSource
  /** True when the record exists to answer a person's own history rather than to be observed. */
  readonly notAnObservabilityRecord?: boolean
}

/**
 * The period the deletion run reads. Stated once here, so a change is one line in review (rule 5),
 * and the families below read it rather than repeating the number.
 */
export const RETENTION_DAYS = {
  notificationLog: 90,
  countsRollup: 400,
} as const

export const RECORD_FAMILIES: readonly RecordFamily[] = [
  {
    key: 'notification-delivery',
    what: 'One delivery attempt with its decision and reason',
    days: RETENTION_DAYS.notificationLog,
    source: 'configuration',
  },
  {
    key: 'review-events',
    what: 'The review history a person sees and the schedule is built from',
    days: null,
    source: 'person-history',
    notAnObservabilityRecord: true,
  },
  {
    key: 'worker-log',
    what: 'What the worker prints while it runs',
    days: null,
    source: 'platform',
  },
  {
    key: 'counts-rollup',
    what: 'A counted day, kept without identifiers',
    days: RETENTION_DAYS.countsRollup,
    source: 'configuration',
  },
]

/** Rule 7: a family with neither a period nor a stated source is a gap, not a default. */
export function familiesWithoutPeriod(
  families: readonly RecordFamily[] = RECORD_FAMILIES,
): readonly string[] {
  return families
    .filter((family) => family.days === null && family.source === 'configuration')
    .map((family) => family.key)
}

/** Rule 4: a rollup row that carries an identifier is not a rollup. */
export const IDENTIFIER_COLUMNS = ['id', 'user_id', 'actor_id', 'room_code', 'alias'] as const

export function rollupIdentifierColumns(columns: readonly string[]): readonly string[] {
  const lower = columns.map((column) => column.toLowerCase())
  return IDENTIFIER_COLUMNS.filter((name) => lower.includes(name))
}

/** Rule 6: a retention change takes effect for new records, and the change carries a date. */
export interface RetentionChange {
  readonly family: string
  readonly fromDays: number | null
  readonly toDays: number
  readonly effectiveFrom: string
}

export function retentionChangeIssue(change: RetentionChange): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(change.effectiveFrom)) {
    return 'a retention change needs the date it takes effect from'
  }
  if (change.toDays <= 0) return 'a retention period is a positive number of days'
  // Rule 6: shortening is allowed, but never silently: the date above is what makes it visible, and
  // an existing record keeps the period it was written under.
  return null
}
