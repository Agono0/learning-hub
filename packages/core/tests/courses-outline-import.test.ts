import { describe, expect, it } from 'vitest'
import {
  buildCourseOutline,
  outlineToMarkdown,
  type OutlineModuleInput,
} from '../src/courses/outline'
import {
  diffCourseOutlines,
  IMPORT_FINDING_CODES,
  parseOutlineMarkdown,
  type ParsedModule,
} from '../src/courses/outline-import'

const modules: OutlineModuleInput[] = [
  {
    id: 1,
    title: 'Foundations',
    lessons: [
      { id: 1, title: 'Welcome', objective: 'a', estMinutes: 5, exercises: 3 },
      { id: 2, title: 'Setup', objective: 'b', estMinutes: 10, exercises: 4 },
    ],
  },
  {
    id: 3,
    title: 'Practice',
    lessons: [{ id: 4, title: 'Drill', objective: 'c', estMinutes: 7, exercises: 2 }],
  },
]

describe('parseOutlineMarkdown', () => {
  it('reads back exactly what outlineToMarkdown wrote', () => {
    const md = outlineToMarkdown(buildCourseOutline({ title: 'Bridge basics', modules }))
    const parsed = parseOutlineMarkdown(md)
    expect(parsed.findings).toEqual([])
    expect(parsed.outline.title).toBe('Bridge basics')
    expect(parsed.outline.modules.map((m) => m.title)).toEqual(['Foundations', 'Practice'])
    expect(parsed.outline.modules[0]!.lessons).toEqual([
      { title: 'Welcome', cardCount: 3, estMinutes: 5 },
      { title: 'Setup', cardCount: 4, estMinutes: 10 },
    ])
  })

  it('ignores the checks section it wrote itself', () => {
    const outline = buildCourseOutline({ title: 'Empty', modules: [] })
    const md = outlineToMarkdown(outline, [
      { code: 'no_modules', severity: 'blocking', moduleId: null, lessonId: null, message: 'x' },
    ])
    const parsed = parseOutlineMarkdown(md)
    expect(parsed.outline.modules).toEqual([])
    expect(parsed.findings.map((f) => f.code)).toEqual(['no_modules'])
  })

  it('reports a lesson that sits outside any module instead of dropping it silently', () => {
    const parsed = parseOutlineMarkdown('- 1. Stray lesson (2 cards)\n## 1. Real\n- 1. Inside')
    expect(parsed.findings.map((f) => f.code)).toContain('lesson_outside_module')
    expect(parsed.outline.modules[0]!.lessons.map((l) => l.title)).toEqual(['Inside'])
  })

  it('reports lines it cannot read, with their line numbers', () => {
    const parsed = parseOutlineMarkdown(
      '# Course\n## 1. Module\n- 1. Lesson\nsome prose that is not a list',
    )
    const finding = parsed.findings.find((f) => f.code === 'unreadable_line')
    expect(finding?.line).toBe(4)
  })

  it('reports a missing title and missing modules', () => {
    const parsed = parseOutlineMarkdown('')
    expect(parsed.findings.map((f) => f.code).sort()).toEqual(['no_modules', 'no_title'])
  })

  it('names the values its sentences use, so a reader can word the code', () => {
    const stray = parseOutlineMarkdown('- 1. Stray lesson')
    const outside = stray.findings.find((f) => f.code === 'lesson_outside_module')
    expect(outside?.params).toEqual({ title: 'Stray lesson' })

    const prose = parseOutlineMarkdown('some prose that is not a list')
    const unreadable = prose.findings.find((f) => f.code === 'unreadable_line')
    expect(unreadable?.params).toEqual({ text: 'some prose that is not a list' })
  })

  it('emits only codes IMPORT_FINDING_CODES names', () => {
    const covered = new Set<string>(IMPORT_FINDING_CODES)
    const samples = ['', 'some prose', '- 1. Stray', '# Course\n## Module\n- 1. Lesson\ntail']
    for (const sample of samples) {
      for (const finding of parseOutlineMarkdown(sample).findings) {
        expect(covered.has(finding.code), `the parser emits ${finding.code}`).toBe(true)
      }
    }
  })
})

const current: ParsedModule[] = [
  {
    title: 'Foundations',
    lessons: [
      { title: 'Welcome', cardCount: 3, estMinutes: 5 },
      { title: 'Setup', cardCount: 4, estMinutes: 10 },
    ],
  },
  { title: 'Practice', lessons: [{ title: 'Drill', cardCount: 2, estMinutes: 7 }] },
]

describe('diffCourseOutlines', () => {
  it('finds nothing when the syllabus is unchanged', () => {
    const diff = diffCourseOutlines(current, current)
    expect(diff.changes).toEqual([])
    expect(diff.added + diff.removed + diff.moved + diff.recounted).toBe(0)
  })

  it('reports an added and a removed lesson', () => {
    const incoming: ParsedModule[] = [
      { title: 'Foundations', lessons: [{ title: 'Welcome', cardCount: 3, estMinutes: 5 }] },
      {
        title: 'Practice',
        lessons: [
          { title: 'Drill', cardCount: 2, estMinutes: 7 },
          { title: 'Extra', cardCount: 1, estMinutes: 3 },
        ],
      },
    ]
    const diff = diffCourseOutlines(current, incoming)
    expect(diff.added).toBe(1)
    expect(diff.removed).toBe(1)
    expect(diff.changes.find((c) => c.kind === 'added')!.lesson).toBe('Extra')
    expect(diff.changes.find((c) => c.kind === 'removed')!.lesson).toBe('Setup')
  })

  it('matches titles case and spacing aside, and reports a move', () => {
    const incoming: ParsedModule[] = [
      { title: 'Foundations', lessons: [{ title: 'Welcome', cardCount: 3, estMinutes: 5 }] },
      {
        title: 'Practice',
        lessons: [
          { title: ' setup ', cardCount: 4, estMinutes: 10 },
          { title: 'Drill', cardCount: 2, estMinutes: 7 },
        ],
      },
    ]
    const diff = diffCourseOutlines(current, incoming)
    expect(diff.added).toBe(0)
    expect(diff.removed).toBe(0)
    expect(diff.moved).toBe(1)
    expect(diff.changes[0]!.detail).toContain('Practice')
  })

  it('reports a changed card count as a recount', () => {
    const incoming: ParsedModule[] = [
      {
        title: 'Foundations',
        lessons: [
          { title: 'Welcome', cardCount: 6, estMinutes: 5 },
          { title: 'Setup', cardCount: 4, estMinutes: 10 },
        ],
      },
      { title: 'Practice', lessons: [{ title: 'Drill', cardCount: 2, estMinutes: 7 }] },
    ]
    const diff = diffCourseOutlines(current, incoming)
    expect(diff.recounted).toBe(1)
    expect(diff.changes[0]!.detail).toBe('3 cards became 6')
  })
})
