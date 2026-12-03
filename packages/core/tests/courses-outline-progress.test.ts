import { describe, expect, it } from 'vitest'
import { buildCourseOutline, type OutlineModuleInput } from '../src/courses/outline'
import { summariseOutlineProgress, summariseOutlineStats } from '../src/courses/outline-progress'

const modules: OutlineModuleInput[] = [
  {
    id: 1,
    title: 'Foundations',
    lessons: [
      { id: 1, title: 'Welcome', estMinutes: 10, exercises: 2, status: 'completed' },
      { id: 2, title: 'Setup', estMinutes: 20, exercises: 3, status: 'in_progress' },
    ],
  },
  {
    id: 2,
    title: 'Practice',
    lessons: [{ id: 3, title: 'Drill', estMinutes: 40, exercises: 5 }],
  },
]

const outline = buildCourseOutline({ title: 'Bridge basics', modules })

describe('buildCourseOutline status', () => {
  it('keeps a known status and reads an unknown or missing one as not started', () => {
    const lessons = outline.modules.flatMap((m) => m.lessons)
    expect(lessons.map((l) => l.status)).toEqual(['completed', 'in_progress', 'not_started'])
    const odd = buildCourseOutline({
      title: 'Odd',
      modules: [{ id: 1, title: 'M', lessons: [{ id: 1, title: 'L', status: 'finished' }] }],
    })
    expect(odd.modules[0]!.lessons[0]!.status).toBe('not_started')
  })
})

describe('summariseOutlineProgress', () => {
  it('counts completion per module and across the course', () => {
    const progress = summariseOutlineProgress(outline)
    expect(progress.lessons).toBe(3)
    expect(progress.completed).toBe(1)
    expect(progress.inProgress).toBe(1)
    expect(progress.percent).toBe(33)
    expect(progress.modules[0]!.percent).toBe(50)
    expect(progress.modules[1]!.percent).toBe(0)
  })

  it('names the next lesson in course order', () => {
    expect(summariseOutlineProgress(outline).nextLesson).toEqual({
      id: 2,
      title: 'Setup',
      position: 2,
      moduleTitle: 'Foundations',
    })
  })

  it('reports remaining minutes from the lessons not yet completed', () => {
    const progress = summariseOutlineProgress(outline)
    expect(progress.remainingMinutes).toBe(60)
    expect(progress.modules[0]!.remainingMinutes).toBe(20)
  })

  it('reports no percentage and no next lesson for a finished or empty course', () => {
    const empty = summariseOutlineProgress(buildCourseOutline({ title: 'Empty', modules: [] }))
    expect(empty.percent).toBeNull()
    expect(empty.nextLesson).toBeNull()
    const done = summariseOutlineProgress(
      buildCourseOutline({
        title: 'Done',
        modules: [
          {
            id: 1,
            title: 'M',
            lessons: [{ id: 1, title: 'L', estMinutes: 5, status: 'completed' }],
          },
        ],
      }),
    )
    expect(done.percent).toBe(100)
    expect(done.nextLesson).toBeNull()
    expect(done.remainingMinutes).toBe(0)
  })

  it('skips a locked lesson while a later one is open', () => {
    const o = buildCourseOutline({
      title: 'Gated',
      modules: [
        {
          id: 1,
          title: 'M',
          lessons: [
            { id: 1, title: 'Done', status: 'completed' },
            { id: 2, title: 'Later', locked: true },
            { id: 3, title: 'Open' },
          ],
        },
      ],
    })
    expect(summariseOutlineProgress(o).nextLesson).toEqual({
      id: 3,
      title: 'Open',
      position: 3,
      moduleTitle: 'M',
    })
  })

  it('falls back to a locked lesson when nothing else is left, never to null', () => {
    const o = buildCourseOutline({
      title: 'Gated',
      modules: [
        {
          id: 1,
          title: 'M',
          lessons: [
            { id: 1, title: 'Done', status: 'completed' },
            { id: 2, title: 'Later', locked: true },
          ],
        },
      ],
    })
    expect(summariseOutlineProgress(o).nextLesson?.id).toBe(2)
  })

  it('continues an in-progress lesson even when the outline marks it locked', () => {
    const o = buildCourseOutline({
      title: 'Gated',
      modules: [
        {
          id: 1,
          title: 'M',
          lessons: [
            { id: 1, title: 'Open' },
            { id: 2, title: 'Started', status: 'in_progress', locked: true },
          ],
        },
      ],
    })
    expect(summariseOutlineProgress(o).nextLesson?.id).toBe(2)
  })
})

describe('summariseOutlineStats', () => {
  it('averages cards per lesson and minutes per card from what the outline states', () => {
    const stats = summariseOutlineStats(outline)
    expect(stats.lessons).toBe(3)
    expect(stats.cards).toBe(10)
    expect(stats.minutes).toBe(70)
    expect(stats.cardsPerLesson).toBe(3.3)
    expect(stats.minutesPerCard).toBe(7)
  })

  it('names the heaviest module and counts the lessons over the threshold', () => {
    const stats = summariseOutlineStats(outline, { thresholdMinutes: 15 })
    expect(stats.heaviestModule).toEqual({ id: 2, title: 'Practice', minutes: 40 })
    expect(stats.lessonsOverThreshold).toEqual({ threshold: 15, count: 2 })
  })

  it('returns nulls instead of dividing by zero on an empty course', () => {
    const stats = summariseOutlineStats(buildCourseOutline({ title: 'Empty', modules: [] }))
    expect(stats.cardsPerLesson).toBeNull()
    expect(stats.minutesPerCard).toBeNull()
    expect(stats.heaviestModule).toBeNull()
  })
})
