import { describe, expect, it } from 'vitest'
import { buildCourseOutline } from '../src/courses/outline'
import { csvCell, findingsToCsv, outlineToCsv } from '../src/courses/outline-csv'

const outline = buildCourseOutline({
  title: 'Bridge basics',
  modules: [
    {
      id: 1,
      title: 'Foundations',
      lessons: [
        { id: 1, title: 'Welcome, again', estMinutes: 10, exercises: 2, status: 'completed' },
        { id: 2, title: 'Setup', estMinutes: 20, exercises: 3, locked: true },
      ],
    },
  ],
})

describe('csvCell', () => {
  it('quotes only when the value needs it', () => {
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('has,comma')).toBe('"has,comma"')
    expect(csvCell('has"quote')).toBe('"has""quote"')
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"')
  })

  it('defuses a value a spreadsheet would read as a formula', () => {
    expect(csvCell('=1+1')).toBe("'=1+1")
    expect(csvCell('@sum')).toBe("'@sum")
    expect(csvCell('-2')).toBe("'-2")
  })

  it('writes an empty cell for null and a plain value otherwise', () => {
    expect(csvCell(null)).toBe('')
    expect(csvCell(3)).toBe('3')
  })
})

describe('outlineToCsv', () => {
  it('writes a header and one row per lesson with the module repeated', () => {
    const rows = outlineToCsv(outline).split('\r\n')
    expect(rows[0]).toBe(
      'module_position,module,lesson_position,lesson,cards,minutes,locked,status',
    )
    expect(rows[1]).toBe('1,Foundations,1,"Welcome, again",2,10,no,completed')
    expect(rows[2]).toBe('1,Foundations,2,Setup,3,20,yes,not_started')
    expect(rows[3]).toBe('')
  })

  it('leaves minutes blank when a lesson states none', () => {
    const thin = buildCourseOutline({
      title: 'Thin',
      modules: [{ id: 1, title: 'M', lessons: [{ id: 1, title: 'L', exercises: 1 }] }],
    })
    expect(outlineToCsv(thin)).toContain('1,M,1,L,1,,no,not_started')
  })
})

describe('findingsToCsv', () => {
  it('writes one row per finding, with ids blank where there are none', () => {
    const csv = findingsToCsv([
      {
        code: 'no_modules',
        severity: 'blocking',
        moduleId: null,
        lessonId: null,
        message: 'The course has no modules, so it has no syllabus.',
      },
    ])
    const rows = csv.split('\r\n')
    expect(rows[0]).toBe('severity,code,module_id,lesson_id,message')
    expect(rows[1]).toBe(
      'blocking,no_modules,,,"The course has no modules, so it has no syllabus."',
    )
  })
})
