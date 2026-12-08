/**
 * Words for the pause pre-check (CAL-005), owned by the `settings-pause-precheck` lane.
 *
 * They used to sit here as a local `{ en, ar }` map, so no lane could lint them and the translations
 * page could only list this file as unchecked copy. The strings now live in
 * `@learning-hub/core/i18n/catalogs/lanes/settings-pause-precheck` (English) and its `.ar` sibling;
 * this module is the view the settings screen reads, and it keeps the hyphenated ids the refusal
 * codes use.
 */
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/settings-pause-precheck'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/settings-pause-precheck.ar'

export type PauseRejectionKey = 'invalid-day' | 'end-before-start' | 'overlaps-existing'

const PREFIX = 'pausePrecheck.'

/** The lane's keys with the lane prefix off, which is the shape this module reads. */
function short(map: Record<string, string>): Record<PauseRejectionKey, string> {
  return Object.fromEntries(
    Object.entries(map).map(([key, value]) => [
      key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key,
      value,
    ]),
  ) as Record<PauseRejectionKey, string>
}

export const PAUSE_PRECHECK_COPY: Record<'en' | 'ar', Record<PauseRejectionKey, string>> = {
  en: short(laneEn),
  ar: short(laneAr),
}

export function pauseRejectionText(key: PauseRejectionKey, locale: string): string {
  return PAUSE_PRECHECK_COPY[locale === 'ar' ? 'ar' : 'en'][key]
}
