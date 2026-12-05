import { describe, expect, it } from 'vitest'
import { buildCourseOutline } from '../src/courses/outline'
import { summariseOutlineHealth } from '../src/courses/outline-health'

const clean = buildCourseOutline({
  title: 'Clean course',
  modules: [
    {
      id: 1,
      title: 'M',
      lessons: [{ id: 1, title: 'L', objective: 'x', estMinutes: 10, exercises: 2 }],
    },
  ],
})

const empty = buildCourseOutline({ title: 'Empty course', modules: [] })

const warny = buildCourseOutline({
  title: 'Warning course',
  modules: [
    {
      id: 1,
      title: 'M',
      lessons: [{ id: 1, title: 'No cards', objective: 'x', estMinutes: 5, exercises: 0 }],
    },
  ],
})

describe('summariseOutlineHealth', () => {
  it('totals courses, lessons, cards and minutes', () => {
    const health = summariseOutlineHealth([
      { courseId: 1, outline: clean },
      { courseId: 2, outline: warny },
    ])
    expect(health.courses).toBe(2)
    expect(health.lessons).toBe(2)
    expect(health.cards).toBe(2)
    expect(health.minutes).toBe(15)
  })

  it('counts severity across the set and how many courses have each', () => {
    const health = summariseOutlineHealth([
      { courseId: 1, outline: clean },
      { courseId: 2, outline: warny },
      { courseId: 3, outline: empty },
    ])
    expect(health.bySeverity.blocking).toBe(1)
    expect(health.bySeverity.warning).toBe(1)
    expect(health.coursesWithBlocking).toBe(1)
    expect(health.coursesWithWarnings).toBe(1)
  })

  it('ranks the worst course first', () => {
    const health = summariseOutlineHealth([
      { courseId: 1, outline: clean },
      { courseId: 2, outline: warny },
      { courseId: 3, outline: empty },
    ])
    expect(health.rows.map((row) => row.courseId)).toEqual([3, 2, 1])
    expect(health.rows[0]!.blocking).toBe(1)
  })

  it('answers an empty list with zeros rather than throwing', () => {
    const health = summariseOutlineHealth([])
    expect(health.courses).toBe(0)
    expect(health.rows).toEqual([])
    expect(health.bySeverity).toEqual({ blocking: 0, warning: 0, note: 0 })
  })
})
