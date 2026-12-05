/** Server render and helpers for the marking scale panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseMarkScalePanel,
  ScaleLine,
  scaleErrorKey,
} from '../src/components/CourseMarkScalePanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('scaleErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(scaleErrorKey('ranking_language')).toBe('l9.scale.err.ranking')
    expect(scaleErrorKey('marks_released')).toBe('l9.scale.err.locked')
    expect(scaleErrorKey('half_not_allowed')).toBe('l9.scale.err.half')
    expect(scaleErrorKey(undefined)).toBe('l9.scale.err.generic')
  })
})

describe('ScaleLine', () => {
  it('states the scale, and says so plainly when none is set', () => {
    expect(
      html(React.createElement(ScaleLine, { line: 'Percentage bands: Ready 50 to 100.', t })),
    ).toContain('Percentage bands: Ready 50 to 100.')
    expect(html(React.createElement(ScaleLine, { line: null, t }))).toContain(
      t.t('l9.scale.notSet'),
    )
  })
})

describe('CourseMarkScalePanel', () => {
  it('renders nothing without a course, and mirrors in Arabic', () => {
    expect(html(React.createElement(CourseMarkScalePanel, { courseId: null }))).toBe('')
    const en = html(React.createElement(CourseMarkScalePanel, { courseId: 1 }))
    expect(en).toContain(t.t('l9.scale.loading'))
    expect(en).toContain(t.t('l9.scale.intro'))
    const ar = html(React.createElement(CourseMarkScalePanel, { courseId: 1, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})
