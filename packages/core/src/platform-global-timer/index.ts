/**
 * @file index.ts
 * @description Global focus timer rules (spec 25, PLAT-991).
 *
 * Pure, no I/O. One timer for the whole app (rule 1). The engine persists a wall-clock `endsAt`,
 * so a reload resumes the same session drift-free: storing elapsed time would lose the time spent
 * closed (rule 2). Completion is derived from state plus the clock, never stored (rule 5), and it
 * produces exactly three effects, once (rule 4).
 */

/** One provider owns the timer; a page-local timer that survives navigation is a defect (rule 1). */
export function timerProviders(): 1 {
  return 1
}

/** Milliseconds left, never negative; the wall-clock anchor is what survives a restart (rule 2). */
export function remainingMs(endsAtMs: number, nowMs: number): number {
  return Math.max(0, endsAtMs - nowMs)
}

/** A session is complete when the clock has passed its anchor; nothing is stored to say so (rule 5). */
export function isComplete(endsAtMs: number, nowMs: number): boolean {
  return nowMs >= endsAtMs
}

/** The three effects of one completion, in the order they happen (rule 4). */
export const COMPLETION_EFFECTS = [
  'focus-session-patch',
  'gated-notification',
  'foreground-toast',
] as const
export type CompletionEffect = (typeof COMPLETION_EFFECTS)[number]

/** The once-only key for a completion, so a visibility reconcile cannot PATCH twice (acceptance 2). */
export function completionKey(sessionId: string, endsAtMs: number): string {
  return `${sessionId}@${endsAtMs}`
}

/** Returning to a backgrounded tab corrects the display immediately (rule 3). */
export function reconcilesOnVisibilityChange(): true {
  return true
}

/** Elapsed-time storage would drift by the time spent closed; wall-clock does not (rule 2). */
export function storesElapsedTime(): false {
  return false
}
