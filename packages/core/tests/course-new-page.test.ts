/** The New course page rules (spec 51, CCI-101..105). */
import { describe, expect, it } from 'vitest'
import {
  COURSE_FILE_ACCEPT,
  COURSE_SOURCE_MAX_CHARS,
  IMPORT_ERRORS_SHOWN,
  canBuildPrompt,
  estimateDisplay,
  exerciseTypeCount,
  importDestination,
  importSourceProblem,
  isCourseFileName,
  parseNewCourseMode,
  promptProblems,
  promptQuery,
  serverDetailMessages,
  windowed,
} from '../src/course-new-page'
import { LHCF_MAX_SOURCE_CHARS } from '../src/curriculum/lhcf/parse'

describe('mode (CCI-101)', () => {
  it('opens import only for the exact value', () => {
    expect(parseNewCourseMode('import')).toBe('import')
    expect(parseNewCourseMode('Import')).toBe('create')
    expect(parseNewCourseMode(null)).toBe('create')
    expect(parseNewCourseMode(undefined)).toBe('create')
    expect(parseNewCourseMode('')).toBe('create')
  })
})

describe('file names (CCI-104)', () => {
  it('accepts the six extensions in any case and refuses the rest', () => {
    for (const n of ['a.json', 'a.YAML', 'a.yml', 'a.md', 'a.Markdown', 'a.txt', 'my.course.json'])
      expect(isCourseFileName(n)).toBe(true)
    for (const n of ['a.png', 'a.pdf', 'json', '.json', 'a.json.exe', ''])
      expect(isCourseFileName(n)).toBe(false)
  })
  it('keeps the accept attribute in step with the extension list', () => {
    expect(COURSE_FILE_ACCEPT).toBe('.json,.yaml,.yml,.md,.markdown,.txt')
  })
})

describe('source size (CCI-104)', () => {
  it('mirrors the engine cap', () => {
    expect(COURSE_SOURCE_MAX_CHARS).toBe(LHCF_MAX_SOURCE_CHARS)
  })
  it('names the empty and the too-large case', () => {
    expect(importSourceProblem('   \n')).toBe('empty')
    expect(importSourceProblem('{}')).toBeNull()
    expect(importSourceProblem('x'.repeat(COURSE_SOURCE_MAX_CHARS))).toBeNull()
    expect(importSourceProblem('x'.repeat(COURSE_SOURCE_MAX_CHARS + 1))).toBe('tooLarge')
  })
})

describe('prompt form (CCI-102)', () => {
  it('enables the button from two trimmed characters', () => {
    expect(canBuildPrompt('')).toBe(false)
    expect(canBuildPrompt(' a ')).toBe(false)
    expect(canBuildPrompt(' ab ')).toBe(true)
  })

  it('finds the problems the route would raise', () => {
    expect(promptProblems({ topic: '' })).toEqual([{ field: 'topic', code: 'required' }])
    expect(promptProblems({ topic: 'a' })).toEqual([{ field: 'topic', code: 'tooShort', limit: 2 }])
    expect(promptProblems({ topic: 'x'.repeat(301) })[0]).toMatchObject({
      code: 'tooLong',
      limit: 300,
    })
    expect(promptProblems({ topic: 'Algebra', goal: 'g'.repeat(501) })).toEqual([
      { field: 'goal', code: 'tooLong', limit: 500 },
    ])
    expect(promptProblems({ topic: 'Algebra', hoursPerWeek: 0.4 })[0]).toMatchObject({
      field: 'hoursPerWeek',
      code: 'outOfRange',
    })
    expect(promptProblems({ topic: 'Algebra', hoursPerWeek: 81 })).toHaveLength(1)
    expect(promptProblems({ topic: 'Algebra', weeks: 2.5 })).toEqual([
      { field: 'weeks', code: 'notWhole' },
    ])
    expect(promptProblems({ topic: 'Algebra', weeks: 105 })[0]).toMatchObject({
      code: 'outOfRange',
    })
    expect(promptProblems({ topic: 'Algebra', weeks: 0 })).toHaveLength(1)
  })

  it('measures trimmed text, as the route does', () => {
    expect(promptProblems({ topic: `  ${'x'.repeat(300)}  ` })).toEqual([])
  })

  it('treats a cleared number as no problem', () => {
    expect(promptProblems({ topic: 'Algebra', hoursPerWeek: undefined, weeks: undefined })).toEqual(
      [],
    )
    expect(promptProblems({ topic: 'Algebra', hoursPerWeek: 0.5, weeks: 104 })).toEqual([])
  })

  it('serializes projects as 0 or 1 and drops blanks and cleared numbers', () => {
    expect(
      promptQuery({ topic: 'Algebra', projects: false, goal: '  ', hoursPerWeek: undefined }),
    ).toEqual({ topic: 'Algebra', projects: '0' })
    expect(
      promptQuery({ topic: 'Algebra', goal: 'Pass', weeks: 6, hoursPerWeek: 2.5, format: 'yaml' }),
    ).toEqual({
      topic: 'Algebra',
      projects: '1',
      goal: 'Pass',
      weeks: 6,
      hoursPerWeek: 2.5,
      format: 'yaml',
    })
    expect(promptQuery({ topic: 'A', weeks: Number.NaN })).not.toHaveProperty('weeks')
  })
})

