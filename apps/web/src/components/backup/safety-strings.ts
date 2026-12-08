/**
 * Words for the safety copies screen, owned by the `backup-safety` lane.
 *
 * They used to be a local `{ en, ar }` map here, which no lane could lint and which the translations
 * page could only list as unchecked copy. The strings now live in
 * `@learning-hub/core/i18n/catalogs/lanes/backup-safety` (English) and its `.ar` sibling; this module
 * is the view the screen reads, and it keeps the short key names the screen passes to `fill`.
 */
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/backup-safety'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/backup-safety.ar'

export type SafetyLocale = 'en' | 'ar'

const PREFIX = 'backupSafety.'

/** The lane's keys with the lane prefix off, which is the shape the screen reads. */
function short(map: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(map).map(([key, value]) => [
      key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key,
      value,
    ]),
  )
}

export const SAFETY_STRINGS: Record<SafetyLocale, Record<string, string>> = {
  en: short(laneEn),
  ar: short(laneAr),
}

/**
 * Writes one number into a template. The caller passes the app's number formatter so the digits
 * follow the member's numerals preference; left out, the number is written as it always was.
 */
export function fill(
  template: string,
  n: number,
  format: (value: number) => string = String,
): string {
  return template.replace('{n}', format(n))
}
