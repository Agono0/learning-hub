/** The language line renders the language, reads a null as not stated, and mirrors (LMS-184..186). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CourseLanguageLine } from '../src/components/CourseLanguageLine'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const ar = createTranslator('ar')

describe('CourseLanguageLine', () => {
  it('names the language and states the stance', () => {
    const out = html(React.createElement(CourseLanguageLine, { language: 'fr', appLanguage: 'en' }))
    expect(out).toContain(t.t('l9.lang.fr'))
    expect(out).toContain(t.t('l9.lang.otherLine'))
    expect(out).toContain(t.t('l9.lang.noTranslate'))
    expect(out).not.toMatch(/🇫🇷/u)
  })

  it('reads a null language as not stated', () => {
    const out = html(React.createElement(CourseLanguageLine, { language: null, appLanguage: 'en' }))
    expect(out).toContain(t.t('l9.lang.notStated'))
  })

  it('says nothing about a mismatch when the languages agree, and mirrors in Arabic', () => {
    const same = html(
      React.createElement(CourseLanguageLine, { language: 'ar', appLanguage: 'ar' }),
    )
    expect(same).not.toContain(t.t('l9.lang.otherLine'))
    const rtl = html(
      React.createElement(CourseLanguageLine, { language: 'en', appLanguage: 'ar', locale: 'ar' }),
    )
    expect(rtl).toContain('dir="rtl"')
    expect(rtl).toContain(ar.t('l9.lang.en'))
    expect(rtl).toContain(ar.t('l9.lang.otherLine'))
  })
})
