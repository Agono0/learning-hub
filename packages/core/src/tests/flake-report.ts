/**
 * A flaky test is a defect with an owner, not a rerun button (spec 22.12, REL-1401..REL-1404).
 *
 * A retry is recorded whether or not it passed (rule 2), and only a test that needed the retry to
 * pass is counted as a flake (rule 3), so a job that is green on the second attempt cannot hide it.
 * The report lists flakes from the last 30 days ordered by what they cost: flake count times the
 * duration of the longest job the test flaked in (rules 1 and 2 of REL-1402), so a flake in a long
 * job ranks above one in a short job. A test with no owner is listed as unowned rather than hidden
 * (rule 5). The report carries test names and counts and never test output (rule 7).
 *
 * The job durations below are copied from the workflow files, which are parked while CI is off, so
 * the test that compares them with `.github/workflows/ci.yml` skips with that reason until the files
 * are back rather than asserting against a file that is not there.
 */

export const JOB_DURATION_MINUTES = {
  static: 20,
  unit: 30,
  e2e: 30,
  ui: 40,
  prod: 45,
  gate: 45,
} as const

export type TestJob = keyof typeof JOB_DURATION_MINUTES

/** One recorded attempt. The record carries no output (REL-1401 rule 6). */
export interface TestRetry {
  readonly file: string
  readonly testName: string
  readonly job: TestJob
  readonly attempt: number
  readonly passed: boolean
  /** ISO instant of the attempt. */
  readonly at: string
}

/** Owners are people named in a repository file, keyed `file::test name`. */
export type OwnerMap = Readonly<Record<string, string>>

export const FLAKE_WINDOW_DAYS = 30
/** More than this many flakes in one commit is an environmental change, not a coincidence. */
export const COMMIT_FLAKE_FLAG = 5
const DAY_MS = 24 * 60 * 60 * 1000

export interface FlakeEntry {
  readonly file: string
  readonly testName: string
  readonly flakeCount: number
  readonly jobs: readonly TestJob[]
  readonly lastFlakeAt: string
  /** Flake count times the longest job duration the test flaked in. */
  readonly cost: number
  readonly owner: string | null
}

export interface FlakeReportRun {
  readonly ranAt: string
  readonly testCount: number
  readonly unownedCount: number
}

export interface FlakeReport {
  readonly entries: readonly FlakeEntry[]
  readonly run: FlakeReportRun
}

export function testKey(file: string, testName: string): string {
  return `${file}::${testName}`
}

/** Rule 3: a test that needed its retry to pass is a flake; a plain pass is not. */
export function isFlake(retry: TestRetry): boolean {
  return retry.attempt > 1 && retry.passed
}

function daysBefore(iso: string, days: number): number {
  return Date.parse(iso) - days * DAY_MS
}

/**
 * REL-1402: build the report from the stored retries only, so it cannot list a test that never
 * flaked (rule 3), drop a test that has not flaked inside the window (rule 4), and name an owner per
 * test from the repository file, listing a test with no owner as unowned (rule 5).
 */
export function buildFlakeReport(input: {
  readonly retries: readonly TestRetry[]
  readonly owners?: OwnerMap
  readonly now: string
  readonly windowDays?: number
}): FlakeReport {
  const windowDays = input.windowDays ?? FLAKE_WINDOW_DAYS
  const cutoff = daysBefore(input.now, windowDays)
  const owners = input.owners ?? {}
  const grouped = new Map<
    string,
    { file: string; testName: string; count: number; jobs: Set<TestJob>; last: string }
  >()

  for (const retry of input.retries) {
    if (!isFlake(retry)) continue
    const at = Date.parse(retry.at)
    if (Number.isNaN(at) || at < cutoff) continue
    const key = testKey(retry.file, retry.testName)
    const current = grouped.get(key) ?? {
      file: retry.file,
      testName: retry.testName,
      count: 0,
      jobs: new Set<TestJob>(),
      last: retry.at,
    }
    current.count += 1
    current.jobs.add(retry.job)
    if (Date.parse(current.last) < at) current.last = retry.at
    grouped.set(key, current)
  }

  const entries: FlakeEntry[] = []
  for (const [key, group] of grouped) {
    const jobs = [...group.jobs].sort()
    const longest = jobs.reduce((max, job) => Math.max(max, JOB_DURATION_MINUTES[job]), 0)
    entries.push({
      file: group.file,
      testName: group.testName,
      flakeCount: group.count,
      jobs,
      lastFlakeAt: group.last,
      cost: group.count * longest,
      owner: owners[key]?.trim() || null,
    })
  }

  entries.sort(
    (a, b) =>
      b.cost - a.cost ||
      b.flakeCount - a.flakeCount ||
      a.testName.localeCompare(b.testName) ||
      a.file.localeCompare(b.file),
  )

  return {
    entries,
    run: {
      ranAt: input.now,
      testCount: entries.length,
      unownedCount: entries.filter((entry) => entry.owner === null).length,
    },
  }
}

/** Rule 8 of REL-1401: one commit with more than five flakes is flagged. */
export function commitFlakeFlag(retries: readonly TestRetry[]): boolean {
  return retries.filter(isFlake).length > COMMIT_FLAKE_FLAG
}

/**
 * REL-1404: the owner has 14 days to fix, quarantine or record the flake as environmental. A missed
 * date is reported as overdue with the day count rather than dropped.
 */
export const OWNER_DUTY_DAYS = 14

export interface OwnerDuty {
  readonly key: string
  readonly owner: string | null
  readonly dueAt: string
  readonly overdueDays: number
}

export function ownerDuties(report: FlakeReport, now: string): readonly OwnerDuty[] {
  return report.entries.map((entry) => {
    const due = daysBefore(entry.lastFlakeAt, -OWNER_DUTY_DAYS)
    const overdueDays = Math.max(0, Math.floor((Date.parse(now) - due) / DAY_MS))
    return {
      key: testKey(entry.file, entry.testName),
      owner: entry.owner,
      dueAt: new Date(due).toISOString(),
      overdueDays,
    }
  })
}
