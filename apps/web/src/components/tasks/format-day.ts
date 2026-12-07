/**
 * A stored `YYYY-MM-DD` day-key as the reader's own date (S3-47).
 *
 * The repeat rule's start, end and skip dates are stored as day-keys because that is what the
 * route validates and what the schedule means: a calendar day, not an instant. Showing the key
 * itself ("2026-11-01") is the one place this surface would stop being localised, and
 * `11/01/2026` is ambiguous to anyone who reads day-first, so every rendered date here goes
 * through the app's formatter: "Nov 1, 2026" in English, "١ نوفمبر ٢٠٢٦" in Arabic, digits
 * following the stored numeral preference.
 *
 * Parsed at UTC midnight and formatted in UTC, so the day never shifts under a negative offset.
 */
import { formatDate } from '@learning-hub/core/i18n/format-dates'

export function formatDayKey(
  day: string,
  locale: string,
  numerals?: string | null,
): string {
  return formatDate(
    new Date(`${day}T00:00:00Z`),
    locale,
    { dateStyle: 'medium', timeZone: 'UTC' },
    numerals,
  )
}
