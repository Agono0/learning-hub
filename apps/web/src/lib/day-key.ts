import { formatDate } from '@learning-hub/core/i18n/index'

/**
 * The Today header prints a date, not the storage key it is derived from.
 *
 * `dateKey` is the dashboard payload's `YYYY-MM-DD`. The day is built at noon in
 * the reader's own zone so no offset can roll it back a day, and formatted in
 * their locale. A key this cannot read comes back unchanged rather than as
 * "Invalid Date".
 */
export function formatDayKey(dateKey: string, locale: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return dateKey
  const date = new Date(`${dateKey}T12:00:00`)
  if (Number.isNaN(date.getTime())) return dateKey
  return formatDate(date, locale, { weekday: 'long', month: 'long', day: 'numeric' })
}
