/** The catalogue language filter states what it hid and mirrors (LMS-185 rule 3). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CourseLanguageFilter } from '../src/components/CourseLanguageFilter'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const ar = createTranslator('ar')

describe('CourseLanguageFilter', () => {
  it('lists every language, states the hidden count when filtering, and says none are hidden otherwise', () => {
    const filtered = html(
      React.createElement(CourseLanguageFilter, { value: 'ar', onChange: () => {}, excluded: 3 }),
    )
    expect(filtered).toContain(t.t('l9.lang.filterAll'))
    expect(filtered).toContain(t.t('l9.lang.ar'))
    expect(filtered).toContain(`${t.t('l9.lang.filterHidden')} 3`)
    const all = html(
      React.createElement(CourseLanguageFilter, { value: 'all', onChange: () => {}, excluded: 0 }),
    )
    expect(all).toContain(t.t('l9.lang.filterNone'))
  })

  it('mirrors in Arabic', () => {
    const rtl = html(
      React.createElement(CourseLanguageFilter, {
        value: 'en',
        onChange: () => {},
        excluded: 1,
        locale: 'ar',
      }),
    )
    expect(rtl).toContain('dir="rtl"')
    expect(rtl).toContain(ar.t('l9.lang.filterHidden'))
  })
})
