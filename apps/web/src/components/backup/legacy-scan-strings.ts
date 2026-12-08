/**
 * The legacy backup scan screen's words, now owned by the `backup-legacy-scan` lane.
 *
 * The strings live in `@learning-hub/core/i18n/catalogs/lanes/backup-legacy-scan` (English) and its
 * `.ar` sibling (Arabic), so the translations page can lint them and count Arabic parity. This
 * module is only the view `LegacyScanPanel` reads: it keeps the short key names, because the panel
 * indexes them by state (`s[props.cloud.state]`, `s[props.file.status]`) and by name
 * (`s.lastSynced`, `s.flagged`).
 */
import { en as laneEn } from '@learning-hub/core/i18n/catalogs/lanes/backup-legacy-scan'
import { ar as laneAr } from '@learning-hub/core/i18n/catalogs/lanes/backup-legacy-scan.ar'

export type LegacyScanLocale = 'en' | 'ar'

const PREFIX = 'backupLegacyScan.'

/** The lane's keys with the lane prefix off, which is the shape the panel indexes. */
function short(map: Record<string, string>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(map).map(([key, value]) => [
      key.startsWith(PREFIX) ? key.slice(PREFIX.length) : key,
      value,
    ]),
  )
}

export const LEGACY_SCAN_STRINGS: Record<LegacyScanLocale, Record<string, string>> = {
  en: short(laneEn),
  ar: short(laneAr),
}

/** Fill `{tables}` and `{rows}` into the `flagged` sentence. */
export function fillScan(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ''))
}
