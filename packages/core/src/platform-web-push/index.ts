/**
 * @file index.ts
 * @description Web-push delivery rules (spec 25, PLAT-1027).
 *
 * Pure, no I/O. Configuration is env-based with a public and private key plus an optional subject
 * defaulting to the project address (rule 1); the same public key is what the Settings panel serves
 * (rule 2). Delivery is best-effort: failures are logged, never thrown (rule 3), and a 410 or 404
 * removes that subscription so the set self-cleans (rule 4).
 */

/** The project contact used when no VAPID subject is configured (rule 1). */
export const DEFAULT_VAPID_SUBJECT = 'mailto:hub@learning-hub.local'

/** Push is configured only when both keys are present (rule 1, acceptance 3). */
export function isPushConfigured(env: {
  VAPID_PUBLIC_KEY?: string
  VAPID_PRIVATE_KEY?: string
}): boolean {
  return Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY)
}

/** The subject to send, falling back to the project address. */
export function vapidSubject(env: { VAPID_SUBJECT?: string }): string {
  return env.VAPID_SUBJECT ?? DEFAULT_VAPID_SUBJECT
}

/** A gone or missing subscription is removed; anything else is kept (rule 4, acceptance 1). */
export function shouldRemoveSubscription(status: number): boolean {
  return status === 404 || status === 410
}

/** A push failure never fails the job that triggered it (rule 3, acceptance 2). */
export function throwsOnDeliveryFailure(): false {
  return false
}
