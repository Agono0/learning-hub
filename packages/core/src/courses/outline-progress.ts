/**
 * Where a learner stands in a course outline (spec 20/21, LMS-208). Pure logic: no I/O, no clock,
 * no access decision. It reads the status the caller already has and never guesses: a lesson with
 * no status counts as not started, and a course with no lessons has no percentage rather than 0%.
 */

import type { CourseOutline } from './outline'

export interface ModuleProgress {
  id: number
  title: string
  position: number
  completed: number
  inProgress: number
  lessons: number
  /** Completed share of the module, 0-100 rounded; null when the module has no lessons. */
  percent: number | null
  remainingMinutes: number
}

export interface OutlineProgress {
  completed: number
  inProgress: number
  lessons: number
  percent: number | null
  remainingMinutes: number
  modules: ModuleProgress[]
  nextLesson: { id: number; title: string; position: number; moduleTitle: string } | null
}

const percentOf = (part: number, whole: number): number | null =>
  whole === 0 ? null : Math.round((part / whole) * 100)

/**
 * Summarises progress across the outline. The next lesson follows the same rule the lesson
 * player uses (`nextLessonId` in curriculum/progress): an in-progress lesson first, then the
 * first not-started lesson the caller did not mark locked, then the first one not completed.
 * A soft-locked lesson is never skipped entirely — it stays the fallback, because the course
 * rule is "recommended later", not "closed".
 */
export function summariseOutlineProgress(outline: CourseOutline): OutlineProgress {
  const modules: ModuleProgress[] = outline.modules.map((module) => {
    const completed = module.lessons.filter((lesson) => lesson.status === 'completed').length
    const inProgress = module.lessons.filter((lesson) => lesson.status === 'in_progress').length
    const remainingMinutes = module.lessons
      .filter((lesson) => lesson.status !== 'completed')
      .reduce((sum, lesson) => sum + (lesson.estMinutes ?? 0), 0)
    return {
      id: module.id,
      title: module.title,
      position: module.position,
      completed,
      inProgress,
      lessons: module.lessonCount,
      percent: percentOf(completed, module.lessonCount),
      remainingMinutes,
    }
  })

  const lessons = outline.modules.flatMap((module) =>
    module.lessons.map((lesson) => ({ module, lesson })),
  )
  const completed = lessons.filter(({ lesson }) => lesson.status === 'completed').length
  const inProgress = lessons.filter(({ lesson }) => lesson.status === 'in_progress').length
  const pending = lessons.filter(({ lesson }) => lesson.status !== 'completed')
  const next =
    pending.find(({ lesson }) => lesson.status === 'in_progress') ??
    pending.find(({ lesson }) => !lesson.locked) ??
    pending[0]

  return {
    completed,
    inProgress,
    lessons: lessons.length,
    percent: percentOf(completed, lessons.length),
    remainingMinutes: modules.reduce((sum, module) => sum + module.remainingMinutes, 0),
    modules,
    nextLesson: next
      ? {
          id: next.lesson.id,
          title: next.lesson.title,
          position: next.lesson.position,
          moduleTitle: next.module.title,
        }
      : null,
  }
}

export interface OutlineStats {
  lessons: number
  cards: number
  minutes: number
  /** Average cards per lesson, rounded to one decimal; null when there are no lessons. */
  cardsPerLesson: number | null
  /** Average minutes per card, rounded to one decimal; null when there are no cards. */
  minutesPerCard: number | null
  heaviestModule: { id: number; title: string; minutes: number } | null
  lessonsOverThreshold: { threshold: number; count: number }
}

/**
 * Load statistics for the syllabus. These are counts over what the outline states; nothing here
 * estimates a learner's speed or predicts a finish date.
 */
export function summariseOutlineStats(
  outline: CourseOutline,
  options: { thresholdMinutes?: number } = {},
): OutlineStats {
  const threshold = options.thresholdMinutes ?? 30
  const lessons = outline.modules.flatMap((module) => module.lessons)
  const timedLessons = lessons.filter(
    (lesson) => typeof lesson.estMinutes === 'number' && lesson.estMinutes > 0,
  )
  const minutes = timedLessons.reduce((sum, lesson) => sum + (lesson.estMinutes ?? 0), 0)
  const heaviest = outline.modules.reduce<{ id: number; title: string; minutes: number } | null>(
    (best, module) =>
      best === null || module.estMinutes > best.minutes
        ? { id: module.id, title: module.title, minutes: module.estMinutes }
        : best,
    null,
  )
  return {
    lessons: lessons.length,
    cards: outline.cardCount,
    minutes,
    cardsPerLesson:
      lessons.length === 0 ? null : Math.round((outline.cardCount / lessons.length) * 10) / 10,
    minutesPerCard:
      outline.cardCount === 0 ? null : Math.round((minutes / outline.cardCount) * 10) / 10,
    heaviestModule: heaviest,
    lessonsOverThreshold: {
      threshold,
      count: timedLessons.filter((lesson) => (lesson.estMinutes ?? 0) > threshold).length,
    },
  }
}
