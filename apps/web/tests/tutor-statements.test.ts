/** The tutoring statements render in both locales and promise nothing the app does not do. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LANE_EN } from '@learning-hub/core/i18n/catalogs/lanes'
import { LANE_AR } from '@learning-hub/core/i18n/catalogs/lanes/ar'
import { STATEMENT_KEYS, TutorStatements } from '../src/components/TutorStatementsNote'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('TutorStatements', () => {
  it('has an English and Arabic line for every statement', () => {
    for (const key of [...STATEMENT_KEYS, 'l9.statement.title']) {
      expect(LANE_EN[key], key).toBeTruthy()
      expect(LANE_AR[key], key).toBeTruthy()
    }
  })
  it('states self-declared, no verification, no payment and no safety claim in English', () => {
    const out = html(React.createElement(TutorStatements, { locale: 'en' }))
    expect(out).toContain('self-declared')
    expect(out).toContain('does not verify')
    expect(out).toContain('No payment is taken')
    expect(out).toContain(en('l9.statement.safeguarding'))
    expect(out).toContain('dir="ltr"')
  })
  it('renders right to left in Arabic', () => {
    const out = html(React.createElement(TutorStatements, { locale: 'ar' }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('لا يُؤخذ أي دفع هنا')
  })
  it('names no price, rating or quality promise as a feature', () => {
    const out = html(React.createElement(TutorStatements, { locale: 'en' })).toLowerCase()
    expect(out).not.toContain('verified tutor')
    expect(out).not.toContain('top rated')
  })
})

describe('TutorStatements pause line', () => {
  it('shows the end and the count only while paused', () => {
    const paused = html(
      React.createElement(TutorStatements, {
        locale: 'en',
        pause: { paused: true, until: Date.UTC(2026, 11, 20), count: 3 },
      }),
    )
    expect(paused).toContain('request-pause')
    expect(paused).toContain('You missed 3')
    const clear = html(
      React.createElement(TutorStatements, { locale: 'en', pause: { paused: false } }),
    )
    expect(clear).not.toContain('request-pause')
  })
})
