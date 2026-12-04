/**
 * The deployment's background job registry (spec 15.11, OPS-001).
 *
 * `core/admin/runbooks` holds the rule - every job has a runbook, and the runbook must match the
 * registry - but it takes the registry as an argument, so nothing in the tree said which jobs
 * actually exist. This file is that list: one `JobSpec` per scheduled job, with the runbook the
 * on-call operator reads next to it, and `runbookRegistryCheck()` runs the rule over both. The
 * operator console shows the result; a registry entry whose runbook is missing or has drifted
 * fails the check, which is what fails the build (OPS-001 rule 1).
 *
 * A job is added here in the same pull request that adds the job, with its runbook. The schedules
 * are the deployment's own statements, not measured values.
 */
import { checkRunbooks, type JobSpec, type Runbook, type RunbookCheck } from './runbooks'

/** Every scheduled job the deployment runs. */
export const JOB_REGISTRY: readonly JobSpec[] = [
  {
    name: 'retention-run',
    schedule: 'daily 03:00',
    expectedDurationMinutes: 5,
    staleAfterMinutes: 60,
    mustNotRunTwice: true,
  },
  {
    name: 'backup-run',
    schedule: 'daily 04:00',
    expectedDurationMinutes: 30,
    staleAfterMinutes: 120,
    mustNotRunTwice: true,
  },
  {
    name: 'signin-history-prune',
    schedule: 'daily 05:00',
    expectedDurationMinutes: 5,
    staleAfterMinutes: 60,
    mustNotRunTwice: false,
  },
]

/** The runbook for each registry job. A runbook's fields must equal its job's (OPS-001 rule 2). */
export const JOB_RUNBOOKS: readonly Runbook[] = [
  {
    jobName: 'retention-run',
    schedule: 'daily 03:00',
    expectedDurationMinutes: 5,
    staleAfterMinutes: 60,
    userVisibleEffectIfLate: 'Deleted items stay visible one more day.',
    firstChecks: ['lock row', 'last run row', 'job log'],
    lock: 'job_locks:retention-run',
    safeRetry: 'Clear the lock only after the previous process is gone, then run by hand.',
    healthRow: 'health.retention',
  },
  {
    jobName: 'backup-run',
    schedule: 'daily 04:00',
    expectedDurationMinutes: 30,
    staleAfterMinutes: 120,
    userVisibleEffectIfLate: 'The newest restorable copy is one day older.',
    firstChecks: ['storage credentials', 'last run row', 'job log'],
    lock: 'job_locks:backup-run',
    safeRetry: 'Run by hand once the storage check passes; a partial archive is discarded.',
    healthRow: 'health.backup',
  },
  {
    jobName: 'signin-history-prune',
    schedule: 'daily 05:00',
    expectedDurationMinutes: 5,
    staleAfterMinutes: 60,
    userVisibleEffectIfLate:
      'Sign-in rows older than the stated period remain visible one more day.',
    firstChecks: ['last run row', 'job log', 'row count delta'],
    lock: null,
    safeRetry: 'Run by hand; the prune is idempotent over the same cutoff.',
    healthRow: 'health.signinHistory',
  },
]

/** OPS-001 rule 1: the check the console shows and a test holds green. */
export function runbookRegistryCheck(
  jobs: readonly JobSpec[] = JOB_REGISTRY,
  runbooks: readonly Runbook[] = JOB_RUNBOOKS,
): RunbookCheck {
  return checkRunbooks(jobs, runbooks)
}
