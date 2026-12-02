/**
 * The syllabus as a spreadsheet (spec 20/21, LMS-208). Pure logic: no I/O, no clock, no access
 * decision. One row per lesson, so a course can be sorted, filtered and counted in whatever tool an
 * author already uses. Values are quoted only when they must be, and a leading =, +, - or @ is
 * defused so a lesson title can never be read as a formula.
 */

import type { CourseOutline, OutlineFinding } from './outline'

export const OUTLINE_CSV_COLUMNS = [
  'module_position',
  'module',
  'lesson_position',
  'lesson',
  'cards',
  'minutes',
  'locked',
  'status',
] as const

/** RFC 4180 quoting, plus defusing of spreadsheet formula leads. */
export function csvCell(value: string | number | boolean | null): string {
  if (value === null) return ''
  const raw = String(value)
  const defused = /^[=+\-@]/.test(raw) ? `'${raw}` : raw
  return /[",\r\n]/.test(defused) ? `"${defused.replace(/"/g, '""')}"` : defused
}

/** One row per lesson, with the module repeated, so every row stands on its own. */
export function outlineToCsv(outline: CourseOutline): string {
  const lines = [OUTLINE_CSV_COLUMNS.join(',')]
  for (const module of outline.modules) {
    for (const lesson of module.lessons) {
      lines.push(
        [
          module.position,
          module.title,
          lesson.position,
          lesson.title,
          lesson.cardCount,
          lesson.estMinutes ?? '',
          lesson.locked ? 'yes' : 'no',
          lesson.status,
        ]
          .map((cell) => csvCell(cell as string | number | boolean | null))
          .join(','),
      )
    }
  }
  return `${lines.join('\r\n')}\r\n`
}

/** The findings as their own small table, so a spreadsheet can filter by severity and code. */
export function findingsToCsv(findings: OutlineFinding[]): string {
  const lines = [['severity', 'code', 'module_id', 'lesson_id', 'message'].join(',')]
  for (const finding of findings) {
    lines.push(
      [
        finding.severity,
        finding.code,
        finding.moduleId ?? '',
        finding.lessonId ?? '',
        finding.message,
      ]
        .map((cell) => csvCell(cell as string | number | null))
        .join(','),
    )
  }
  return `${lines.join('\r\n')}\r\n`
}
