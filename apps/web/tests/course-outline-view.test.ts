/** Server render for the syllabus list: ordering, counts and the search filter (LMS-208). */
import React, { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buildCourseOutline } from '@learning-hub/core/courses'
import { OutlineListView } from '../src/components/CourseOutlinePanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

const outline = buildCourseOutline({
  title: 'Bridge basics',
  modules: [
    {
      id: 1,
      title: 'Foundations',
      lessons: [
        { id: 1, title: 'Welcome', estMinutes: 5, exercises: 3 },
        { id: 2, title: 'Setup the table', estMinutes: 10, exercises: 4, locked: true },
      ],
    },
    {
      id: 2,
      title: 'Practice',
      lessons: [{ id: 3, title: 'Opening lead', estMinutes: 7, exercises: 2 }],
    },
  ],
})

describe('OutlineListView', () => {
  it('renders every module and lesson in order with its counts', () => {
    const out = html(createElement(OutlineListView, { outline }))
    expect(out).toContain('1. Foundations')
    expect(out).toContain('2. Setup the table')
    expect(out).toContain('3 cards, ~5 min')
    expect(out).toContain('2. Practice')
    expect(out).not.toContain('outline-search-count')
  })

  it('shows a locked lesson as not open instead of hiding it', () => {
    expect(html(createElement(OutlineListView, { outline }))).toContain('Not open yet')
  })

  it('filters to matching lessons and says how many of the whole course are shown', () => {
    const out = html(createElement(OutlineListView, { outline, query: 'setup' }))
    expect(out).toContain('Setup the table')
    expect(out).not.toContain('Opening lead')
    expect(out).toContain('Showing 1 of 3 lessons')
  })

  it('keeps a module when its own title matches', () => {
    const out = html(createElement(OutlineListView, { outline, query: 'practice' }))
    expect(out).toContain('Opening lead')
    expect(out).not.toContain('Welcome')
  })

  it('says plainly when nothing matches', () => {
    const out = html(createElement(OutlineListView, { outline, query: 'zzz' }))
    expect(out).toContain('No lesson matches')
    expect(out).not.toContain('Foundations')
  })

  it('renders in Arabic from the catalog', () => {
    const out = html(createElement(OutlineListView, { outline, locale: 'ar' }))
    expect(out).toContain('غير متاح بعد')
  })
})
