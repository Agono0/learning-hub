import { describe, expect, it } from 'vitest'
import { buildCourseOutline, type OutlineModuleInput } from '../src/courses/outline'
import { escapeHtml, outlineToHtml } from '../src/courses/outline-html'

const modules: OutlineModuleInput[] = [
  {
    id: 1,
    title: 'Foundations',
    lessons: [
      { id: 1, title: 'Welcome', objective: 'a', estMinutes: 5, exercises: 3 },
      { id: 2, title: 'Setup', objective: 'b', estMinutes: 10, exercises: 4, locked: true },
    ],
  },
  {
    id: 2,
    title: 'Practice',
    lessons: [{ id: 3, title: 'Drill', objective: 'c', estMinutes: 7, exercises: 2 }],
  },
]

const outline = buildCourseOutline({ title: 'Bridge basics', modules })

describe('escapeHtml', () => {
  it('escapes every character that could close a tag or start an attribute', () => {
    expect(escapeHtml('<img src="x" onerror=\'y\'>&')).toBe(
      '&lt;img src=&quot;x&quot; onerror=&#39;y&#39;&gt;&amp;',
    )
  })
})

describe('outlineToHtml', () => {
  it('writes one document with the title, summary and every lesson', () => {
    const html = outlineToHtml(outline)
    expect(html.startsWith('<!doctype html>')).toBe(true)
    expect(html).toContain('<title>Bridge basics</title>')
    expect(html).toContain('2 modules · 3 lessons · 9 cards · about 22 min')
    expect(html).toContain('1. Foundations')
    expect(html).toContain('Welcome')
    expect(html).toContain('Drill')
    expect(html).toContain('@media print')
  })

  it('marks a locked lesson as not open instead of hiding it', () => {
    expect(outlineToHtml(outline)).toContain('not open yet')
  })

  it('escapes a hostile lesson title rather than rendering it', () => {
    const hostile = buildCourseOutline({
      title: '<script>alert(1)</script>',
      modules: [
        {
          id: 1,
          title: '<b>Module</b>',
          lessons: [{ id: 1, title: '<img src=x onerror=alert(1)>', objective: 'x', exercises: 1 }],
        },
      ],
    })
    const html = outlineToHtml(hostile)
    expect(html).not.toContain('<script>alert(1)</script>')
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;')
  })

  it('adds a checks section only when there are findings', () => {
    expect(outlineToHtml(outline)).not.toContain('Outline checks')
    const withChecks = outlineToHtml(outline, [
      {
        code: 'lesson_without_cards',
        severity: 'warning',
        moduleId: 1,
        lessonId: 2,
        message: 'Setup has no cards.',
      },
    ])
    expect(withChecks).toContain('Outline checks')
    expect(withChecks).toContain('class="warning"')
  })
})
