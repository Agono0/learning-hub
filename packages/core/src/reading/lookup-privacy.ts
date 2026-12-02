/**
 * Lookup privacy (spec 18.39 LKP-008). Offline unless the reader says otherwise, out loud.
 */

export interface LookupPrefs {
  /** Rule 1: offline is the default, not a setting the reader has to find. */
  onlineEnabled: boolean
}

export const DEFAULT_LOOKUP_PREFS: LookupPrefs = { onlineEnabled: false }

export type OnlinePlan =
  | { kind: 'blocked'; key: string }
  | { kind: 'needsConsent'; noticeKey: string }
  | { kind: 'allowed'; sendsHistory: false }

/**
 * Rules 1, 2, 3 and 4.
 *
 * Offline mode blocks every online step. When online is enabled, the first step still needs the reader's tap on a
 * notice, and no plan ever sends the lookup history: `sendsHistory` is false on every allowed plan, so a caller
 * cannot pass a flag that would change it.
 */
export function planOnlineLookup(prefs: LookupPrefs, consent: boolean): OnlinePlan {
  if (!prefs.onlineEnabled) return { kind: 'blocked', key: 'l6z.privacy.offline' }
  if (!consent) return { kind: 'needsConsent', noticeKey: 'l6z.privacy.onlineNotice' }
  return { kind: 'allowed', sendsHistory: false }
}

/** Rule 5: what the privacy page says about lookups, generated rather than written twice. */
export function privacyDisclosure(): { onlineCall: boolean; sendsHistory: boolean; key: string } {
  return { onlineCall: true, sendsHistory: false, key: 'l6z.privacy.page' }
}

/** Rule 6: the network test's assertion, expressed here so the test and the code share one notion. */
export function anyOnlineCall(plans: readonly OnlinePlan[]): boolean {
  return plans.some((p) => p.kind === 'allowed')
}
