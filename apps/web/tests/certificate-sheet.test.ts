/** Server render of the printable certificate in both languages (LMS-231 rule 8). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { sheetFacts } from '@learning-hub/core/courses'
import { CertificateSheet, SheetControls } from '../src/components/CertificateSheet'
import { MyCertificatesList } from '../src/components/MyCertificatesPanel'
import { copy } from './support/copy'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const facts = (over = {}) =>
  sheetFacts({
    snapshot: { title: 'الرسم', lessons: 5, estHours: 3, examScore: 0.9 },
    fallbackTitle: 'x',
    issuedAt: '2026-05-01T00:00:00.000Z',
    code: 'ABCD234567',
    state: 'issued',
    includeScore: false,
    ...over,
  })

describe('CertificateSheet', () => {
  it('shows the title, the code, the date and the hours in English, with no score', () => {
    const out = html(
      React.createElement(CertificateSheet, {
        facts: facts({ snapshot: { title: 'Drawing', lessons: 5, estHours: 3, examScore: 0.9 } }),
        t: createTranslator('en'),
        locale: 'en',
      }),
    )
    expect(out).toContain('ABCD234567')
    expect(out).toContain('May 1, 2026')
    expect(out).toContain(copy('l9.sheet.hours', { n: 3 }))
    expect(out).not.toContain('90%')
    expect(out).toContain('dir="ltr"')
  })

  it('prints where the code can be checked when the caller has an origin', () => {
    const withUrl = html(
      React.createElement(CertificateSheet, {
        facts: facts({ snapshot: { title: 'Drawing', lessons: 5, estHours: 3, examScore: 0.9 } }),
        t: createTranslator('en'),
        locale: 'en',
        verifyUrl: 'https://app.example/verify?code=ABCD234567',
      }),
    )
    expect(withUrl).toContain('https://app.example/verify?code=ABCD234567')
    const withoutUrl = html(
      React.createElement(CertificateSheet, {
        facts: facts({ snapshot: { title: 'Drawing', lessons: 5, estHours: 3, examScore: 0.9 } }),
        t: createTranslator('en'),
        locale: 'en',
      }),
    )
    expect(withoutUrl).not.toContain('/verify?code=')
  })

  it('reads right to left in Arabic with the code kept left to right', () => {
    const out = html(
      React.createElement(CertificateSheet, {
        facts: facts(),
        t: createTranslator('ar'),
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('الرسم')
    expect(out).toContain('ABCD234567')
    expect(out).toContain('2026')
  })

  it('adds the score only when included, and states a revoked state', () => {
    const t = createTranslator('en')
    expect(
      html(React.createElement(CertificateSheet, { facts: facts({ includeScore: true }), t })),
    ).toContain('final exam 90%')
    expect(
      html(React.createElement(CertificateSheet, { facts: facts({ state: 'revoked' }), t })),
    ).toContain('This certificate was revoked.')
  })

  it('has the print rule and an unticked score box', () => {
    const t = createTranslator('en')
    expect(html(React.createElement(CertificateSheet, { facts: facts(), t }))).toContain('@page')
    const c = html(
      React.createElement(SheetControls, {
        includeScore: false,
        onIncludeScore: () => {},
        hasScore: true,
        t,
      }),
    )
    expect(c).toContain('type="checkbox"')
    expect(c).not.toContain('checked')
  })
})

describe('MyCertificatesList', () => {
  it('lists rows with a link to the sheet, and says when there are none', () => {
    const t = createTranslator('en')
    const rows = [
      {
        courseId: 4,
        courseTitle: 'Drawing',
        code: 'ABCD234567',
        state: 'expired' as const,
        issuedAt: '2026-05-01T00:00:00.000Z',
        expiresAt: null,
      },
    ]
    const out = html(React.createElement(MyCertificatesList, { rows, t }))
    expect(out).toContain('/courses/certificate?id=4')
    expect(out).toContain('Expired')
    expect(html(React.createElement(MyCertificatesList, { rows: [], t }))).toContain(
      'no certificates yet',
    )
  })
})
