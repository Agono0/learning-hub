/**
 * Retention, backups, restore drills, account deletion and export
 * (spec 22/05 REL-601 … REL-606).
 *
 * Pure planning and decision logic. Nothing here touches a database or a
 * clock: callers pass rows, tables and a `now`, and get back a plan. The
 * periods are proposals; no one has reviewed them against a legal requirement,
 * and the spec says so.
 */

const DAY_MS = 86_400_000

/* ---------------------------------------------------------------- REL-601 */

export type RetentionAction = 'delete' | 'anonymise' | 'keep-while-parent-exists'

export interface RetentionRule {
  readonly kind: string
  readonly table: string
  /** Days to keep a row after its reference time. null = until the parent goes. */
  readonly days: number | null
  readonly reason: string
  readonly action: RetentionAction
}

export const RETENTION_SCHEDULE: readonly RetentionRule[] = [
  {
    kind: 'card-answers',
    table: 'reviews',
    days: 730,
    reason: 'scheduling history',
    action: 'delete',
  },
  { kind: 'sessions', table: 'sessions', days: 730, reason: 'study history', action: 'anonymise' },
  {
    kind: 'telemetry',
    table: 'telemetry_events',
    days: 90,
    reason: 'diagnosis window',
    action: 'delete',
  },
  {
    kind: 'support-reports',
    table: 'support_reports',
    days: 730,
    reason: 'follow-up on repeat issues',
    action: 'delete',
  },
  {
    kind: 'access-logs',
    table: 'access_logs',
    days: 365,
    reason: 'review of who read what',
    action: 'delete',
  },
  {
    kind: 'incidents',
    table: 'incident_records',
    days: 730,
    reason: 'learning from past incidents',
    action: 'delete',
  },
  { kind: 'drafts', table: 'drafts', days: 365, reason: 'abandoned work', action: 'delete' },
  {
    kind: 'certificates',
    table: 'certificates',
    days: null,
    reason: 'a learner may need to prove it',
    action: 'keep-while-parent-exists',
  },
]

export const RETENTION_BATCH_SIZE = 500

export type ExemptionReason = 'open-incident' | 'live-grant' | 'open-support-case'

export interface RetentionRow {
  readonly id: string
  /** Epoch ms of the row's reference time (created, last edit...). */
  readonly at: number
  readonly exemption?: ExemptionReason
  /** For keep-while-parent-exists kinds: does the parent still exist? */
  readonly parentExists?: boolean
}

export interface RetentionPlan {
  readonly kind: string
  readonly action: RetentionAction
  /** Row ids to act on, in batches no larger than `batchSize`. */
  readonly batches: readonly (readonly string[])[]
  readonly skipped: readonly {
    readonly id: string
    readonly why: ExemptionReason | 'parent-exists'
  }[]
}

export function ruleFor(kind: string): RetentionRule {
  const rule = RETENTION_SCHEDULE.find((entry) => entry.kind === kind)
  if (!rule) throw new Error(`No retention rule for kind: ${kind}`)
  return rule
}

export function planRetention(
  kind: string,
  rows: readonly RetentionRow[],
  now: number,
  batchSize = RETENTION_BATCH_SIZE,
): RetentionPlan {
  if (batchSize < 1) throw new Error('batchSize must be at least 1')
  const rule = ruleFor(kind)
  const due: string[] = []
  const skipped: { id: string; why: ExemptionReason | 'parent-exists' }[] = []
  for (const row of rows) {
    if (rule.days === null) {
      if (row.parentExists !== false) {
        skipped.push({ id: row.id, why: 'parent-exists' })
        continue
      }
    } else if (now - row.at < rule.days * DAY_MS) {
      continue
    }
    if (row.exemption) {
      skipped.push({ id: row.id, why: row.exemption })
      continue
    }
    due.push(row.id)
  }
  const batches: string[][] = []
  for (let i = 0; i < due.length; i += batchSize) batches.push(due.slice(i, i + batchSize))
  return { kind, action: rule.action, batches, skipped }
}

export interface RetentionRunRecord {
  readonly kind: string
  readonly deletedCount: number
  readonly anonymisedCount: number
  readonly ranAt: number
  readonly error: string | null
}

