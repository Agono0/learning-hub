/**
 * Share sheet performance and cold start (spec 17.03, SHR-008).
 *
 * The sheet is the one surface where a slow start loses the thought, so its budget is explicit: the
 * sheet is interactive within 800 ms from a cold process, and an open slower than 1.5 s leaves a
 * trace id behind. It also must not wait for the account: the language comes from the device when the
 * account settings are not loaded yet, because a share is not a good moment to fetch settings.
 */

export const SHEET_INTERACTIVE_MS = 800
export const SLOW_OPEN_MS = 1500

/** Whether an open met the target. The measure is the time until the save button responds. */
export function withinTarget(elapsedMs: number): boolean {
  return elapsedMs >= 0 && elapsedMs <= SHEET_INTERACTIVE_MS
}

/** What the sheet is allowed to initialise: no database, no sync engine, theme tokens only (rule 2). */
export function initialisation(): { database: false; sync: false; theme: 'tokens' } {
  return { database: false, sync: false, theme: 'tokens' }
}

/** An open over 1.5 s leaves a trace id, so a slow device can be found later (rule 5). */
export function slowOpen(elapsedMs: number): { log: boolean; template: string | null } {
  if (elapsedMs > SLOW_OPEN_MS) return { log: true, template: 'capture.share.slowOpen' }
  return { log: false, template: null }
}

/** The device language is used until the account settings arrive (rule 4). */
export function languageSource(
  t: (key: string) => string,
  accountSettingsLoaded: boolean,
  deviceLocale: string,
): string {
  return accountSettingsLoaded ? t('cap.i18n.core.languageSource.account') : deviceLocale
}

/**
 * A share that arrives while the app is updating is handled by the running version and delivered
 * after the update, so the payload is never lost to a restart (rule 3).
 */
export function duringUpdate(
  payloadVersion: string,
  runningVersion: string,
): {
  handledBy: string
  deliveredAfterUpdate: boolean
} {
  const differs = payloadVersion !== runningVersion
  return { handledBy: runningVersion, deliveredAfterUpdate: differs }
}
