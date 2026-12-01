/**
 * Which course items a save touched (spec 21 LMS-167 rule 8). Pure: no I/O, no clock.
 *
 * Rule 8 asks for one row per changed item next to the row for the change itself, so a reader can
 * tell "something changed" from "the lesson on fractions changed". This module answers only the
 * question a writer needs: given the course as it was stored and the course arriving, which units,
 * lessons and the final exam are new, changed or gone.
 *
 * A lesson edit is a lesson change, not also a unit change: units are compared on their own fields
 * (slug, title, description) with their lessons taken out, so one edited lesson leaves one row
 * rather than one for the lesson and one for the module that holds it.
 */
import type { LhcfCourse, LhcfLesson, LhcfModule } from '../curriculum/lhcf/schema'
import type { AuthoringAction, AuthoringTargetKind } from './log'

/** The item kinds the log can name individually. A course-level change is its own row. */
export type CourseItemKind = Extract<AuthoringTargetKind, 'unit' | 'lesson' | 'exam'>

export interface CourseItemChange {
  kind: CourseItemKind
  /** Stable id inside the course: a module slug, `module/lesson`, or `final-exam`. */
  id: string
  action: Extract<AuthoringAction, 'created' | 'updated' | 'deleted'>
}

export const FINAL_EXAM_ID = 'final-exam'

/**
 * A JSON string with object keys sorted, so two documents that differ only in key order compare
 * equal. Arrays keep their order, so a reordered list inside a unit counts as a change to that
 * unit; the order of the lessons in a unit is compared by the lessons themselves, not by the unit,
 * so moving a lesson without editing it is not reported as a change to either.
 */
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value ?? null)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, v]) => v !== undefined)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`
}

/** A unit without its lessons, so a lesson edit does not also read as a unit edit. */
function unitFields(unit: LhcfModule): Omit<LhcfModule, 'lessons'> {
  const { lessons: _lessons, ...rest } = unit
  return rest
}

function lessonKey(unitSlug: string, lesson: LhcfLesson): string {
  return `${unitSlug}/${lesson.slug}`
}

/**
 * Every item the save changed. A brand-new course returns nothing: the whole course is new, so the
 * single `created` row for it already says so and a row per lesson would only repeat it.
 */
export function diffCourseItems(
  previous: LhcfCourse | null | undefined,
  next: LhcfCourse,
): CourseItemChange[] {
  if (!previous) return []
  const changes: CourseItemChange[] = []

  const beforeUnits = new Map(previous.modules.map((unit) => [unit.slug, unit]))
  const afterUnits = new Map(next.modules.map((unit) => [unit.slug, unit]))

  for (const [slug, unit] of afterUnits) {
    const before = beforeUnits.get(slug)
    if (!before) changes.push({ kind: 'unit', id: slug, action: 'created' })
    else if (canonical(unitFields(before)) !== canonical(unitFields(unit)))
      changes.push({ kind: 'unit', id: slug, action: 'updated' })
  }
  for (const slug of beforeUnits.keys()) {
    if (!afterUnits.has(slug)) changes.push({ kind: 'unit', id: slug, action: 'deleted' })
  }

  const lessonsOf = (units: Map<string, LhcfModule>): Map<string, LhcfLesson> => {
    const all = new Map<string, LhcfLesson>()
    for (const [slug, unit] of units) {
      for (const lesson of unit.lessons) all.set(lessonKey(slug, lesson), lesson)
    }
    return all
  }
  const beforeLessons = lessonsOf(beforeUnits)
  const afterLessons = lessonsOf(afterUnits)

  for (const [id, lesson] of afterLessons) {
    const before = beforeLessons.get(id)
    if (!before) changes.push({ kind: 'lesson', id, action: 'created' })
    else if (canonical(before) !== canonical(lesson))
      changes.push({ kind: 'lesson', id, action: 'updated' })
  }
  for (const id of beforeLessons.keys()) {
    if (!afterLessons.has(id)) changes.push({ kind: 'lesson', id, action: 'deleted' })
  }

  const beforeExam = previous.finalExam
  const afterExam = next.finalExam
  if (!beforeExam && afterExam) changes.push({ kind: 'exam', id: FINAL_EXAM_ID, action: 'created' })
  else if (beforeExam && !afterExam)
    changes.push({ kind: 'exam', id: FINAL_EXAM_ID, action: 'deleted' })
  else if (beforeExam && afterExam && canonical(beforeExam) !== canonical(afterExam))
    changes.push({ kind: 'exam', id: FINAL_EXAM_ID, action: 'updated' })

  return changes
}
