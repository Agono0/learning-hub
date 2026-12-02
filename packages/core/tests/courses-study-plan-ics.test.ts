import { describe, expect, it } from 'vitest'
import { buildCourseOutline } from '../src/courses/outline'
import { allocateStudyMinutes } from '../src/courses/study-plan'
import { escapeIcsText, studyPlanToIcs } from '../src/courses/study-plan-ics'

const outline = buildCourseOutline({
  title: 'Bridge, basics',
  modules: [
    {
      id: 1,
      title: 'Foundations',
      lessons: [
        { id: 1, title: 'Welcome; start', estMinutes: 20, exercises: 2 },
        { id: 2, title: 'Setup', estMinutes: 25, exercises: 3 },
      ],
    },
    {
      id: 2,
      title: 'Practice',
      lessons: [{ id: 3, title: 'Drill', estMinutes: 40, exercises: 5 }],
    },
  ],
})

const plan = allocateStudyMinutes(outline, 60)

describe('escapeIcsText', () => {
  it('escapes commas, semicolons, backslashes and newlines', () => {
    expect(escapeIcsText('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne')
  })
})

describe('studyPlanToIcs', () => {
  it('wraps the events in a calendar with CRLF line endings', () => {
    const ics = studyPlanToIcs(plan, { startDate: '2026-01-04', courseTitle: 'Bridge basics' })
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics.split('\r\n').filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(3)
  })

  it('places a lesson on its own week, one week apart', () => {
    const ics = studyPlanToIcs(plan, { startDate: '2026-01-04', courseTitle: 'Bridge basics' })
    const starts = ics.split('\r\n').filter((l) => l.startsWith('DTSTART:'))
    expect(starts).toEqual([
      'DTSTART:20260104T090000',
      'DTSTART:20260104T090000',
      'DTSTART:20260111T090000',
    ])
  })

  it('escapes course text inside the event', () => {
    const ics = studyPlanToIcs(plan, { startDate: '2026-01-04', courseTitle: 'Bridge, basics' })
    expect(ics).toContain('SUMMARY:Welcome\\; start (Bridge\\, basics)')
  })

  it('names the week, the module and the lesson in the description', () => {
    const ics = studyPlanToIcs(plan, { startDate: '2026-01-04', courseTitle: 'Bridge basics' })
    expect(ics).toContain('DESCRIPTION:Week 2\\, 40 min. Module: Practice. Lesson 3.')
  })

  it('rejects a start date that is not YYYY-MM-DD instead of guessing', () => {
    expect(() => studyPlanToIcs(plan, { startDate: '04/01/2026', courseTitle: 'x' })).toThrow(
      /startDate must be YYYY-MM-DD/,
    )
  })
})
