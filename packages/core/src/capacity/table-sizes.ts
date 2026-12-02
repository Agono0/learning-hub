/**
 * The app knows its own size and states its limits (spec 22.10, REL-1101 to REL-1104).
 *
 * A table is measured from the database's own statistics rather than a count query, so the job does
 * not scan (REL-1101 rule 4), and the list of tables comes from the schema the caller hands in, so a
 * new table is measured without a code change (rule 2). Growth is compared week over week and a table
 * that grows past the stated share is flagged with both counts, not with a verdict (rule 5). The
 * history keeps a stated number of days and older rows are dropped elsewhere (rule 3). A measurement
 * carries no content and no per person figure (rule 8), and a missing measurement is shown as missing
 * rather than as flat growth (rule 7).
 */

/** REL-1101 rule 3: the history a measurement keeps. */
export const MEASUREMENT_RETENTION_DAYS = 90

/** REL-1101 rule 5: the share of weekly growth that raises a flag. */
export const GROWTH_FLAG_SHARE = 0.2

/** REL-1102 rule 2: the per course budget restates LMS-072, and the per account figure is a proposal. */
export const COURSE_BUDGET_BYTES = 500 * 1024 * 1024
export const ACCOUNT_BUDGET_BYTES = 2 * 1024 * 1024 * 1024

export interface TableMeasurement {
  readonly table: string
  readonly rowEstimate: number
  readonly sizeBytes: number
  readonly measuredAt: string
}

export interface GrowthFlag {
  readonly table: string
  readonly previous: TableMeasurement
  readonly current: TableMeasurement
  readonly share: number
  readonly detail: string
}

export interface MeasurementRun {
  readonly measuredAt: string
  readonly measurements: readonly TableMeasurement[]
  /** Tables the schema named but the database did not report, so a gap is visible (rule 7). */
  readonly missing: readonly string[]
}

/**
 * REL-1101 rules 1, 2 and 8: one row per schema table, read from statistics the caller collected,
 * and a table the statistics did not name is recorded as missing rather than as zero.
 */
export function measurementRun(input: {
  readonly tables: readonly string[]
  readonly statistics: readonly TableMeasurement[]
  readonly measuredAt: string
}): MeasurementRun {
  const byTable = new Map(input.statistics.map((row) => [row.table, row]))
  const measurements: TableMeasurement[] = []
  const missing: string[] = []
  for (const table of input.tables) {
    const row = byTable.get(table)
    if (row) measurements.push({ ...row, measuredAt: input.measuredAt })
    else missing.push(table)
  }
  return { measuredAt: input.measuredAt, measurements, missing }
}

/** REL-1101 rule 3: the instant before which a measurement is past its retention and can be dropped. */
export function retentionCutoff(now: string): string {
  const cutoff = new Date(Date.parse(now) - MEASUREMENT_RETENTION_DAYS * 24 * 60 * 60 * 1000)
  return cutoff.toISOString()
}

/**
 * REL-1101 rule 5: a flag names the table and both counts. A table that was empty last week and is
 * not empty now has grown from nothing, which is a flag with the previous count of zero rather than
 * a division by zero.
 */
export function growthFlags(
  previous: readonly TableMeasurement[],
  current: readonly TableMeasurement[],
  share: number = GROWTH_FLAG_SHARE,
): readonly GrowthFlag[] {
  const before = new Map(previous.map((row) => [row.table, row]))
  const flags: GrowthFlag[] = []
  for (const row of current) {
    const prior = before.get(row.table)
    if (!prior) continue
    if (prior.sizeBytes === 0) {
      if (row.sizeBytes === 0) continue
      flags.push({
        table: row.table,
        previous: prior,
        current: row,
        share: Number.POSITIVE_INFINITY,
        detail: `${row.table} grew from 0 bytes to ${row.sizeBytes} bytes`,
      })
      continue
    }
    const growth = (row.sizeBytes - prior.sizeBytes) / prior.sizeBytes
    if (growth > share) {
      flags.push({
        table: row.table,
        previous: prior,
        current: row,
        share: growth,
        detail: `${row.table} grew ${(growth * 100).toFixed(1)} percent, from ${prior.sizeBytes} to ${row.sizeBytes} bytes`,
      })
    }
  }
  return flags
}

export interface StorageUse {
  readonly scope: 'course' | 'account' | 'total'
  readonly scopeId: string
  readonly bytes: number
  readonly objectCount: number
  readonly measuredAt: string
}

export interface UploadRefusal {
  readonly refused: true
  readonly scope: 'course' | 'account'
  readonly budgetBytes: number
  readonly usedBytes: number
  readonly detail: string
}

/**
 * REL-1102 rule 3: an upload that would exceed either budget is refused before the bytes are
 * written, and the refusal names the budget and the current use so the message can be shown as is.
 */
export function uploadRefusal(input: {
  readonly incomingBytes: number
  readonly course?: StorageUse
  readonly account?: StorageUse
}): UploadRefusal | null {
  const course = input.course
  if (course && course.bytes + input.incomingBytes > COURSE_BUDGET_BYTES) {
    return {
      refused: true,
      scope: 'course',
      budgetBytes: COURSE_BUDGET_BYTES,
      usedBytes: course.bytes,
      detail: `this course is using ${formatBytes(course.bytes)} of its ${formatBytes(COURSE_BUDGET_BYTES)} budget`,
    }
  }
  const account = input.account
  if (account && account.bytes + input.incomingBytes > ACCOUNT_BUDGET_BYTES) {
    return {
      refused: true,
      scope: 'account',
      budgetBytes: ACCOUNT_BUDGET_BYTES,
      usedBytes: account.bytes,
      detail: `this account is using ${formatBytes(account.bytes)} of its ${formatBytes(ACCOUNT_BUDGET_BYTES)} budget`,
    }
  }
  return null
}

