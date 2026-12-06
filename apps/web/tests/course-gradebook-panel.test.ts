/** Server render and helpers for the gradebook panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CourseGradebookPanel,
  WeightsLine,
  gradebookErrorKey,
  type GradebookView,
} from '../src/components/CourseGradebookPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const view: GradebookView = {
  courseId: 1,
  categories: [
    { id: '1', label: 'Exercises', weight: 30 },
    { id: '2', label: 'Exam', weight: 30 },
  ],
  periods: [],
  items: [],
  missing: 'skip',
  weights: 60,
  warning: 'The weights add up to 60, not 100.',
  total: { percent: 84, categories: [], uncategorised: null, warning: null },
  history: [],
}

describe('gradebookErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(gradebookErrorKey('periods_overlap')).toBe('l9.gb.err.overlap')
    expect(gradebookErrorKey('bad_rule')).toBe('l9.gb.err.rule')
    expect(gradebookErrorKey(undefined)).toBe('l9.gb.err.generic')
  })
})

describe('WeightsLine', () => {
  it('states the sum and the rule the total still uses', () => {
    const out = html(React.createElement(WeightsLine, { view }))
    expect(out).toContain(t.t('l9.gb.weights'))
    expect(out).toContain('60')
    expect(out).toContain('not 100')
  })
})

describe('CourseGradebookPanel', () => {
  it('renders nothing without a course, and mirrors in Arabic', () => {
    expect(html(React.createElement(CourseGradebookPanel, { courseId: null }))).toBe('')
    const en = html(React.createElement(CourseGradebookPanel, { courseId: 1 }))
    expect(en).toContain(t.t('l9.gb.loading'))
    expect(en).toContain(t.t('l9.gb.intro'))
    const ar = html(React.createElement(CourseGradebookPanel, { courseId: 1, locale: 'ar' }))
    expect(ar).toContain('dir="rtl"')
  })
})

describe('WeightsLine locale', () => {
  it('takes the panel locale instead of a hardcoded English translator (#2542)', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../src/components/CourseGradebookPanel.tsx', import.meta.url), 'utf8')
    expect(src).not.toMatch(/useAppTranslator\('en'\)/)
    expect(src).toContain('<WeightsLine view={view} locale={locale} />')
    const out = html(React.createElement(WeightsLine, { view, locale: 'en' }))
    expect(out).toContain(t.t('l9.gb.weights'))
  })
})

describe('CourseGradebookPanel save', () => {
  it('re-seeds the weight rows from the saved view, as a refresh does (#2542)', async () => {
    const { readFileSync } = await import('node:fs')
    const src = readFileSync(new URL('../src/components/CourseGradebookPanel.tsx', import.meta.url), 'utf8')
    const act = src.slice(src.indexOf('const act = async'))
    expect(act.slice(0, act.indexOf('finally'))).toContain('seedRows(res)')
  })
})
