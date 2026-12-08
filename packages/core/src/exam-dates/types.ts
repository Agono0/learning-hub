/**
 * Regional calendars and exam dates (spec 24/06 ARE-080 to ARE-082).
 *
 * Everything here is user-entered or workspace-shared data. The app ships no
 * national calendar data: none has been fetched, and guessing school systems
 * would be wrong somewhere (ARE-081 rule 2). Region tags are free text chosen
 * by the author, never an enum.
 */

/** An exam date as the learner writes it, before it has an id. */
export interface ExamDateDraft {
  title: string
  /** ISO day key (YYYY-MM-DD). All-day exam dates never shift across zones (ARE-080 rule 1). */
  date: string
  /** Optional start clock, HH:MM in `zoneId`; null for an all-day date. */
  time: string | null
  /** IANA zone id the date is read in, or null to follow the reader's zone. */
  zoneId: string | null
  /** The profile this date sits for, when linked (ARE-080 rule 2). */
  profileId: number | null
  notes: string
  /** Relative weight when one plan splits capacity across exams (ARE-082 rule 3). */
  weight: number
}

export interface ExamDate extends ExamDateDraft {
  id: number
  /**
   * Workspace that shared this date; members see it read-only (ARE-080 rule 3).
   *
   * It is not on the draft on purpose. The repo writes it from the caller's scope, so a draft that
   * also carried it was a second source of truth that lost silently: createExamDate overwrote it
   * with `opts.workspaceId` and a caller that set only the draft got an unshared row.
   */
  workspaceId: string | null
  /** Set when the date has passed and the row moved to history (ARE-082 rule 4). */
  archivedAt: string | null
  createdAt: string
}

/** One named period of an academic calendar: a term, a break, an exam window. */
export interface AcademicPeriodDraft {
  nameEn: string
  nameAr: string
  /** ISO day keys, inclusive; start never after end. */
  startDate: string
  endDate: string
}

export interface AcademicPeriod extends AcademicPeriodDraft {
  id: number
  calendarId: number
  position: number
}

export interface AcademicCalendarDraft {
  nameEn: string
  nameAr: string
  /** Free text chosen by the author (ARE-081 rule 1). */
  regionTag: string
  /** One line on where the calendar came from; shared calendars say so. */
  sourceNote: string
  periods: readonly AcademicPeriodDraft[]
}

export interface AcademicCalendar extends Omit<AcademicCalendarDraft, 'periods'> {
  id: number
  /** Matches the newest snapshot, like profiles (ARE-081 rule 4, ARE-006). */
  version: number
  createdAt: string
  updatedAt: string
}

/** A calendar with its period rows, the shape list and get return. */
export interface AcademicCalendarWithPeriods {
  calendar: AcademicCalendar
  periods: AcademicPeriod[]
}
