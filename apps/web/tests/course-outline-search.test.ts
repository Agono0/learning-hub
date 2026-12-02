import { describe, expect, it } from 'vitest'
import {
  allocateStudyMinutes,
  outlineToPlainText,
  buildCourseOutline,
  searchOutline,
  studyPlanToCsv,
  PLAN_CSV_COLUMNS,
  type CourseOutline,
} from '@learning-hub/core/courses'

function course(): CourseOutline {
  return buildCourseOutline({
    title: 'Photosynthesis',
    modules: [
      {
        id: 1,
        title: 'Light reactions',
        lessons: [
          { id: 1, title: 'Light and pigments', estMinutes: 5, exercises: 2 },
          { id: 2, title: 'The electron chain', estMinutes: 6, exercises: 3 },
        ],
      },
      {
        id: 2,
        title: 'Calvin cycle',
        lessons: [{ id: 3, title: 'Carbon fixation', estMinutes: 7, exercises: 1 }],
      },
    ],
  })
}

describe('searchOutline', () => {
  it('returns the whole outline for an empty query', () => {
    const found = searchOutline(course(), '   ')
    expect(found.modules).toHaveLength(2)
    expect(found.shown).toBe(3)
    expect(found.total).toBe(3)
  })

  it('keeps only the lessons that match, and the modules that still have one', () => {
    const found = searchOutline(course(), 'electron')
    expect(found.modules).toHaveLength(1)
    expect(found.modules[0].title).toBe('Light reactions')
    expect(found.modules[0].lessons.map((lesson) => lesson.title)).toEqual(['The electron chain'])
    expect(found.shown).toBe(1)
    expect(found.total).toBe(3)
  })

  it('keeps every lesson of a module whose own title matches', () => {
    const found = searchOutline(course(), 'calvin')
    expect(found.modules).toHaveLength(1)
    expect(found.modules[0].lessons).toHaveLength(1)
    expect(found.matchedByModuleTitle).toEqual([found.modules[0].id])
  })

  it('ignores case and surrounding space', () => {
    expect(searchOutline(course(), '  LIGHT  ').shown).toBe(2)
  })

  it('finds nothing without inventing anything', () => {
    const found = searchOutline(course(), 'mitochondria')
    expect(found.modules).toEqual([])
    expect(found.shown).toBe(0)
    expect(found.total).toBe(3)
  })
})

describe('studyPlanToCsv', () => {
  it('writes a header and one row per planned lesson with its week', () => {
    const plan = allocateStudyMinutes(course(), 60)
    const rows = studyPlanToCsv(plan).trim().split('\r\n')
    expect(rows[0]).toBe(PLAN_CSV_COLUMNS.join(','))
    const planned = plan.weeks.reduce((sum, week) => sum + week.lessons.length, 0)
    expect(rows).toHaveLength(planned + 1)
    expect(rows[1].split(',')[0]).toBe('1')
  })

  it('defuses a lesson title a spreadsheet would run as a formula', () => {
    const unsafe = buildCourseOutline({
      title: 'Unsafe',
      modules: [
        {
          id: 1,
          title: 'One',
          lessons: [{ id: 1, title: '=SUM(A1:A9)', estMinutes: 5, exercises: 1 }],
        },
      ],
    })
    const csv = studyPlanToCsv(allocateStudyMinutes(unsafe, 60))
    expect(csv).toContain("'=SUM(A1:A9)")
  })

  it('still writes a header when nothing is planned', () => {
    const csv = studyPlanToCsv(allocateStudyMinutes(course(), 0))
    expect(csv.trim()).toBe(PLAN_CSV_COLUMNS.join(','))
  })
})

describe('outlineToPlainText', () => {
  it('reads top to bottom with counts and the course total', () => {
    const text = outlineToPlainText(course())
    const lines = text.split('\n')
    expect(lines[0]).toBe('Photosynthesis')
    expect(lines[1]).toContain('2 modules, 3 lessons, 6 cards')
    expect(text).toContain('1. Light reactions')
    expect(text).toContain('The electron chain')
    expect(text.indexOf('Light reactions')).toBeLessThan(text.indexOf('Calvin cycle'))
  })

  it('says a lesson is not open yet rather than leaving the reader to guess', () => {
    const outline = course()
    outline.modules[1].lessons[0].locked = true
    expect(outlineToPlainText(outline)).toContain('not open yet')
  })

  it('lists the checks when it is given them', () => {
    const text = outlineToPlainText(course(), [
      { code: 'module-without-lessons', severity: 'warning', message: 'Module 2 has no lessons.' },
    ] as never)
    expect(text).toContain('Checks')
    expect(text).toContain('warning: Module 2 has no lessons.')
  })

  it('leaves the checks out when there are none', () => {
    expect(outlineToPlainText(course())).not.toContain('Checks')
  })
})
