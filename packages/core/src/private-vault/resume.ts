/**
 * Coming back after an outage (ENC-434). Pure policy: a fixed order, the person pressing
 * nothing, and a failure that resumes from its own step rather than from the beginning.
 */

/** ENC-434 rule 1: the order, and it does not vary. */
export type ResumeStep = 'key-state' | 'queue-replay' | 'catch-up'

export const RESUME_STEPS: readonly ResumeStep[] = ['key-state', 'queue-replay', 'catch-up']

/** ENC-434 rules 2 and 3: key state first, then the person's own edits, then other people's. */
export function resumeOrder(): readonly ResumeStep[] {
  return RESUME_STEPS
}

/** ENC-434 rule 5: a failure stops the sequence and retries from that step. */
export function resumeFrom(failedStep: ResumeStep): readonly ResumeStep[] {
  const index = RESUME_STEPS.indexOf(failedStep)
  return RESUME_STEPS.slice(index < 0 ? 0 : index)
}

/** ENC-434 rule 4: the resume runs in the background and no modal blocks the app. */
export function blocksWithModal(): false {
  return false
}

/** ENC-434 rule 6: past thirty seconds the catch up summary is shown when it finishes. */
export const RESUME_SUMMARY_AFTER_MS = 30_000

export function showsSummary(elapsedMs: number): boolean {
  return elapsedMs >= RESUME_SUMMARY_AFTER_MS
}

/** ENC-434 rule 7: one notice when it completes, and nothing while it runs. */
export function noticesWhileRunning(): 0 {
  return 0
}

export function noticesOnCompletion(): 1 {
  return 1
}

/** The completion notice template. */
export function completionNotice(): { template: 'privatevault.resume.done' } {
  return { template: 'privatevault.resume.done' }
}

/** ENC-434 rule 5: the retry backs off instead of hammering the service. */
export function retryDelayMs(attempt: number): number {
  const n = Math.max(0, Math.trunc(attempt))
  return Math.min(60_000, 1_000 * 2 ** n)
}