describe('server detail (CCI-102 rule 5)', () => {
  it('reads a list, a string, and nothing', () => {
    expect(serverDetailMessages(['Tell us what you want to learn.', ' ', 3, null])).toEqual([
      'Tell us what you want to learn.',
    ])
    expect(serverDetailMessages('Bad')).toEqual(['Bad'])
    expect(serverDetailMessages(undefined)).toEqual([])
    expect(serverDetailMessages({ a: 1 })).toEqual([])
  })
  it('collapses duplicates', () => {
    expect(serverDetailMessages(['x', 'x', ' x '])).toEqual(['x'])
  })
})

describe('review list (CCI-105)', () => {
  it('shows the cap and counts what is left out', () => {
    const items = Array.from({ length: 15 }, (_, i) => i)
    expect(windowed(items, IMPORT_ERRORS_SHOWN)).toEqual({ shown: items.slice(0, 12), hidden: 3 })
    expect(windowed([1, 2], 12)).toEqual({ shown: [1, 2], hidden: 0 })
    expect(windowed([1, 2], -1)).toEqual({ shown: [], hidden: 2 })
  })
})

describe('estimate (CCI-105 rule 3)', () => {
  it('never reads 0 h', () => {
    expect(estimateDisplay(20)).toEqual({ unit: 'minutes', value: 20 })
    expect(estimateDisplay(0.2)).toEqual({ unit: 'minutes', value: 1 })
    expect(estimateDisplay(59.5)).toEqual({ unit: 'minutes', value: 60 })
  })
  it('rounds hours to nearest from an hour up', () => {
    expect(estimateDisplay(60)).toEqual({ unit: 'hours', value: 1 })
    expect(estimateDisplay(89)).toEqual({ unit: 'hours', value: 1 })
    expect(estimateDisplay(90)).toEqual({ unit: 'hours', value: 2 })
    expect(estimateDisplay(600)).toEqual({ unit: 'hours', value: 10 })
  })
  it('has no estimate for zero, negative, missing or non-finite', () => {
    for (const v of [0, -5, null, undefined, Number.NaN, Number.POSITIVE_INFINITY])
      expect(estimateDisplay(v)).toBeNull()
  })
})

describe('exercise types', () => {
  it('counts only types that have exercises', () => {
    expect(exerciseTypeCount({ mcq: 3, cloze: 0, order: undefined, code: 1 })).toBe(2)
    expect(exerciseTypeCount({})).toBe(0)
  })
})

describe('import destination (CCI-105 rule 5)', () => {
  it('opens the course when a report came back', () => {
    expect(importDestination({ ok: true, report: { courseId: 12 } })).toEqual({
      kind: 'open',
      path: '/courses/course?id=12',
    })
    expect(importDestination({ ok: true, report: { courseId: 'a b' } })).toEqual({
      kind: 'open',
      path: '/courses/course?id=a%20b',
    })
  })
  it('says so when ok has no report, and when nothing was imported', () => {
    expect(importDestination({ ok: true })).toEqual({ kind: 'no-report' })
    expect(importDestination({ ok: true, report: null })).toEqual({ kind: 'no-report' })
    expect(importDestination({ ok: false })).toEqual({ kind: 'not-imported' })
  })
})
