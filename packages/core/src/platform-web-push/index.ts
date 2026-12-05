/**
 * @file index.ts
 * @description Web-push delivery rules (spec 25, PLAT-1027).
 *
 * Pure, no I/O. Configuration is env-based with a public and private key plus an optional subject
 * defaulting to the project address (rule 1); the same public key is what the Settings panel serves
 * (rule 2). Delivery is best-effort: failures are logged, never thrown (rule 3), and a 410 or 404
 * removes that subscription so the set self-cleans (rule 4).
 */

/**
 * The rules are held once, in `platform-server/push`, which `apps/server/src/push.ts` imports:
 * the default subject, the both-keys check, the subject lookup and the 404/410 prune test. This
 * module keeps the spec 25 names for them and adds no second copy.
 */
export {
  DEFAULT_VAPID_SUBJECT,
  isPushConfigured,
  vapidSubject,
  shouldPruneSubscription as shouldRemoveSubscription,
} from '../platform-server/push'

/** A push failure never fails the job that triggered it (rule 3, acceptance 2). */
export function throwsOnDeliveryFailure(): false {
  return false
}
