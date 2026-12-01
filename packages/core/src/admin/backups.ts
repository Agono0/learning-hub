/**
 * Backup schedule and restore drills (BKP-001 to BKP-003, spec 15.44).
 *
 * Having backups and knowing they work are two different facts. This module
 * states the first and proves the second, and it never lets one stand in for the
 * other.
 *
 * The rules this module holds:
 *
 * - The schedule is stated in plain words and the screen shows the last success
 *   with its time and size (BKP-001 rule 1), because "we back up" without a date
 *   is a slogan.
 * - A self-hosted workspace gets the documented task to schedule, never a fake
 *   schedule (rule 3): pretending to back up a database we do not run is a lie.
 * - Automatic backups are platform-side copies and the owner's own export stays
 *   the on-demand path, stated apart (rule 4).
 * - A failure notice names both times, the cause as a class in plain words, and
 *   the next step (BKP-003 rules 1 to 3).
 * - A drill restores into an isolated copy, checks what it can honestly check,
 *   reports each check, says what it did not prove, and destroys the copy
 *   (BKP-002 rules 1 to 4).
 */

/** The envelope version `packages/db/src/backup.ts` writes today. */
export const BACKUP_VERSION_EXPECTED = 1

export const BACKUP_SCHEDULE_TEXT =
  'Hosted workspaces are backed up automatically once a day, and the last 30 daily backups are kept.'

export const SELF_HOSTED_GUIDANCE =
  'This workspace runs on a database you operate, so we do not back it up. Schedule the documented backup task yourself and record where the copies go.'

export const OWNER_EXPORT_NOTE =
  'Your own copy is the on-demand export on the export screen. Automatic backups are platform-side copies and are not downloadable.'

/** BKP-002 rule 5: a nudge, never an automatic restore. */
export const DRILL_CADENCE_DAYS = 90

export const BACKUP_CAUSE_CLASSES = ['storage', 'load', 'platform_fault'] as const
export type BackupCauseClass = (typeof BACKUP_CAUSE_CLASSES)[number]

/** BKP-003 rule 2: owners act on classes, not stack traces. */
export const BACKUP_CAUSE_WORDS: Record<BackupCauseClass, string> = {
  storage: 'The backup could not be written: the storage it goes to was unavailable or full.',
  load: 'The backup did not finish in time because the database was too busy.',
  platform_fault:
    'Our own backup run failed for an internal reason. Nothing about your data caused it.',
}

export interface BackupRun {
  id: string
  startedAt: string
  finishedAt: string | null
  bytes: number | null
  outcome: 'succeeded' | 'failed'
  causeClass: BackupCauseClass | null
}

export type Escalation = 'notice' | 'owners' | 'urgent'

export interface BackupFailureNotice {
  failedAt: string
  lastGoodAt: string | null
  causeClass: BackupCauseClass
  causeWords: string
  nextStep: string
  consecutiveFailures: number
  escalation: Escalation
  audit: { action: 'backup.failed'; runId: string; at: string }
}

export interface BackupScreen {
  schedule: string | null
  guidance: string | null
  lastSuccess: { at: string; bytes: number } | null
  lastFailure: BackupFailureNotice | null
  ownerExportNote: string
}

const newestFirst = (runs: readonly BackupRun[]): BackupRun[] =>
  [...runs].sort((a, b) => (a.startedAt < b.startedAt ? 1 : a.startedAt > b.startedAt ? -1 : 0))

/** BKP-001 rules 1, 3 and 4, plus BKP-003's notice: the whole backup section, assembled. */
export function backupScreenState(input: {
  hosted: boolean
  runs: readonly BackupRun[]
}): BackupScreen {
  const sorted = newestFirst(input.runs)
  const lastSuccessRun = sorted.find((r) => r.outcome === 'succeeded' && r.bytes !== null) ?? null
  return {
    schedule: input.hosted ? BACKUP_SCHEDULE_TEXT : null,
    guidance: input.hosted ? null : SELF_HOSTED_GUIDANCE,
    lastSuccess:
      lastSuccessRun && lastSuccessRun.bytes !== null
        ? { at: lastSuccessRun.startedAt, bytes: lastSuccessRun.bytes }
        : null,
    lastFailure: backupFailureNotice(sorted),
    ownerExportNote: OWNER_EXPORT_NOTE,
  }
}

/** BKP-003 rule 4: repeats escalate; one failure is a notice, three in a row is urgent. */
export function escalationFor(consecutiveFailures: number): Escalation {
  if (consecutiveFailures >= 3) return 'urgent'
  if (consecutiveFailures === 2) return 'owners'
  return 'notice'
}

