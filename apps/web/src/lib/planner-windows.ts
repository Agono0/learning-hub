/**
 * Exam windows on the planner (spec 08.05, AMB-506).
 *
 * A window is a named date range that leans the plan toward one exam. It is kept beside the guard
 * preferences in `planner-day.ts` until there is a row for it, and this file holds the rules that
 * decide what a window is made of so the editor and the badge cannot disagree:
 * - a window made from an exam runs from today to the exam date, so it closes by itself (rule 5);
 * - a window for the same exam replaces the earlier one instead of stacking a second copy;
 * - a window with no name, a broken day key or an end before its start is refused with the field
 *   that needs fixing, never saved half-valid;
 * - a planned block counts as exam material only when its course is the course that exam belongs
 *   to, taken from the pace rows the planner already shows. A block with no course is not exam
 *   material, and the badge says a window has no material yet rather than guessing.
 */
import { type PlanWindow, type WindowItem } from '@learning-hub/core/planner/windows'

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/

/** One course and the exam it is heading for, as the pace lines already read them. */
export interface PaceRow {
  courseId: number
  examTitle: string
  examDate: string
}

export function examWindowId(courseId: number, examDate: string): string {
  return `exam-${courseId}-${examDate}`
}

/** A window from an exam date: it starts today and ends on the exam (rule 5). */
export function windowFromPace(pace: PaceRow, today: string): PlanWindow {
  const from = today <= pace.examDate ? today : pace.examDate
  return {
    id: examWindowId(pace.courseId, pace.examDate),
    name: pace.examTitle,
    from,
    to: pace.examDate,
    examId: String(pace.courseId),
  }
}

export type WindowInputError = 'name' | 'from' | 'to' | 'order'

/** The first thing wrong with a typed window, or null when it can be saved. */
export function validateWindowInput(input: {
  name: string
  from: string
  to: string
}): WindowInputError | null {
  if (input.name.trim().length === 0) return 'name'
  if (!DAY_KEY.test(input.from)) return 'from'
  if (!DAY_KEY.test(input.to)) return 'to'
  if (input.to < input.from) return 'order'
  return null
}

/** A typed window, with the id its dates and name give it so saving it twice does not duplicate it. */
export function windowFromInput(input: { name: string; from: string; to: string }): PlanWindow {
  const name = input.name.trim()
  return {
    id: `w-${input.from}-${input.to}-${name.toLowerCase().replace(/\s+/g, '-').slice(0, 32)}`,
    name,
    from: input.from,
    to: input.to,
  }
}

/** Save a window, replacing one with the same id, ordered by start day. */
export function upsertWindow(windows: readonly PlanWindow[], next: PlanWindow): PlanWindow[] {
  const kept = windows.filter((window) => window.id !== next.id)
  return [...kept, next].sort(
    (a, b) => a.from.localeCompare(b.from) || a.name.localeCompare(b.name),
  )
}

export function dropWindow(windows: readonly PlanWindow[], id: string): PlanWindow[] {
  return windows.filter((window) => window.id !== id)
}

/** The courses whose exam window covers this day, so their blocks count as exam material. */
export function examCourseIds(
  windows: readonly PlanWindow[],
  today: string,
  paces: readonly PaceRow[],
): Set<number> {
  const ids = new Set<number>()
  for (const window of windows) {
    if (today < window.from || today > window.to) continue
    const linked = window.examId ? Number(window.examId) : Number.NaN
    if (Number.isInteger(linked)) {
      ids.add(linked)
      continue
    }
    for (const pace of paces) {
      if (pace.examTitle === window.name && pace.examDate === window.to) ids.add(pace.courseId)
    }
  }
  return ids
}

/** Today's blocks as the window rules read them: minutes and whether they serve the exam. */
export function windowItems(
  blocks: readonly { id: number | string; minutes: number; courseId?: number | null }[],
  examCourses: ReadonlySet<number>,
): WindowItem[] {
  return blocks.map((block) => ({
    id: String(block.id),
    minutes: block.minutes,
    examMaterial: typeof block.courseId === 'number' && examCourses.has(block.courseId),
  }))
}
