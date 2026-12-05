/**
 * A study plan as a spreadsheet (spec 20, LMS-208). Pure logic: no I/O, no clock, no access
 * decision. One row per planned lesson, so a learner can move the plan into whatever tool they use.
 */

import type { StudyPlan } from './study-plan'
import { csvCell } from './outline-csv'

export const PLAN_CSV_COLUMNS = ['week', 'week_minutes', 'lesson', 'module', 'minutes'] as const

/** One row per lesson, with its week repeated, so every row stands on its own. */
export function studyPlanToCsv(plan: StudyPlan): string {
  const lines = [PLAN_CSV_COLUMNS.join(',')]
  for (const week of plan.weeks) {
    for (const lesson of week.lessons) {
      lines.push(
        [week.week, week.minutes, lesson.lessonTitle, lesson.moduleTitle, lesson.minutes]
          .map((cell) => csvCell(cell))
          .join(','),
      )
    }
  }
  return `${lines.join('\r\n')}\r\n`
}
