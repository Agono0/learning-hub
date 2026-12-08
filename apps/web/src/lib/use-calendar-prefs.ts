'use client'

/**
 * The calendar preferences every surface should resolve through, rather than
 * guessing a zone, a week start or a date order on its own.
 *
 * Reads only what a surface consumes today: the zone, the day-start hour, the
 * date order, the week start and the clock cycle. The resolver also handles the week start, the weekend, the hijri
 * variant and the clock cycle, and each is added here when a surface starts to
 * use it, so a key cannot look consumed just because the resolver was told about
 * it.
 *
 * This is the single place those keys are read. A surface that reads
 * `calendar.timezone` itself decides the zone in a second place, and the two
 * places drift; `tests/calendar-zone-single-source.test.ts` fails if one does.
 */
import {
  resolveCalendarPrefs,
  type CalendarPrefs,
} from '@learning-hub/core/settings/calendar-prefs'
import { useStoredSetting } from '@/lib/settings-store'

export function useCalendarPrefs(): CalendarPrefs {
  const locale = useStoredSetting<string>('language.locale')
  const timezone = useStoredSetting<string>('calendar.timezone')
  const dayStartHour = useStoredSetting<number>('calendar.day-start-hour')
  const dateFormat = useStoredSetting<string>('calendar.date-format')
  const weekStart = useStoredSetting<string>('calendar.week-start')
  const timeFormat = useStoredSetting<string>('calendar.time-format')
  // The locale decides the default week start and weekend, so it cannot be
  // hardcoded: an Arabic reader gets Saturday, an English one Monday.
  return resolveCalendarPrefs({ timezone, dayStartHour, dateFormat, weekStart, timeFormat }, locale)
}