/** REL-1102 rule 7: figures are per course and per account, never per learner. */
export function figuresWithoutPeople(uses: readonly StorageUse[]): readonly StorageUse[] {
  return uses.filter((use) => use.scope !== 'total')
}

/** REL-1102 rule 4: a file nothing references is listed with its age, so someone can decide about it. */
export interface UnreferencedObject {
  readonly key: string
  readonly bytes: number
  readonly lastModified: string
}

export function unreferencedOlderThan(
  objects: readonly UnreferencedObject[],
  now: string,
  days = 30,
): readonly (UnreferencedObject & { readonly ageDays: number })[] {
  const limit = Date.parse(now) - days * 24 * 60 * 60 * 1000
  return objects
    .filter((object) => Date.parse(object.lastModified) < limit)
    .map((object) => ({
      ...object,
      ageDays: Math.floor(
        (Date.parse(now) - Date.parse(object.lastModified)) / (24 * 60 * 60 * 1000),
      ),
    }))
}

export interface JobLimit {
  readonly kind: string
  readonly concurrency: number
  readonly batchSize: number
  readonly timeoutMs: number
}

/** REL-1103 rule 1: one table, so a job without a stated limit is a test failure rather than a guess. */
export const JOB_LIMITS: readonly JobLimit[] = [
  { kind: 'review-reminder', concurrency: 1, batchSize: 200, timeoutMs: 30_000 },
  { kind: 'streak-saver', concurrency: 1, batchSize: 200, timeoutMs: 30_000 },
  { kind: 'capacity-measurement', concurrency: 1, batchSize: 1, timeoutMs: 60_000 },
  { kind: 'notification-digest', concurrency: 1, batchSize: 500, timeoutMs: 45_000 },
]

export function jobsWithoutLimits(kinds: readonly string[]): readonly string[] {
  const known = new Set(JOB_LIMITS.map((limit) => limit.kind))
  return kinds.filter((kind) => !known.has(kind))
}

/** REL-1103 rule 3: a run that is still going when the next is due is skipped, and the skip is recorded. */
export function shouldSkipRun(input: {
  readonly runningSince: string | null
  readonly now: string
  readonly limit: JobLimit
}): { readonly skip: boolean; readonly detail?: string } {
  if (!input.runningSince) return { skip: false }
  const elapsed = Date.parse(input.now) - Date.parse(input.runningSince)
  return {
    skip: true,
    detail: `${input.limit.kind} is still running after ${elapsed} ms, so this run is skipped`,
  }
}

/** REL-1103 rule 5: a backlog above the stated depth for two runs raises the alert. */
export const BACKLOG_ALERT_DEPTH = 500

export function backlogAlerts(
  runs: readonly { readonly kind: string; readonly depth: number }[],
): readonly string[] {
  const streaks = new Map<string, number>()
  const alerts: string[] = []
  for (const run of runs) {
    const next = run.depth > BACKLOG_ALERT_DEPTH ? (streaks.get(run.kind) ?? 0) + 1 : 0
    streaks.set(run.kind, next)
    if (next === 2) alerts.push(`${run.kind} has been over ${BACKLOG_ALERT_DEPTH} for two runs`)
  }
  return alerts
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(0)} MB`
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${bytes} bytes`
}

/**
 * What the console reads: one written measurement, its growth flags, the tables the statistics did
 * not report, the stated limits and the budgets. Written by the check with UPDATE_CAPACITY=1 so the
 * panel costs a file read and the number it shows is tied to the run that produced it.
 */
export interface CapacityArtifact {
  readonly measuredAt: string
  readonly commit: string
  readonly source: 'database-statistics' | 'fixture'
  readonly measurements: readonly TableMeasurement[]
  readonly missing: readonly string[]
  readonly flags: readonly GrowthFlag[]
  readonly budgets: { readonly courseBytes: number; readonly accountBytes: number }
  readonly jobLimits: readonly JobLimit[]
  readonly retentionDays: number
  readonly backlogAlertDepth: number
}

export function buildCapacityArtifact(input: {
  readonly measuredAt: string
  readonly commit: string
  readonly source: 'database-statistics' | 'fixture'
  readonly run: MeasurementRun
  readonly previous: readonly TableMeasurement[]
}): CapacityArtifact {
  return {
    measuredAt: input.measuredAt,
    commit: input.commit,
    source: input.source,
    measurements: input.run.measurements,
    missing: input.run.missing,
    flags: growthFlags(input.previous, input.run.measurements),
    budgets: { courseBytes: COURSE_BUDGET_BYTES, accountBytes: ACCOUNT_BUDGET_BYTES },
    jobLimits: JOB_LIMITS,
    retentionDays: MEASUREMENT_RETENTION_DAYS,
    backlogAlertDepth: BACKLOG_ALERT_DEPTH,
  }
}
