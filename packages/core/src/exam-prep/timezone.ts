/**
 * @file timezone.ts
 * @description An exam in a different zone from the person taking it (spec 19, PLN-272).
 *
 * An exam is an instant, not a wall-clock time. The screen has to say two things at once: the
 * exam's own local time, which is what the exam hall means, and the same instant in the
 * person's planning zone, which is what their calendar means. When those two land on
 * different days the screen has to say that too, because "the exam is tomorrow" being false
 * on one of the two clocks is exactly how somebody misses it.
 *
 * Zone math is real: `Intl` with the zone name, never a fixed offset, so a zone that shifts
 * under a daylight-saving rule behaves the way the person's phone will.
 */
import { createTranslator } from '../i18n'
import { zoneDayKey, zoneOffsetEastMinutes } from '../planner/timezone'

/** The fields of an exam that matter here (the row also carries the usual ids and notes). */
export interface ExamZoneFields {
  /** Local date at the exam, `YYYY-MM-DD`. */
  date: string
  /** Local start time at the exam, `HH:mm`. */
  time: string
  /** The exam's own zone. Null when whoever entered it did not say (rule 7). */
  timeZone?: string | null
}

/** Did the exam state its zone? Rule 7 turns an unstated zone into a labelled assumption. */
export function zoneWasStated(exam: ExamZoneFields): boolean {
  return typeof exam.timeZone === 'string' && exam.timeZone.trim() !== ''
}

/** The zone an exam is actually interpreted in: its own, or the planning zone when unstated. */
export function effectiveExamZone(exam: ExamZoneFields, planningZone: string): string {
  return zoneWasStated(exam) ? (exam.timeZone as string) : planningZone
}

/**
 * Turn a wall-clock date and time in a zone into an instant.
 *
 * Two passes, because the offset depends on the instant and the instant depends on the
 * offset: guess with the offset at the naive time, then correct once with the offset at the
 * guessed instant. That is enough for every real zone, including the ones that shift by an
 * hour on the day in question.
 */
export function wallClockToInstant(date: string, time: string, timeZone: string): number {
  const naive = Date.parse(`${date}T${time.length === 5 ? `${time}:00` : time}Z`)
  if (Number.isNaN(naive)) return Number.NaN
  let guess = naive
  for (let pass = 0; pass < 2; pass += 1) {
    guess = naive - zoneOffsetEastMinutes(new Date(guess), timeZone) * 60_000
  }
  return guess
}

/**
 * The instant the countdown counts to (rule 2): the exam's own moment, not a local midnight.
 * A person who travels after booking does not move their exam.
 */
export function examInstant(exam: ExamZoneFields, planningZone: string): number {
  return wallClockToInstant(exam.date, exam.time, effectiveExamZone(exam, planningZone))
}

export interface ExamTimes {
  /** The exam's own time, e.g. "09:00 Asia/Tokyo". */
  examLine: string
  /** The same instant in the person's planning zone, labelled with that zone. */
  localLine: string
  /** Only when the two zones put the exam on different days (rule 4). */
  dayLine: string | null
  /** Only when the exam stated no zone (rule 7). */
  zoneNote: string | null
  /** The instant, so a countdown has one number to count to. */
  instant: number
}

function formatInZone(instant: number, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(instant))
}

function dateInZone(instant: number, timeZone: string, locale: string): string {
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar' : 'en-GB', {
    timeZone,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(instant))
}

/**
 * Both times, labelled, plus the day line when they disagree (rules 3 and 4).
 *
 * The day comparison uses the planning zone's day against the exam zone's day for the same
 * instant, so it is a statement about those two zones and not about the device.
 */
export function examTimes(exam: ExamZoneFields, planningZone: string, locale = 'en'): ExamTimes {
  const t = createTranslator(locale)
  const zone = effectiveExamZone(exam, planningZone)
  const instant = examInstant(exam, planningZone)
  const examLine = t.t('l26.tz.examLine', {
    time: formatInZone(instant, zone, locale),
    zone,
  })
  const localLine = t.t('l26.tz.localLine', {
    time: formatInZone(instant, planningZone, locale),
    zone: planningZone,
  })
  const examDay = zoneDayKey(new Date(instant), zone)
  const planningDay = zoneDayKey(new Date(instant), planningZone)
  const dayLine =
    examDay === planningDay
      ? null
      : t.t('l26.tz.dayLine', {
          examDay: dateInZone(instant, zone, locale),
          localDay: dateInZone(instant, planningZone, locale),
        })
  const zoneNote = zoneWasStated(exam) ? null : t.t('l26.tz.zoneUnstated', { zone })
  return { examLine, localLine, dayLine, zoneNote, instant }
}

/**
 * The last study day for a plan built around the exam (rule 5): the day before the exam in the
 * person's own zone, which is not always the day before the exam's own date.
 */
export function lastStudyDay(exam: ExamZoneFields, planningZone: string): string {
  const instant = examInstant(exam, planningZone)
  const dayBefore = new Date(instant - 24 * 60 * 60 * 1000)
  return zoneDayKey(dayBefore, planningZone)
}

/**
 * When a reminder for the exam should fire (rule 6): computed in the person's zone, and the
 * body states the exam's own zone so the time it names is not the one in the reminder.
 */
export function examReminder(
  exam: ExamZoneFields,
  planningZone: string,
  minutesBefore: number,
  locale = 'en',
): { fireAt: number; body: string } {
  const instant = examInstant(exam, planningZone)
  const zone = effectiveExamZone(exam, planningZone)
  return {
    fireAt: instant - minutesBefore * 60_000,
    body: createTranslator(locale).t('l26.tz.reminderBody', {
      time: formatInZone(instant, zone, locale),
      zone,
      localTime: formatInZone(instant, planningZone, locale),
      planningZone,
    }),
  }
}
