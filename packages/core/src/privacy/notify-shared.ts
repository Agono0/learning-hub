/**
 * @file notify-shared.ts
 * @description What a notification says on a device more than one person uses (spec 16.46 PRO-006).
 *
 * On a shared device a notification title is public: it sits on the lock screen of a phone that is on
 * the kitchen table, and it says the name of a page, a course, or a person. So the default is generic
 * text, and showing titles is a choice made per profile rather than a global switch someone else flips.
 *
 * This module holds the default, the per profile lookup, the quiet hours check, and the sentence that
 * explains the risk next to the setting.
 */

import type { Translator } from '../i18n'

export interface QuietHours {
  /** Hour the quiet period starts, 0 to 23. */
  fromHour: number
  /** Hour it ends, 0 to 23. A period that ends before it starts runs past midnight. */
  toHour: number
}

/** What one profile chose for its notifications. */
export interface NotificationPrivacy {
  /** False means the notification says the app has something, not what it is. */
  showTitles: boolean
  /** Quiet hours in the profile's own time, or null when it has none. */
  quiet: QuietHours | null
}

/** The default on a shared device: generic text, no quiet hours (rule 1). */
export const DEFAULT_NOTIFICATION_PRIVACY: NotificationPrivacy = { showTitles: false, quiet: null }

/** The locked screen's own rules are the operating system's, not ours (rule 3). */
export const FOLLOWS_OS_LOCK_SCREEN = true

/** The settings for one profile, defaulting to generic text when the profile has never chosen (rule 2). */
export function privacyForProfile(
  prefs: Readonly<Record<string, NotificationPrivacy>>,
  profileId: string,
): NotificationPrivacy {
  return prefs[profileId] ?? DEFAULT_NOTIFICATION_PRIVACY
}

/**
 * The text a notification shows (rule 1): the title when the profile asked for titles, and the generic
 * line otherwise, so the default is safe without anyone having to change a setting.
 */
export function notificationText(
  privacy: NotificationPrivacy,
  title: string,
  t: Translator,
): string {
  return privacy.showTitles ? title : t.t('privacy.notify.generic')
}

/** True when a profile's quiet hours cover the given hour, including a period that runs past midnight. */
export function inQuietHours(quiet: QuietHours | null, hour: number): boolean {
  if (quiet === null) return false
  const h = ((Math.floor(hour) % 24) + 24) % 24
  const { fromHour, toHour } = quiet
  if (fromHour === toHour) return false
  return fromHour < toHour ? h >= fromHour && h < toHour : h >= fromHour || h < toHour
}

/** The sentence that explains the risk beside the setting (rule 6). */
export function titlesRiskNote(t: Translator): string {
  return t.t('privacy.notify.titlesRisk')
}