/** A run record holds counts and a time, never row content. */
export function recordRetentionRun(
  plan: RetentionPlan,
  ranAt: number,
  error: string | null = null,
): RetentionRunRecord {
  const count = plan.batches.reduce((sum, batch) => sum + batch.length, 0)
  return {
    kind: plan.kind,
    deletedCount: plan.action === 'anonymise' ? 0 : count,
    anonymisedCount: plan.action === 'anonymise' ? count : 0,
    ranAt,
    error,
  }
}

/** Tables that hold user data but are missing from the schedule. */
export function uncoveredTables(userTables: readonly string[]): string[] {
  const covered = new Set(RETENTION_SCHEDULE.map((rule) => rule.table))
  return userTables.filter((table) => !covered.has(table)).sort()
}

/* ---------------------------------------------------------------- REL-602 */

export const BACKUP_POLICY = {
  intervalHours: 24,
  keepDays: 14,
  failuresBeforeAlert: 2,
  /** What a daily backup means for a restore, stated on the page. */
  recoveryPointHours: 24,
} as const

export type BackupState = 'ok' | 'failed'

export interface BackupRun {
  readonly startedAt: number
  readonly finishedAt: number | null
  readonly sizeBytes: number
  readonly checksum: string | null
  readonly state: BackupState
}

export function validateBackupRun(run: BackupRun): string[] {
  const problems: string[] = []
  if (run.state === 'ok') {
    if (!run.checksum) problems.push('A good backup records a checksum.')
    if (run.sizeBytes <= 0) problems.push('A good backup has a size above zero.')
    if (run.finishedAt === null) problems.push('A good backup has a finish time.')
  }
  return problems
}

/** Two consecutive failures (newest first) raise an S2. */
export function backupAlert(runsNewestFirst: readonly BackupRun[]): boolean {
  const need = BACKUP_POLICY.failuresBeforeAlert
  if (runsNewestFirst.length < need) return false
  return runsNewestFirst.slice(0, need).every((run) => run.state === 'failed')
}

export function backupsToExpire(runs: readonly BackupRun[], now: number): BackupRun[] {
  return runs.filter((run) => now - run.startedAt > BACKUP_POLICY.keepDays * DAY_MS)
}

export function recoveryPointStatement(): string {
  return `The newest backup can be up to ${BACKUP_POLICY.recoveryPointHours} hours old, so a restore can lose up to a day of work.`
}

/* ---------------------------------------------------------------- REL-603 */

export const DRILL_STALE_DAYS = 45

export const DRILL_CHECKS = ['row-counts', 'object-files-readable', 'known-record-present'] as const
export type DrillCheck = (typeof DRILL_CHECKS)[number]

export interface DrillResult {
  readonly ranAt: number
  readonly backupRunStartedAt: number
  readonly durationSeconds: number
  readonly passed: readonly DrillCheck[]
  readonly failed: readonly DrillCheck[]
}

export interface DrillReport extends DrillResult {
  readonly outcome: 'full' | 'partial' | 'failed'
  readonly notChecked: readonly DrillCheck[]
  /** A failed drill is an S2 incident. */
  readonly raiseS2: boolean
}

export function reportDrill(result: DrillResult): DrillReport {
  const seen = new Set<DrillCheck>([...result.passed, ...result.failed])
  const notChecked = DRILL_CHECKS.filter((check) => !seen.has(check))
  const outcome = result.failed.length > 0 ? 'failed' : notChecked.length > 0 ? 'partial' : 'full'
  return { ...result, outcome, notChecked, raiseS2: outcome === 'failed' }
}

export function drillIsStale(lastRanAt: number | null, now: number): boolean {
  return lastRanAt === null || now - lastRanAt > DRILL_STALE_DAYS * DAY_MS
}

/* ---------------------------------------------------------------- REL-604 */

export const DELETED_AT_ONCE = [
  'profile',
  'cards',
  'decks',
  'notes',
  'sessions',
  'blocks',
  'tasks',
  'community-items',
  'badges',
  'grants',
] as const

