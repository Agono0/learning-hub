/**
 * How a measurement's instant is written on a diagnostics screen.
 *
 * The instant is stored in UTC and stays in UTC on the screen, because two measurements a reader
 * compares were taken in the same frame, and the zone is spelled out rather than implied. What
 * changes with the interface language is the day and the clock, which go through the same formatters
 * the rest of the app uses: an Arabic reader should not have to read `2026-12-02 02:20` as a date.
 *
 * Digits stay Latin (spec 13.11: UI chrome keeps Western digits next to Latin timers and counts).
 */
import { formatDate, formatTime } from '@learning-hub/core/i18n/index'

export function measuredAtText(locale: string, iso: string): string {
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return iso
  const day = formatDate(
    at,
    locale,
    { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' },
    'latn',
  )
  const clock = formatTime(at, locale, { timeZone: 'UTC' }, 'latn')
  return `${day} ${clock}`
}
