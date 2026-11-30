/** Server render and helpers for the retire, copy and skip panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseLifecyclePanel,
  LimitList,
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

  it('states the boundary and offers no privileged control', () => {
    const out = html(React.createElement(CourseLifecyclePanel, { courseId: 1 }))
    expect(out).toContain(t.t('l9.life.noAuthority'))
    expect(out).not.toContain(t.t('l9.life.retire'))
    expect(out).not.toContain(t.t('l9.life.copy'))
    expect(out).not.toContain(t.t('l9.life.slugSave'))
    expect(out).not.toContain(t.t('l9.lang.save'))
    expect(out).not.toContain(t.t('l9.del.delete'))
  })
})

describe('LimitList (LMS-183)', () => {
  const operations = [
    { key: 'l9.del.noBulk', does: 'l9.del.noBulk.does' },
    { key: 'l9.del.noAutoRetire', does: 'l9.del.noAutoRetire.does' },
  ]

  it('states each limit with what happens instead', () => {
    const out = html(React.createElement(LimitList, { operations }))
    expect(out).toContain(t.t('l9.del.noBulk'))
    expect(out).toContain(t.t('l9.del.noBulk.does'))
    expect(out).toContain(t.t('l9.del.noAutoRetire.does'))
  })

  it('mirrors in Arabic and says it is loading before the list arrives', () => {
    const ar = html(React.createElement(LimitList, { operations, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
    expect(ar).toContain(createTranslator('ar').t('l9.del.noBulk'))
    const empty = html(React.createElement(LimitList, { operations: [] }))
    expect(empty).toContain(t.t('l9.del.none'))
  })
})
