/** The progress view: totals, the next lesson, and each module's own row (LMS-208). */
import React, { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buildCourseOutline, summariseOutlineProgress } from '@learning-hub/core/courses'
import { OutlineProgressView } from '../src/components/OutlineProgressView'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { copy } from './support/copy'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

const progressOf = (statuses: (string | undefined)[]) => {
  const outline = buildCourseOutline({
    title: 'Bridge basics',
    modules: [
      {
        id: 1,
        title: 'Foundations',
        lessons: [
          { id: 1, title: 'Welcome', estMinutes: 5, exercises: 3, status: statuses[0] },
          { id: 2, title: 'Setup the table', estMinutes: 10, exercises: 4, status: statuses[1] },
        ],
      },
      {
        id: 2,
        title: 'Practice',
        lessons: [
          { id: 3, title: 'Opening lead', estMinutes: 7, exercises: 2, status: statuses[2] },
        ],
      },
    ],
  })
  return summariseOutlineProgress(outline)
}

describe('OutlineProgressView', () => {
  it('shows the course percentage and what is left', () => {
    const out = html(createElement(OutlineProgressView, { progress: progressOf(['completed']) }))
    expect(out).toContain('33%')
    expect(out).toContain('1 of 3')
    expect(out).toContain(copy('l9.outline.progress.remaining', { minutes: 17 }))
  })

  it('names the next lesson, in course order', () => {
    const out = html(createElement(OutlineProgressView, { progress: progressOf(['completed']) }))
    expect(out).toContain('Setup the table')
    expect(out).toContain('Foundations')
  })

  it('gives each module its own counts and what is left there', () => {
    const out = html(
      createElement(OutlineProgressView, {
        progress: progressOf(['completed', 'in_progress']),
      }),
    )
    expect(out).toContain('1 of 2 done, 50%')
    expect(out).toContain('0 of 1 done, 0%')
    expect(out).toContain('10 minutes left here')
  })

  it('links to the next lesson only when it is given a course', () => {
    const withCourse = html(
      createElement(OutlineProgressView, { progress: progressOf([]), courseId: 7 }),
    )
    const without = html(createElement(OutlineProgressView, { progress: progressOf([]) }))
    expect(withCourse).toContain('/courses/lesson?id=1')
    expect(without).not.toContain('/courses/lesson')
  })

  it('says a course with no lessons has no percentage instead of 0%', () => {
    const empty = summariseOutlineProgress(buildCourseOutline({ title: 'Empty', modules: [] }))
    const out = html(createElement(OutlineProgressView, { progress: empty }))
    expect(out).toContain('No lessons yet')
    expect(out).not.toContain('0% done')
    expect(out).not.toContain(en('l9.outline.progress.remaining', { minutes: 30 }))
  })

  it('renders in Arabic from the catalog, and right to left', () => {
    const out = html(
      createElement(OutlineProgressView, { progress: progressOf(['completed']), locale: 'ar' }),
    )
    expect(out).toContain('بقي')
    expect(out).toContain('dir="rtl"')
  })
})
