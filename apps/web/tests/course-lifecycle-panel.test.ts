/** Server render and helpers for the retire, copy and skip panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseLifecyclePanel,
  RetiredLine,
  lifecycleErrorKey,
} from '../src/components/CourseLifecyclePanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('the refusal keys', () => {
  it('map each refusal and fall back plainly', () => {
    expect(lifecycleErrorKey('reason_required')).toBe('l9.life.err.reason')
    expect(lifecycleErrorKey('already_retired')).toBe('l9.life.err.already')
    expect(lifecycleErrorKey('not_retired')).toBe('l9.life.err.not')
    expect(lifecycleErrorKey(undefined)).toBe('l9.life.err.generic')
  })
})

describe('RetiredLine', () => {
  it('renders one line with the reason in words, and nothing on a live course', () => {
    const out = html(
      React.createElement(RetiredLine, {
        lifecycle: {
          courseId: '1',
          retiredAt: 1,
          retiredReason: 'replaced',
          retiredBy: 'owner',
        },
      }),
    )
    expect(out).toContain(t.t('l9.life.retired'))
    expect(out).toContain(t.t('l9.life.reason.replaced'))
    const live = html(
      React.createElement(RetiredLine, {
        lifecycle: { courseId: '1', retiredAt: null, retiredReason: null, retiredBy: null },
      }),
    )
    expect(live).toBe('')
  })
})

describe('CourseLifecyclePanel', () => {
  it('renders nothing without a course or track, and mirrors in Arabic', () => {
    expect(html(React.createElement(CourseLifecyclePanel, { courseId: null }))).toBe('')
    const en = html(React.createElement(CourseLifecyclePanel, { courseId: 1 }))
    expect(en).toContain(t.t('l9.life.intro'))
    expect(en).toContain(t.t('l9.life.loading'))
    const ar = html(React.createElement(CourseLifecyclePanel, { courseId: 1, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})
