/**
 * A duration a person reads: "45 min" under an hour, "2 h" on the hour, "2 h 05 min" past it
 * (AMB-907 rule 5 wording).
 *
 * The digits are the reader's, so each number goes through `formatAppNumber` rather than being
 * interpolated as a JavaScript number, which writes Latin digits on a screen whose other numbers
 * are Arabic-Indic. The same phrase was built twice, in `StudyLogPanel` and `FocusMetricsSection`,
 * with the minutes padded by hand; this is the one copy.
 */
import { formatAppNumber } from '@/lib/format'

export function formatDurationLabel(minutes: number): string {
  if (minutes < 60) return `${formatAppNumber(minutes)} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  if (rest === 0) return `${formatAppNumber(hours)} h`
  const padded = formatAppNumber(rest, { minimumIntegerDigits: 2, useGrouping: false })
  return `${formatAppNumber(hours)} h ${padded} min`
}
