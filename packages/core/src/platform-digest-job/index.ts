/**
 * @file index.ts
 * @description Weekly digest job rules (spec 25, PLAT-1026).
 *
 * Contract only. No app file reads this: it is a contract for a platform that does
 * not exist yet, and its only reader is `packages/core/tests/`.
 *
 * Pure, no I/O. The job is one-shot and externally scheduled; the server runs no timer for it
 * (rule 1). The window is the trailing seven days from job time (rule 2), delivery fans out to every
 * configured webhook URL and to browsers when VAPID keys exist (rule 3), and the digest needs only
 * the local database (rule 4).
 */

/** The summary window: the trailing 7 days from job time (rule 2, acceptance 3). */
export const DIGEST_WINDOW_DAYS = 7

const DAY_MS = 24 * 60 * 60 * 1000

/** The window start as an ISO timestamp, exactly 7 x 24 h before the job ran. */
export function digestSince(nowMs: number): string {
  return new Date(nowMs - DIGEST_WINDOW_DAYS * DAY_MS).toISOString()
}

/** Every configured URL is posted to, not just the first (rule 3, acceptance 1). */
export function digestTargets(urls: readonly string[]): string[] {
  return urls.filter((url) => url.trim() !== '')
}

/** No VAPID keys means no push, and the webhook posts still happen (acceptance 2). */
export function shouldPush(vapidConfigured: boolean): boolean {
  return vapidConfigured
}

/** The server runs no timer for the digest; cron or Task Scheduler does (rule 1, notes). */
export function runsOwnTimer(): false {
  return false
}

/** No remote state is required to build the summary (rule 4). */
export function requiresRemoteState(): false {
  return false
}
