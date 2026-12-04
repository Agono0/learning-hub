/**
 * A suite that finishes inside its job (spec 22.12, REL-1407).
 *
 * Every measured job records its suite duration and its slowest 20 tests (rule 1). A suite above 70
 * percent of its job timeout is flagged, because the margin is what keeps a flake from becoming a
 * timeout (rule 2). A unit test above 30 seconds is flagged, since a unit test that slow is usually
 * doing integration work (rule 4). The measurement never changes a timeout by itself; a timeout
 * change is a reviewed change and the recorded duration is what a reviewer sees (rule 5). The report
 * names the jobs it did not measure rather than leaving them out (rule 7), and it prints durations,
 * not percentages alone, so the actual margin is visible (rule 8).
 */

export const SUITE_FLAG_RATIO = 0.7
export const SLOW_UNIT_TEST_SECONDS = 30
export const SLOWEST_LIST_SIZE = 20

export interface SlowTest {
  readonly file: string
  readonly testName: string
  readonly seconds: number
}

export interface SuiteRun {
  readonly commit: string
  readonly job: string
  readonly durationSeconds: number
  readonly timeoutSeconds: number
  readonly slowest: readonly SlowTest[]
}

export interface SuiteEntry {
  readonly commit: string
  readonly job: string
  readonly durationSeconds: number
  readonly timeoutSeconds: number
  /** Seconds left before the job timeout, which is the margin a reader needs. */
  readonly marginSeconds: number
  readonly ratio: number
  readonly flagged: boolean
  readonly slowest: readonly SlowTest[]
  readonly slowUnitTests: readonly SlowTest[]
  /** Rule 5: the recorded timeout, never a value this module computed. */
  readonly timeoutChangedByMeasurement: false
}

export interface SuiteReport {
  readonly entries: readonly SuiteEntry[]
  /** Rule 7: jobs with no measurement are named, not omitted. */
  readonly unmeasured: readonly string[]
  readonly flaggedJobs: readonly string[]
}

/** Rule 1: keep the slowest tests, capped, in duration order. */
export function slowestTests(tests: readonly SlowTest[]): readonly SlowTest[] {
  return [...tests]
    .filter((test) => Number.isFinite(test.seconds) && test.seconds >= 0)
    .sort((a, b) => b.seconds - a.seconds || a.testName.localeCompare(b.testName))
    .slice(0, SLOWEST_LIST_SIZE)
}

export function recordSuiteRun(run: SuiteRun): SuiteRun {
  if (!(run.timeoutSeconds > 0)) throw new Error('a suite run carries the job timeout it ran under')
  if (!(run.durationSeconds >= 0)) throw new Error('a suite duration is not negative')
  return {
    commit: run.commit,
    job: run.job,
    durationSeconds: run.durationSeconds,
    timeoutSeconds: run.timeoutSeconds,
    slowest: slowestTests(run.slowest),
  }
}

/**
 * Rules 2 to 8: flag the suite on its margin, flag a slow unit test, and name the jobs that were not
 * measured. `jobs` is the full list the pipeline runs, so an absent job shows as unmeasured.
 */
export function suiteReport(runs: readonly SuiteRun[], jobs: readonly string[]): SuiteReport {
  const entries: SuiteEntry[] = runs.map((run) => {
    const ratio = run.durationSeconds / run.timeoutSeconds
    const slow = slowestTests(run.slowest)
    return {
      commit: run.commit,
      job: run.job,
      durationSeconds: run.durationSeconds,
      timeoutSeconds: run.timeoutSeconds,
      marginSeconds: run.timeoutSeconds - run.durationSeconds,
      ratio,
      flagged: ratio > SUITE_FLAG_RATIO,
      slowest: slow,
      slowUnitTests:
        run.job === 'unit' ? slow.filter((test) => test.seconds > SLOW_UNIT_TEST_SECONDS) : [],
      timeoutChangedByMeasurement: false,
    }
  })
  entries.sort((a, b) => b.ratio - a.ratio || a.job.localeCompare(b.job))

  const measured = new Set(runs.map((run) => run.job))
  return {
    entries,
    unmeasured: jobs.filter((job) => !measured.has(job)),
    flaggedJobs: entries.filter((entry) => entry.flagged).map((entry) => entry.job),
  }
}
