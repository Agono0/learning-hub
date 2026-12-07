'use client'

/**
 * A due day, written the way the rest of the app writes a date (issue #2357).
 *
 * `overdueText` hands back the stored day key, `YYYY-MM-DD`, and the sentence that carries it used
 * to print that key: Latin digits in machine order inside an Arabic sentence, while every other date
 * on the screen went through the app's formatter and honoured the calendar and numeral preferences.
 *
 * A day key is a calendar day, not an instant, so it is rebuilt as a local date before formatting:
 * `new Date('2026-12-02')` is UTC midnight and prints as the day before anywhere west of Greenwich.
 * A key that is not a day is returned unchanged rather than formatted into a wrong date.
 */
import { currentAppLocale, formatMoment } from '@/lib/app-locale'

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

export function dueDayLabel(dayKey: string): string {
  const parts = DAY_KEY.exec(dayKey)
  if (parts === null) return dayKey
  const local = new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]))
  return formatMoment(local, currentAppLocale(), 'date') ?? dayKey
}
