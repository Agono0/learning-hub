/** Server render of the public check (LMS-133), both languages. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { CertificateVerify, VerifyResult } from '../src/components/CertificateVerify'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('CertificateVerify', () => {
  it('shows state, title, name and dates for a hit, with the identity note', () => {
    const out = html(
      React.createElement(VerifyResult, {
        t: createTranslator('en'),
        check: {
          found: true,
          state: 'issued',
          courseTitle: 'Drawing',
          holderName: 'Sam',
          issuedAt: '2026-05-01T00:00:00.000Z',
          expiresAt: null,
        },
      }),
    )
    for (const s of [
      'This certificate is current.',
      'Drawing',
      'Held by Sam',
      'Issued',
      'not proof of identity',
    ]) {
      expect(out).toContain(s)
    }
  })

  it('shows a revoked certificate without the identity note, and one short miss', () => {
    const t = createTranslator('en')
    const revoked = html(
      React.createElement(VerifyResult, {
        t,
        check: { found: true, state: 'revoked', courseTitle: 'Drawing' },
      }),
    )
    expect(revoked).toContain('was revoked')
    expect(revoked).not.toContain('identity')
    expect(html(React.createElement(VerifyResult, { t, check: { found: false } }))).toContain(
      'No certificate matches',
    )
  })

  it('renders the form in Arabic, mirrored, with the code box left to right', () => {
    const out = html(React.createElement(CertificateVerify, { locale: 'ar' }))
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('dir="ltr"')
    expect(out).toContain('رمز الشهادة')
    expect(out).toContain('لا يعرض الدرجات')
  })
})