/** BKP-003 rules 1 to 3: the notice, only when the newest run failed. */
export function backupFailureNotice(
  sortedNewestFirst: readonly BackupRun[],
): BackupFailureNotice | null {
  const newest = sortedNewestFirst[0]
  if (!newest || newest.outcome !== 'failed') return null
  const lastGood = sortedNewestFirst.find((r) => r.outcome === 'succeeded') ?? null
  let consecutiveFailures = 0
  for (const run of sortedNewestFirst) {
    if (run.outcome !== 'failed') break
    consecutiveFailures += 1
  }
  const causeClass: BackupCauseClass = newest.causeClass ?? 'platform_fault'
  const retry = 'We retry at the next scheduled run.'
  const help = 'If the next run fails too, ask support with the two times above.'
  return {
    failedAt: newest.startedAt,
    lastGoodAt: lastGood ? lastGood.startedAt : null,
    causeClass,
    causeWords: BACKUP_CAUSE_WORDS[causeClass],
    nextStep: `${retry} ${help}`,
    consecutiveFailures,
    escalation: escalationFor(consecutiveFailures),
    audit: { action: 'backup.failed', runId: newest.id, at: newest.startedAt },
  }
}

export interface DrillCheck {
  name: string
  outcome: 'pass' | 'fail' | 'not_checked'
  detail: string
}

export type DrillResult =
  | {
      ok: true
      checks: DrillCheck[]
      proven: string[]
      notProven: string[]
      copyDestroyed: true
      liveTouched: false
    }
  | { ok: false; reason: string }

/**
 * BKP-002 rules 1 to 4: a drill over a fixture or a sandbox copy. It never touches
 * the live workspace, and it says what it did not prove.
 */
export function runDrill(input: {
  sandbox: boolean
  envelopeVersion: number
  manifestCounts: Record<string, number>
  restoredCounts: Record<string, number>
  spotReads: readonly { name: string; ok: boolean }[]
}): DrillResult {
  if (!input.sandbox) {
    return {
      ok: false,
      reason: 'a drill restores into an isolated copy, never into or against the live workspace',
    }
  }
  const checks: DrillCheck[] = [
    {
      name: 'envelope version',
      outcome: input.envelopeVersion === BACKUP_VERSION_EXPECTED ? 'pass' : 'fail',
      detail: `backup version ${input.envelopeVersion}, expected ${BACKUP_VERSION_EXPECTED}`,
    },
  ]
  for (const [table, expected] of Object.entries(input.manifestCounts)) {
    const restored = input.restoredCounts[table]
    if (restored === undefined) {
      checks.push({
        name: `row count: ${table}`,
        outcome: 'not_checked',
        detail: 'the restored copy reported no count for this table',
      })
      continue
    }
    checks.push({
      name: `row count: ${table}`,
      outcome: restored === expected ? 'pass' : 'fail',
      detail: `${restored} of ${expected} rows in the manifest`,
    })
  }
  for (const read of input.spotReads) {
    checks.push({
      name: `spot read: ${read.name}`,
      outcome: read.ok ? 'pass' : 'fail',
      detail: read.ok ? 'the row came back readable' : 'the row did not come back as written',
    })
  }
  const proven = checks.filter((c) => c.outcome === 'pass').map((c) => c.name)
  const failed = checks.filter((c) => c.outcome !== 'pass').map((c) => c.name)
  const notProven = [
    'A drill proves these rows came back from this backup. It does not prove a future restore will be as clean.',
    'It does not prove the live workspace was affected: the drill ran in an isolated copy and that copy was destroyed.',
    ...failed.map((name) => `Not proven: ${name}.`),
  ]
  return { ok: true, checks, proven, notProven, copyDestroyed: true, liveTouched: false }
}

/** BKP-002 rule 5: a cadence nudge on the screen, never an automatic restore. */
export function drillDue(
  lastDrillAt: string | null,
  todayIso: string,
): { due: boolean; daysSince: number | null; note: string } {
  if (!lastDrillAt) {
    return {
      due: true,
      daysSince: null,
      note: 'No restore drill has been run for this workspace yet.',
    }
  }
  const days = Math.floor((Date.parse(todayIso) - Date.parse(lastDrillAt)) / 86_400_000)
  if (days >= DRILL_CADENCE_DAYS) {
    return {
      due: true,
      daysSince: days,
      note: `The last restore drill was ${days} days ago. A drill is due; it runs in an isolated copy and never restores over this workspace.`,
    }
  }
  return {
    due: false,
    daysSince: days,
    note: `The last restore drill was ${days} days ago. Nothing is due.`,
  }
}
