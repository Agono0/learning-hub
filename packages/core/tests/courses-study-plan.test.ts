import { describe, expect, it } from 'vitest'
import { buildCourseOutline, type OutlineModuleInput } from '../src/courses/outline'
import { allocateStudyMinutes } from '../src/courses/study-plan'

const modules: OutlineModuleInput[] = [
  {
    id: 1,
    title: 'Foundations',
    lessons: [
      { id: 1, title: 'Welcome', estMinutes: 20, exercises: 2 },
      { id: 2, title: 'Setup', estMinutes: 25, exercises: 3 },
    ],
  },
  {
    id: 2,
    title: 'Practice',
    lessons: [{ id: 3, title: 'Drill', estMinutes: 40, exercises: 5 }],
  },
]

const outline = buildCourseOutline({ title: 'Bridge basics', modules })

describe('allocateStudyMinutes', () => {
  it('fills a week up to the budget and spills into the next', () => {
    const plan = allocateStudyMinutes(outline, 60)
    expect(plan.totalMinutes).toBe(85)
    expect(plan.weeks).toHaveLength(2)
    expect(plan.weeks[0]!.minutes).toBe(45)
    expect(plan.weeks[0]!.lessons.map((l) => l.lessonTitle)).toEqual(['Welcome', 'Setup'])
    expect(plan.weeks[1]!.lessons.map((l) => l.lessonTitle)).toEqual(['Drill'])
    expect(plan.shortfallMinutes).toBe(0)
  })

  it('keeps lessons in course order across the plan', () => {
    const plan = allocateStudyMinutes(outline, 30)
    expect(plan.weeks.flatMap((w) => w.lessons.map((l) => l.position))).toEqual([1, 2, 3])
  })

  it('says how far short a small budget falls instead of dropping lessons', () => {
    const plan = allocateStudyMinutes(outline, 20)
    expect(plan.weeks.flatMap((w) => w.lessons)).toHaveLength(3)
    expect(plan.shortfallMinutes).toBe(25)
  })

  it('assumes a per-lesson time when a lesson states none, and names the assumption', () => {
    const thin = buildCourseOutline({
      title: 'Thin',
      modules: [{ id: 1, title: 'M', lessons: [{ id: 1, title: 'No time', exercises: 1 }] }],
    })
    const plan = allocateStudyMinutes(thin, 30, { assumedMinutesPerLesson: 15 })
    expect(plan.assumedMinutesPerLesson).toBe(15)
    expect(plan.totalMinutes).toBe(15)
  })

  it('returns an empty plan and the full shortfall when no time is offered', () => {
    const plan = allocateStudyMinutes(outline, 0)
    expect(plan.weeks).toEqual([])
    expect(plan.shortfallMinutes).toBe(85)
  })
})
