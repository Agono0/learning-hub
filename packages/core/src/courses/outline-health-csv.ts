/**
 * The catalog health report as a spreadsheet (spec 20/21, LMS-208). Pure logic: no I/O, no clock, no
 * access decision. One row per course, worst first as the report already ranked them, so an author
 * can sort, filter and assign the work outside the app.
 */

import { csvCell } from './outline-csv'
import type { OutlineHealth } from './outline-health'

export const HEALTH_CSV_COLUMNS = [
  'course_id',
  'course',
  'lessons',
  'cards',
  'minutes',
  'blocking',
  'warnings',
  'notes',
  'first_finding',
] as const

export function outlineHealthToCsv(health: OutlineHealth): string {
  const lines = [HEALTH_CSV_COLUMNS.join(',')]
  for (const row of health.rows) {
    lines.push(
      [
        row.courseId,
        row.title,
        row.lessons,
        row.cards,
        row.minutes,
        row.blocking,
        row.warnings,
        row.notes,
        row.findings[0]?.message ?? '',
      ]
        .map((cell) => csvCell(cell))
        .join(','),
    )
  }
  return `${lines.join('\r\n')}\r\n`
}
