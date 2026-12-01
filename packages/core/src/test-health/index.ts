/**
 * Test health (spec 22/12 REL-1401, REL-1402, REL-1405, REL-1407).
 *
 * A retry that is recorded is evidence; a retry that is hidden is a lie about
 * the suite. These helpers turn raw attempts into three things a person can act
 * on: a flake report ordered by the time each flaky test costs, a split between
 * a test that is wrong and an environment that is wrong, and a duration check
 * that says whether a suite still fits inside its job.
 */

export type TestEnv = 'local' | 'ci'

export interface TestAttempt {
  readonly file: string
  readonly test: string
  /** 1 for the first try. */
  readonly attempt: number
  readonly passed: boolean
  readonly durationMs: number
  readonly env: TestEnv
  /** The failure message, used only to classify; never stored or shown. */
  readonly error?: string
}

export interface TestSummary {
  readonly file: string
  readonly test: string
  readonly attempts: number
  readonly failures: number
  /** A test that both passed and failed in the same set of runs. */
  readonly flaky: boolean
  /** Time the retries cost, in milliseconds. */
  readonly wastedMs: number
}

/** Group attempts per test and say which ones flaked. */
export function summarizeAttempts(attempts: readonly TestAttempt[]): TestSummary[] {
  const byTest = new Map<string, TestAttempt[]>()
  for (const attempt of attempts) {
    const key = `${attempt.file}::${attempt.test}`
    const list = byTest.get(key) ?? []
    list.push(attempt)
    byTest.set(key, list)
  }
  const out: TestSummary[] = []
  for (const list of byTest.values()) {
    const first = list[0]
    if (!first) continue
    const failures = list.filter((a) => !a.passed).length
    const passes = list.filter((a) => a.passed).length
    const wastedMs = list.filter((a) => a.attempt > 1).reduce((sum, a) => sum + a.durationMs, 0)
    out.push({
      file: first.file,
      test: first.test,
      attempts: list.length,
      failures,
      flaky: failures > 0 && passes > 0,
      wastedMs,
    })
  }
  return out.sort((a, b) => a.file.localeCompare(b.file) || a.test.localeCompare(b.test))
}

export interface FlakeReportEntry extends TestSummary {
  /** The cost used for ordering: retry time plus a penalty per failure. */
  readonly cost: number
}

/**
 * The flake report (REL-1402), ordered by cost. A failure costs more than a
 * slow retry, because it is what makes someone stop trusting the suite.
 */
export function buildFlakeReport(
  attempts: readonly TestAttempt[],
  options: { topN?: number; failurePenaltyMs?: number } = {},
): FlakeReportEntry[] {
  const penalty = options.failurePenaltyMs ?? 30_000
  const entries = summarizeAttempts(attempts)
    .filter((summary) => summary.flaky || summary.failures > 0)
    .map((summary) => ({ ...summary, cost: summary.wastedMs + summary.failures * penalty }))
    .sort((a, b) => b.cost - a.cost || a.test.localeCompare(b.test))
  const topN = options.topN ?? 10
  return topN > 0 ? entries.slice(0, topN) : entries
}

export type FlakeCause = 'test' | 'environment' | 'unknown'

export interface FlakeSignal {
  readonly error?: string
  readonly env: TestEnv
  /** True when the same test passed on another machine or another run. */
  readonly passedElsewhere: boolean
}

const ENVIRONMENT_SIGNS = [
  'timeout',
  'timed out',
  'econnreset',
  'econnrefused',
  'enotfound',
  'socket hang up',
  'no space left',
  'network',
  'rate limit',
  '429',
  '503',
  'flaky connection',
]

/**
 * Tell an environment flake from a test flake (REL-1405). A network or disk
 * error on CI that passed elsewhere is the environment. A deterministic
 * assertion failure is the test. Anything else is honestly unknown, because a
 * wrong label sends the fix to the wrong place.
 */
export function classifyFlake(signal: FlakeSignal): FlakeCause {
  const error = (signal.error ?? '').toLowerCase()
  const environmental = ENVIRONMENT_SIGNS.some((sign) => error.includes(sign))
  if (environmental && signal.env === 'ci' && signal.passedElsewhere) return 'environment'
  if (error && !environmental) return 'test'
  return 'unknown'
}

export interface SuiteDuration {
  readonly suite: string
  readonly durationMs: number
}

export interface DurationCheck {
  readonly overBudget: readonly SuiteDuration[]
  readonly slowest: readonly SuiteDuration[]
  /** The share of the budget the slowest suite uses, 0-1. */
  readonly tightestShare: number
}

/**
 * Whether the suites still fit inside the job's timeout (REL-1407). A suite at
 * 80% of the budget is reported as tight, because the next feature pushes it
 * over at the worst possible moment.
 */
export function checkSuiteDurations(
  suites: readonly SuiteDuration[],
  jobBudgetMs: number,
  tightShare = 0.8,
): DurationCheck {
  const sorted = [...suites].sort((a, b) => b.durationMs - a.durationMs)
  const overBudget = sorted.filter((suite) => suite.durationMs > jobBudgetMs)
  const slowest = sorted.slice(0, 5)
  const tightestShare = sorted[0] ? Math.min(1, sorted[0].durationMs / jobBudgetMs) : 0
  const tight = tightShare > 0 && tightestShare >= tightShare
  return {
    overBudget: tight && overBudget.length === 0 ? [sorted[0]!] : overBudget,
    slowest,
    tightestShare,
  }
}

/** How many attempts a failing test may take. Never more than three. */
export const MAX_ATTEMPTS = 3

/** Whether another attempt is allowed. A passed test is never retried. */
export function shouldRetry(attempt: TestAttempt): boolean {
  return !attempt.passed && attempt.attempt < MAX_ATTEMPTS
}
