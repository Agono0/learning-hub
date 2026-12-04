/**
 * Environment flakes told apart from test flakes (spec 22.12, REL-1405).
 *
 * A flake blamed on the environment must name the signal that shows it: a port collision, a timeout
 * above the job's median, a network error, or a resource limit message (rule 1). The signal is
 * recorded with the retry so the classification is data rather than a later opinion (rule 2). Three
 * environmental classifications in 30 days escalate to the owner, because the environment is then
 * the defect (rule 3). A classification never suppresses the test; it only changes which queue the
 * work lands in (rule 4), so the record has no suppression field at all. A timeout counts as
 * environmental only when the test's own duration is within its normal range, so a slow test is not
 * excused as a slow machine (rule 5). The evidence is a signal name and a value, never a log excerpt
 * (rule 8), and a value long enough to be pasted output is refused.
 */

export const FLAKE_SIGNALS = [
  'port-collision',
  'timeout-above-median',
  'network-error',
  'resource-limit',
] as const

export type FlakeSignal = (typeof FLAKE_SIGNALS)[number]

export interface FlakeClassification {
  readonly retryKey: string
  readonly signal: FlakeSignal
  /** A short signal value: a port number, a duration, an error code. Never a log excerpt. */
  readonly value: string
  readonly classifiedBy: string
  readonly at: string
  /** Rule 4: this changes the queue, never the result. There is no suppression field. */
  readonly environmental: boolean
}

export const ESCALATE_AFTER = 3
export const SIGNAL_WINDOW_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000
const MAX_VALUE_LENGTH = 200

export function isFlakeSignal(value: string): value is FlakeSignal {
  return (FLAKE_SIGNALS as readonly string[]).includes(value)
}

/**
 * Rule 5: a timeout is only environmental when the test finished inside its own normal range, so a
 * test that got slower is not excused as a slow machine.
 */
export function timeoutIsEnvironmental(input: {
  readonly durationMs: number
  readonly medianMs: number
}): boolean {
  if (!(input.medianMs > 0)) return false
  return input.durationMs <= input.medianMs
}

/**
 * Rules 1, 2, 5 and 8: record the signal with the retry. An unknown signal, an empty value, a
 * multi-line value or one long enough to be pasted output is refused rather than stored.
 */
export function classifyFlake(input: {
  readonly retryKey: string
  readonly signal: string
  readonly value: string
  readonly classifiedBy: string
  readonly at: string
  readonly durationMs?: number
  readonly medianMs?: number
}): FlakeClassification {
  if (!isFlakeSignal(input.signal)) {
    throw new Error(`unknown flake signal: ${input.signal}`)
  }
  const value = input.value.trim()
  if (value.length === 0 || value.length > MAX_VALUE_LENGTH || /[\r\n]/.test(value)) {
    throw new Error('a flake signal carries a short value, never a log excerpt')
  }
  if (input.classifiedBy.trim().length === 0) {
    throw new Error('a classification names who or what classified it')
  }
  if (Number.isNaN(Date.parse(input.at))) throw new Error('a classification carries an instant')

  const environmental =
    input.signal === 'timeout-above-median'
      ? timeoutIsEnvironmental({
          durationMs: input.durationMs ?? Number.POSITIVE_INFINITY,
          medianMs: input.medianMs ?? 0,
        })
      : true

  return {
    retryKey: input.retryKey,
    signal: input.signal,
    value,
    classifiedBy: input.classifiedBy.trim(),
    at: input.at,
    environmental,
  }
}

export interface SignalEscalation {
  readonly retryKey: string
  readonly count: number
  readonly lastAt: string
}

/** Rule 3: three environmental classifications inside the window escalate to the owner. */
export function signalEscalations(
  classifications: readonly FlakeClassification[],
  input: { readonly now: string; readonly windowDays?: number },
): readonly SignalEscalation[] {
  const cutoff = Date.parse(input.now) - (input.windowDays ?? SIGNAL_WINDOW_DAYS) * DAY_MS
  const grouped = new Map<string, { count: number; lastAt: string }>()
  for (const item of classifications) {
    if (!item.environmental) continue
    const at = Date.parse(item.at)
    if (Number.isNaN(at) || at < cutoff) continue
    const current = grouped.get(item.retryKey) ?? { count: 0, lastAt: item.at }
    current.count += 1
    if (Date.parse(current.lastAt) < at) current.lastAt = item.at
    grouped.set(item.retryKey, current)
  }
  const out: SignalEscalation[] = []
  for (const [retryKey, group] of grouped) {
    if (group.count >= ESCALATE_AFTER) {
      out.push({ retryKey, count: group.count, lastAt: group.lastAt })
    }
  }
  out.sort((a, b) => b.count - a.count || a.retryKey.localeCompare(b.retryKey))
  return out
}

/** Rule 6: the report shows the test and environment split per job, so a bad runner is visible. */
export function splitByJob(
  classifications: readonly FlakeClassification[],
  jobOf: (retryKey: string) => string | undefined,
): readonly {
  readonly job: string
  readonly testFlakes: number
  readonly environmentFlakes: number
}[] {
  const grouped = new Map<string, { testFlakes: number; environmentFlakes: number }>()
  for (const item of classifications) {
    const job = jobOf(item.retryKey) ?? 'unknown'
    const current = grouped.get(job) ?? { testFlakes: 0, environmentFlakes: 0 }
    if (item.environmental) current.environmentFlakes += 1
    else current.testFlakes += 1
    grouped.set(job, current)
  }
  const out = [...grouped].map(([job, counts]) => ({ job, ...counts }))
  out.sort((a, b) => a.job.localeCompare(b.job))
  return out
}
