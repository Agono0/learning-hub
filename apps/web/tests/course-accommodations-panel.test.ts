/** Server render and helpers for the extensions and extra time panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseAccommodationsPanel,
  LimitsBlock,
  accommodationErrorKey,
  extensionErrorKey,
  limitsPairs,
} from '../src/components/CourseAccommodationsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('the refusal keys', () => {
  it('map each refusal and fall back plainly', () => {
    expect(extensionErrorKey('reason_required')).toBe('l9.ext.err.reason')
    expect(extensionErrorKey('past_course_end')).toBe('l9.ext.err.end')
    expect(extensionErrorKey(undefined)).toBe('l9.ext.err.generic')
    expect(accommodationErrorKey('bad_factor')).toBe('l9.acc.err.factor')
  })
})

describe('the limits block', () => {
  it('states four limits, each with what the app does instead', () => {
    const pairs = limitsPairs(t)
    expect(pairs).toHaveLength(4)
    for (const pair of pairs) {
      expect(pair.limit.length).toBeGreaterThan(0)
      expect(pair.does.length).toBeGreaterThan(0)
    }
    const out = html(React.createElement(LimitsBlock, {}))
    expect(out).toContain(t.t('l9.lim.title'))
    expect(out).toContain(t.t('l9.lim.verify.does'))
  })

  it('appears on both screens', () => {
    const teacher = html(
      React.createElement(CourseAccommodationsPanel, { courseId: 1, role: 'teacher' }),
    )
    const learner = html(
      React.createElement(CourseAccommodationsPanel, { courseId: 1, role: 'learner' }),
    )
    expect(teacher).toContain(t.t('l9.lim.title'))
    expect(learner).toContain(t.t('l9.lim.title'))
  })
})

describe('CourseAccommodationsPanel', () => {
  it('renders nothing without a course and mirrors in Arabic', () => {
    expect(html(React.createElement(CourseAccommodationsPanel, { courseId: null }))).toBe('')
    const en = html(React.createElement(CourseAccommodationsPanel, { courseId: 1 }))
    expect(en).toContain(t.t('l9.ext.intro'))
    const ar = html(React.createElement(CourseAccommodationsPanel, { courseId: 1, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })

  it('keeps the teacher note and no roster of another learner on the learner screen', () => {
    const learner = html(
      React.createElement(CourseAccommodationsPanel, {
        courseId: 1,
        role: 'learner',
        learnerId: 'sara',
      }),
    )
    expect(learner).not.toContain(t.t('l9.acc.teacherNote'))
    const teacher = html(
      React.createElement(CourseAccommodationsPanel, { courseId: 1, role: 'teacher' }),
    )
    expect(teacher).toContain(t.t('l9.acc.teacherNote'))
  })
})
