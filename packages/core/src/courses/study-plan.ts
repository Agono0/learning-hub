/**
 * Spreading a course over the weeks a learner actually has (spec 20, LMS-208). Pure logic: no I/O,
 * no clock, no access decision. It divides the outline's minutes across weeks in order, keeps a
 * module together where it fits, and says plainly when the time offered is less than the course
 * needs instead of quietly dropping lessons.
 */

import type { CourseOutline } from './outline'

export interface PlanWeek {
  week: number
  minutes: number
  lessons: { moduleTitle: string; lessonTitle: string; position: number; minutes: number }[]
}

export interface StudyPlan {
  weeks: PlanWeek[]
  totalMinutes: number
  offeredMinutes: number
  /** Minutes the course needs beyond what was offered; 0 when it fits. */
  shortfallMinutes: number
  /** Lessons with no stated time are counted at this per-lesson estimate. */
  assumedMinutesPerLesson: number
}

const DEFAULT_LESSON_MINUTES = 20

/**
 * Allocates a weekly budget across the outline in course order. A lesson's own minutes are used
 * when it states them; otherwise the per-lesson estimate is assumed and named in the result, so a
 * plan built on guesses says so rather than presenting them as fact.
 */
export function allocateStudyMinutes(
  outline: CourseOutline,
  minutesPerWeek: number,
  options: { assumedMinutesPerLesson?: number } = {},
): StudyPlan {
  const assumed = options.assumedMinutesPerLesson ?? DEFAULT_LESSON_MINUTES
  const budget =
    Number.isFinite(minutesPerWeek) && minutesPerWeek > 0 ? Math.round(minutesPerWeek) : 0
  const flat = outline.modules.flatMap((module) =>
    module.lessons.map((lesson) => ({
      moduleTitle: module.title,
      lessonTitle: lesson.title,
      position: lesson.position,
      minutes:
        typeof lesson.estMinutes === 'number' && lesson.estMinutes > 0
          ? lesson.estMinutes
          : assumed,
    })),
  )
  const totalMinutes = flat.reduce((sum, lesson) => sum + lesson.minutes, 0)

  if (budget === 0 || flat.length === 0) {
    return {
      weeks: [],
      totalMinutes,
      offeredMinutes: budget,
      shortfallMinutes: totalMinutes,
      assumedMinutesPerLesson: assumed,
    }
  }

  const weeks: PlanWeek[] = []
  let week: PlanWeek = { week: 1, minutes: 0, lessons: [] }
  for (const lesson of flat) {
    const wouldBe = week.minutes + lesson.minutes
    if (week.lessons.length > 0 && wouldBe > budget) {
      weeks.push(week)
      week = { week: weeks.length + 1, minutes: 0, lessons: [] }
    }
    week.lessons.push(lesson)
    week.minutes += lesson.minutes
  }
  if (week.lessons.length > 0) weeks.push(week)

  const offeredMinutes = weeks.length * budget
  return {
    weeks,
    totalMinutes,
    offeredMinutes,
    shortfallMinutes: Math.max(0, totalMinutes - offeredMinutes),
    assumedMinutesPerLesson: assumed,
  }
}