export const KEPT_ON_DELETION = [
  {
    kind: 'certificate-record',
    reason: 'a course may need to show a completion; it carries no name',
  },
  { kind: 'completed-session-count', reason: 'an aggregate count; it carries no name' },
] as const

export interface DeletionScreen {
  readonly immediately: readonly string[]
  readonly within30Days: readonly string[]
  readonly kept: readonly { readonly kind: string; readonly reason: string }[]
  readonly irreversibleNotice: string
}

export function deletionScreen(): DeletionScreen {
  return {
    immediately: DELETED_AT_ONCE,
    within30Days: ['backups that contain the rows, which age out after 14 days'],
    kept: KEPT_ON_DELETION,
    irreversibleNotice: 'Deleting your account cannot be undone.',
  }
}

export interface DeletionCheckInput {
  readonly accountEmail: string
  readonly typedEmail: string
  /** Courses the user owns that have other authors. */
  readonly sharedCourses: readonly { readonly id: string; readonly title: string }[]
}

export type DeletionDecision =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'email-mismatch' }
  | {
      readonly ok: false
      readonly reason: 'owns-shared-courses'
      readonly courses: readonly { readonly id: string; readonly title: string }[]
    }

export function checkDeletion(input: DeletionCheckInput): DeletionDecision {
  if (input.sharedCourses.length > 0) {
    return { ok: false, reason: 'owns-shared-courses', courses: input.sharedCourses }
  }
  if (input.typedEmail.trim().toLowerCase() !== input.accountEmail.trim().toLowerCase()) {
    return { ok: false, reason: 'email-mismatch' }
  }
  return { ok: true }
}

/** The kept record: the user link and any name are removed. */
export function anonymiseKeptRecord<
  T extends { userId?: unknown; name?: unknown; email?: unknown },
>(record: T): Omit<T, 'userId' | 'name' | 'email'> {
  const { userId: _userId, name: _name, email: _email, ...rest } = record
  return rest
}

export const DELETION_JOB_WITHIN_HOURS = 1

/* ---------------------------------------------------------------- REL-606 */

export const EXPORT_INCLUDES = [
  'profile',
  'cards-and-decks',
  'sessions',
  'blocks',
  'tasks',
  'community-items',
  'badges',
  'support-reports',
  'grants',
] as const

export const EXPORT_LEAVES_OUT = [
  'internal notes about the account',
  "other users' data",
  'anything already deleted under the retention schedule',
] as const

export const EXPORT_READY_WITHIN_HOURS = 24
export const EXPORT_AVAILABLE_DAYS = 7

export interface ExportRequest {
  readonly id: string
  readonly userId: string
  readonly requestedAt: number
  readonly readyAt: number | null
  readonly expiresAt: number | null
  readonly counts: Readonly<Record<string, number>>
}

export function exportExpiry(readyAt: number): number {
  return readyAt + EXPORT_AVAILABLE_DAYS * DAY_MS
}

/** A second request while a ready file is unexpired reuses it. */
export function reusableExport(
  existing: readonly ExportRequest[],
  userId: string,
  now: number,
): ExportRequest | null {
  return (
    existing
      .filter(
        (req) =>
          req.userId === userId &&
          req.readyAt !== null &&
          req.expiresAt !== null &&
          req.expiresAt > now,
      )
      .sort((a, b) => (b.readyAt ?? 0) - (a.readyAt ?? 0))[0] ?? null
  )
}

export interface ExportManifest {
  readonly includes: readonly string[]
  readonly leavesOut: readonly string[]
  readonly counts: Readonly<Record<string, number>>
  readonly delivery: 'download'
  readonly availableDays: number
}

export function buildExportManifest(counts: Readonly<Record<string, number>>): ExportManifest {
  const included: Record<string, number> = {}
  for (const kind of EXPORT_INCLUDES) included[kind] = counts[kind] ?? 0
  return {
    includes: EXPORT_INCLUDES,
    leavesOut: EXPORT_LEAVES_OUT,
    counts: included,
    delivery: 'download',
    availableDays: EXPORT_AVAILABLE_DAYS,
  }
}
