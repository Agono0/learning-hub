import { describe, expect, it } from 'vitest'
import {
  auditCourseOutline,
  buildCourseOutline,
  outlineToMarkdown,
  type OutlineModuleInput,
} from '../src/courses/outline'
import { copy } from './support/copy'

const modules: OutlineModuleInput[] = [
  {
    id: 10,
    title: 'Foundations',
    lessons: [
      { id: 1, title: 'Welcome', objective: 'Say what the course is', estMinutes: 5, exercises: 3 },
      {
        id: 2,
        title: 'First steps',
        objective: 'Install the app',
        estMinutes: 10,
        exercises: 4,
        locked: true,
      },
    ],
  },
  {
    id: 11,
    title: 'Practice',
    lessons: [
      { id: 3, title: 'Drill', objective: 'Repeat the drill', estMinutes: 7, exercises: 2 },
    ],
  },
]

describe('buildCourseOutline', () => {
  it('numbers lessons across modules and sums counts', () => {
    const outline = buildCourseOutline({ title: 'Bridge basics', modules })
    expect(outline.moduleCount).toBe(2)
    expect(outline.lessonCount).toBe(3)
    expect(outline.cardCount).toBe(9)
    expect(outline.estMinutes).toBe(22)
    expect(outline.modules[0]!.lessons.map((l) => l.position)).toEqual([1, 2])
    expect(outline.modules[1]!.lessons[0]!.position).toBe(3)
    expect(outline.modules[1]!.cardCount).toBe(2)
  })

  it('carries the locked flag from the caller and never decides access itself', () => {
    const outline = buildCourseOutline({ title: 'Bridge basics', modules })
    expect(outline.modules[0]!.lessons[1]!.locked).toBe(true)
    expect(outline.modules[0]!.lessons[0]!.locked).toBe(false)
  })

  it('reads missing or nonsense counts as zero instead of NaN', () => {
    const outline = buildCourseOutline({
      title: 'Thin course',
      modules: [
        {
          id: 1,
          title: 'Only module',
          lessons: [{ id: 1, title: 'Empty', exercises: null, estMinutes: -4 }],
        },
      ],
    })
    expect(outline.cardCount).toBe(0)
    expect(outline.estMinutes).toBe(0)
  })
})

describe('auditCourseOutline', () => {
  it('calls a course with no modules blocking', () => {
    const findings = auditCourseOutline(buildCourseOutline({ title: 'Nothing', modules: [] }))
    expect(findings).toHaveLength(1)
    expect(findings[0]!.code).toBe('no_modules')
    expect(findings[0]!.severity).toBe('blocking')
  })

  it('flags an untitled module and an empty module', () => {
    const findings = auditCourseOutline(
      buildCourseOutline({
        title: 'Half built',
        modules: [
          { id: 5, title: '   ', lessons: [] },
          {
            id: 6,
            title: 'Real',
            lessons: [{ id: 9, title: 'One', objective: 'Do it', exercises: 2 }],
          },
        ],
      }),
    )
    const codes = findings.map((f) => f.code)
    expect(codes).toContain('untitled_module')
    expect(codes).toContain('empty_module')
    const empty = findings.find((f) => f.code === 'empty_module')!
    expect(empty.moduleId).toBe(5)
    expect(empty.params).toEqual({ title: 'Module 2' })
    expect(findings.find((f) => f.code === 'untitled_module')!.params).toEqual({ position: 1 })
  })

  it('flags a lesson with no cards and a lesson with no objective', () => {
    const findings = auditCourseOutline(
      buildCourseOutline({
        title: 'Thin lessons',
        modules: [
          { id: 1, title: 'M', lessons: [{ id: 2, title: 'Bare', exercises: 0, objective: '  ' }] },
        ],
      }),
    )
    expect(findings.map((f) => f.code).sort()).toEqual([
      'lesson_without_cards',
      'lesson_without_objective',
    ])
    expect(findings.every((f) => f.lessonId === 2)).toBe(true)
  })

  it('reports a repeated lesson title once and names where it first appeared', () => {
    const findings = auditCourseOutline(
      buildCourseOutline({
        title: 'Repeats',
        modules: [
          {
            id: 1,
            title: 'M1',
            lessons: [{ id: 1, title: 'Intro', objective: 'x', exercises: 1 }],
          },
          {
            id: 2,
            title: 'M2',
            lessons: [{ id: 2, title: ' intro ', objective: 'y', exercises: 1 }],
          },
        ],
      }),
    )
    const dup = findings.filter((f) => f.code === 'duplicate_lesson_title')
    expect(dup).toHaveLength(1)
    expect(dup[0]!.message).toContain('lesson 1')
  })

  it('finds nothing wrong with a complete course', () => {
    expect(auditCourseOutline(buildCourseOutline({ title: 'Bridge basics', modules }))).toEqual([])
  })
})

describe('outlineToMarkdown', () => {
  it('writes the summary, each module and each lesson with its counts', () => {
    const outline = buildCourseOutline({ title: 'Bridge basics', modules })
    const md = outlineToMarkdown(outline)
    expect(md).toContain('# Bridge basics')
    expect(md).toContain(
      `${copy('l9.outline.summary', { modules: 2, lessons: 3, cards: 9, minutes: 22 })}.`,
    )
    expect(md).toContain('## 1. Foundations')
    expect(md).toContain('- 2. First steps (4 cards, ~10 min)')
    expect(md).toContain('## 2. Practice')
    expect(md).not.toContain('Outline checks')
  })

  it('appends the findings when they are passed in', () => {
    const outline = buildCourseOutline({ title: 'Nothing', modules: [] })
    const md = outlineToMarkdown(outline, auditCourseOutline(outline))
    expect(md).toContain('## Outline checks')
    expect(md).toContain('blocking: The course has no modules')
  })
})
