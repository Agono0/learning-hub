/**
 * How a set of courses reads as a whole (spec 20/21, LMS-208). Pure logic: no I/O, no clock, no
 * access decision. It runs the same outline checks over many courses and ranks them worst first, so
 * an author can see which courses need attention instead of opening them one at a time.
 */

import {
  auditCourseOutline,
  type CourseOutline,
  type OutlineFinding,
  type OutlineSeverity,
} from './outline'

export interface CourseHealthInput {
  courseId: number
  outline: CourseOutline
}

export interface CourseHealthRow {
  courseId: number
  title: string
  lessons: number
  cards: number
  minutes: number
  blocking: number
  warnings: number
  notes: number
  findings: OutlineFinding[]
}

export interface OutlineHealth {
  courses: number
  lessons: number
  cards: number
  minutes: number
  coursesWithBlocking: number
  coursesWithWarnings: number
  bySeverity: Record<OutlineSeverity, number>
  /** Worst first: blocking, then warnings, then notes; ties keep the caller's order. */
  rows: CourseHealthRow[]
}

const weight = (row: CourseHealthRow) => row.blocking * 1000 + row.warnings * 10 + row.notes

/** Audits every course given and ranks them, worst first. An empty list is a valid answer. */
export function summariseOutlineHealth(inputs: CourseHealthInput[]): OutlineHealth {
  const rows: CourseHealthRow[] = inputs.map((input) => {
    const findings = auditCourseOutline(input.outline)
    const count = (severity: OutlineSeverity) =>
      findings.filter((finding) => finding.severity === severity).length
    return {
      courseId: input.courseId,
      title: input.outline.title,
      lessons: input.outline.lessonCount,
      cards: input.outline.cardCount,
      minutes: input.outline.estMinutes,
      blocking: count('blocking'),
      warnings: count('warning'),
      notes: count('note'),
      findings,
    }
  })

  const bySeverity: Record<OutlineSeverity, number> = { blocking: 0, warning: 0, note: 0 }
  for (const row of rows) {
    bySeverity.blocking += row.blocking
    bySeverity.warning += row.warnings
    bySeverity.note += row.notes
  }

  return {
    courses: rows.length,
    lessons: rows.reduce((sum, row) => sum + row.lessons, 0),
    cards: rows.reduce((sum, row) => sum + row.cards, 0),
    minutes: rows.reduce((sum, row) => sum + row.minutes, 0),
    coursesWithBlocking: rows.filter((row) => row.blocking > 0).length,
    coursesWithWarnings: rows.filter((row) => row.warnings > 0).length,
    bySeverity,
    rows: [...rows].sort((a, b) => weight(b) - weight(a)),
  }
}
