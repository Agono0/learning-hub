'use client'

/**
 * The calendar preferences every surface should resolve through, rather than
 * guessing a zone, a week start or a date order on its own.
 *
 * Reads only what a surface consumes today: the zone and the date order. The
 * resolver also handles the week start, the weekend, the hijri variant and the
 * clock cycle, and each is added here when a surface starts to use it, so a key
 * cannot look consumed just because the resolver was told about it.
 */
import { resolveCalendarPrefs, type CalendarPrefs } from '@learning-hub/core'
import { useStoredSetting } from '@/lib/settings-store'

export function useCalendarPrefs(): CalendarPrefs {
  const timezone = useStoredSetting<string>('calendar.timezone')
  const dateFormat = useStoredSetting<string>('calendar.date-format')
  return resolveCalendarPrefs({ timezone, dateFormat }, 'en')
}
