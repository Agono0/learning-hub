/**
 * Retention schedule (spec 22/05 REL-601). The table is data; the planner is
 * pure. Table names are placeholders until the schema walk test (needs REL-101 inventory) lands. The periods are proposals and are NOT checked against any legal
 * requirement.
 */

export type RetentionAction = 'delete' | 'anonymise' | 'keep-while-course-exists'

export interface RetentionRule {
  kind: string
  table: string
  /** Months, or days when `unit` is 'days'. */
  period: number
  unit: 'months' | 'days'
  action: RetentionAction
  reason: string
}

export const RETENTION_SCHEDULE: readonly RetentionRule[] = [
  {
    kind: 'card-answers',
    table: 'review_logs',
    period: 24,
    unit: 'months',
    action: 'anonymise',
    reason: 'Aggregate learning stats need the rows; the user link is not needed after two years.',
  },
  {
    kind: 'sessions',
    table: 'study_sessions',
    period: 24,
    unit: 'months',
    action: 'anonymise',
    reason: 'Same as card answers.',
  },
  {
    kind: 'telemetry',
    table: 'telemetry_events',
    period: 90,
    unit: 'days',
    action: 'delete',
    reason: 'Debugging only; short life.',
  },
  {
    kind: 'support-reports',
    table: 'support_reports',
    period: 24,
    unit: 'months',
    action: 'delete',
    reason: 'Follow-up window for a report.',
  },
  {
    kind: 'access-logs',
    table: 'access_logs',
    period: 12,
    unit: 'months',
    action: 'delete',
    reason: 'Security review window.',
  },
  {
    kind: 'incidents',
    table: 'incident_records',
    period: 24,
    unit: 'months',
    action: 'delete',
    reason: 'Post-incident review window.',
  },
  {
    kind: 'drafts',
    table: 'drafts',
    period: 12,
    unit: 'months',
    action: 'delete',
    reason: 'Counted from the last edit.',
  },
  {
    kind: 'certificates',
    table: 'certificates',
    period: 0,
    unit: 'months',
    action: 'keep-while-course-exists',
    reason: 'A learner may need to prove it.',
  },
]

export const RETENTION_BATCH_SIZE = 500

const DAY_MS = 86_400_000

/** The instant before which a row is past its period, or null when the rule never expires by age. */
export function retentionCutoffMs(rule: RetentionRule, nowMs: number): number | null {
  if (rule.action === 'keep-while-course-exists' || !Number.isFinite(nowMs)) return null
  if (rule.unit === 'days') return nowMs - rule.period * DAY_MS
  const d = new Date(nowMs)
  d.setUTCMonth(d.getUTCMonth() - rule.period)
  return d.getTime()
}

export interface RetentionRow {
  id: number
  /** Last touch (created, edited or ended), epoch ms. */
  lastAtMs: number
  /** Open incident, live grant or open support case holding the row, or null. */
  exemptBy?: 'incident' | 'grant' | 'support-case' | null
  /** Certificates: whether the course still exists. */
  courseExists?: boolean
}

export interface RetentionPlan {
  kind: string
  action: RetentionAction
  /** Row ids to act on this run, at most `batchSize`. */
  ids: number[]
  /** Rows skipped, with why. Ids only: no row content. */
  skipped: Array<{
    id: number
    why: 'exempt-incident' | 'exempt-grant' | 'exempt-support-case' | 'course-exists'
  }>
  /** True when more eligible rows remain for the next batch. */
  more: boolean
}

export function planRetention(
  rule: RetentionRule,
  rows: readonly RetentionRow[],
  nowMs: number,
  batchSize: number = RETENTION_BATCH_SIZE,
): RetentionPlan {
  const size = Number.isInteger(batchSize) && batchSize > 0 ? batchSize : RETENTION_BATCH_SIZE
  const plan: RetentionPlan = {
    kind: rule.kind,
    action: rule.action,
    ids: [],
    skipped: [],
    more: false,
  }
  if (rule.action === 'keep-while-course-exists') {
    for (const r of rows)
      if (r.courseExists !== false) plan.skipped.push({ id: r.id, why: 'course-exists' })
    // Orphaned certificates go with the course deletion flow (REL-604), not by age.
    return plan
  }
  const cutoff = retentionCutoffMs(rule, nowMs)
  if (cutoff === null) return plan
  const eligible: number[] = []
  for (const r of rows) {
    if (!Number.isFinite(r.lastAtMs) || r.lastAtMs > cutoff) continue
    if (r.exemptBy) {
      plan.skipped.push({
        id: r.id,
        why: `exempt-${r.exemptBy}` as RetentionPlan['skipped'][number]['why'],
      })
      continue
    }
    eligible.push(r.id)
  }
  plan.ids = eligible.slice(0, size)
  plan.more = eligible.length > size
  return plan
}

/** Table names the schedule covers, for the schema-walk test. */
export function scheduledTables(): string[] {
  return RETENTION_SCHEDULE.map((r) => r.table)
}
