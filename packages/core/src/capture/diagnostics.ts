/**
 * Diagnostics and the self test (spec 17.06, CAP-010).
 *
 * The last twenty attempts are listed with stage timings and error codes and never with content. The
 * self test writes into a hidden test destination and deletes what it made. A failing stage names the
 * stage and the code, not a stack trace, and the report is copyable text that nothing uploads.
 */

export const DIAGNOSTIC_HISTORY = 20
export const SELF_TEST_DESTINATION = 'capture-self-test'

export interface Attempt {
  id: string
  kind: string
  byteSize: number
  timings: { stage: string; ms: number }[]
  code: string | null
}

/** No content in the list: kind, size, timing and code only (rule 1). */
export function diagnosticRow(attempt: Attempt): {
  kind: string
  byteSize: number
  ms: number
  code: string | null
  content: null
} {
  return {
    kind: attempt.kind,
    byteSize: attempt.byteSize,
    ms: attempt.timings.reduce((total, t) => total + t.ms, 0),
    code: attempt.code,
    content: null,
  }
}

/** The newest twenty attempts, oldest dropped (rule 1). */
export function recentAttempts(attempts: Attempt[]): Attempt[] {
  return [...attempts].slice(-DIAGNOSTIC_HISTORY)
}

/** The self test writes to a hidden destination and deletes what it made (rule 2). */
export function selfTestPlan(kinds: string[]): {
  destination: string
  creates: string[]
  cleanup: true
  hidden: true
} {
  return { destination: SELF_TEST_DESTINATION, creates: kinds, cleanup: true, hidden: true }
}

/** A failure names the stage and the code, never a stack (rule 3). */
export function failureLine(
  stage: string,
  code: string,
  stack: string | null,
): {
  line: string
  stack: null
} {
  return { line: `${stage}:${code}`, stack: stack === null ? null : null }
}

/** The report is plain text the person can copy (rule 4), and nothing uploads it (rule 5). */
export function reportText(attempts: Attempt[]): { text: string; uploaded: false } {
  const lines = recentAttempts(attempts).map((attempt) => {
    const row = diagnosticRow(attempt)
    return `${row.kind} ${row.byteSize}B ${row.ms}ms ${row.code ?? 'ok'}`
  })
  return { text: lines.join('\n'), uploaded: false }
}

/** Bytes the outbox attempts hold in total: the sizes already in the list, never their content. */
export function outboxBytes(attempts: Attempt[]): number {
  return attempts.reduce((total, attempt) => total + Math.max(0, attempt.byteSize), 0)
}

/**
 * The sizes shown beside the attempt list: the outbox and the share handoff container. A size that
 * could not be read is null and is not shown as zero.
 */
export function storageLines(
  attempts: Attempt[],
  handoffBytes: number | null,
): { outboxBytes: number; handoffBytes: number | null } {
  return {
    outboxBytes: outboxBytes(attempts),
    handoffBytes: handoffBytes !== null && Number.isFinite(handoffBytes) ? handoffBytes : null,
  }
}
