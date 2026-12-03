/**
 * A study plan as a calendar (spec 20, LMS-208). Pure logic: no I/O, no clock read - the caller
 * supplies the first day - and no access decision. One event per lesson, placed on its week's day,
 * so a learner can put the plan into whatever calendar they already use.
 */

import type { StudyPlan } from './study-plan'

export interface IcsOptions {
  /** First day of week 1, as YYYY-MM-DD. Nothing is inferred from today's date. */
  startDate: string
  /** Name of the course, used in each event's title and description. */
  courseTitle: string
  /** Day of the week each week's lessons sit on, 0 = Sunday. Defaults to 0. */
  weekDay?: number
  /** Hour the event starts, 0-23. Defaults to 9. */
  hour?: number
}

const pad = (value: number) => String(value).padStart(2, '0')

/** RFC 5545 escaping: backslash, semicolon, comma and newlines inside a text value. */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function parseDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) throw new Error(`startDate must be YYYY-MM-DD, got "${iso}"`)
  return new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])))
}

function stamp(date: Date, hour: number): string {
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(hour)}0000`
}

/**
 * Builds one VEVENT per planned lesson. The plan already says which week each lesson belongs to;
 * this only decides which day of that week it sits on, and it says so in the event.
 */
export function studyPlanToIcs(plan: StudyPlan, options: IcsOptions): string {
  const start = parseDate(options.startDate)
  const weekDay = options.weekDay ?? 0
  const hour = options.hour ?? 9
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Learning Hub//Study plan//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ]

  for (const week of plan.weeks) {
    for (const lesson of week.lessons) {
      const day = new Date(start.getTime())
      day.setUTCDate(start.getUTCDate() + (week.week - 1) * 7 + weekDay)
      const begin = stamp(day, hour)
      const end = stamp(day, Math.min(23, hour + Math.max(1, Math.ceil(lesson.minutes / 60))))
      lines.push(
        'BEGIN:VEVENT',
        `UID:study-plan-${options.courseTitle.length}-${week.week}-${lesson.position}@learning-hub`,
        `DTSTAMP:${stamp(start, 0)}`,
        `DTSTART:${begin}`,
        `DTEND:${end}`,
        `SUMMARY:${escapeIcsText(`${lesson.lessonTitle} (${options.courseTitle})`)}`,
        `DESCRIPTION:${escapeIcsText(
          `Week ${week.week}, ${lesson.minutes} min. Module: ${lesson.moduleTitle}. Lesson ${lesson.position}.`,
        )}`,
        'END:VEVENT',
      )
    }
  }
  lines.push('END:VCALENDAR')
  return `${lines.join('\r\n')}\r\n`
}
