import { describe, expect, it } from 'vitest'
import {
  buildCourseOutline,
  outlineHealthToCsv,
  summariseOutlineHealth,
  HEALTH_CSV_COLUMNS,
} from '@learning-hub/core/courses'

const clean = buildCourseOutline({
  title: 'Bridge basics',
  modules: [
    {
      id: 1,
      title: 'Foundations',
      lessons: [{ id: 1, title: 'Welcome', objective: 'Say hello', estMinutes: 5, exercises: 3 }],
    },
  ],
})

const broken = buildCourseOutline({
  title: '=Unsafe title',
  modules: [
    { id: 1, title: 'Empty', lessons: [] },
    { id: 2, title: 'Thin', lessons: [{ id: 1, title: 'One card', estMinutes: 5, exercises: 0 }] },
  ],
})

const health = () =>
  summariseOutlineHealth([
    { courseId: 1, outline: clean },
    { courseId: 2, outline: broken },
  ])

describe('outlineHealthToCsv', () => {
  it('writes the header and one row per course, worst first', () => {
    const rows = outlineHealthToCsv(health()).trim().split('\r\n')
    expect(rows[0]).toBe(HEALTH_CSV_COLUMNS.join(','))
    expect(rows).toHaveLength(3)
    expect(rows[1].startsWith('2,')).toBe(true)
    expect(rows[2].startsWith('1,')).toBe(true)
  })

  it('counts the findings by severity in the row', () => {
    const rows = outlineHealthToCsv(health()).trim().split('\r\n')
    const brokenRow = rows[1].split(',')
    const total = Number(brokenRow[5]) + Number(brokenRow[6]) + Number(brokenRow[7])
    expect(total).toBeGreaterThan(0)
  })

  it('carries the first finding, and leaves the column empty for a clean course', () => {
    const rows = outlineHealthToCsv(health()).trim().split('\r\n')
    expect(rows[1].split(',')[8]).not.toBe('')
    expect(rows[2].endsWith(',')).toBe(true)
  })

  it('defuses a course title a spreadsheet would run as a formula', () => {
    expect(outlineHealthToCsv(health())).toContain("'=Unsafe title")
  })

  it('still writes a header when the catalog is empty', () => {
    const empty = summariseOutlineHealth([])
    expect(outlineHealthToCsv(empty).trim()).toBe(HEALTH_CSV_COLUMNS.join(','))
  })
})
