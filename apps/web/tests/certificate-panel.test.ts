/** Server render of the certificate body, the check result and the panel (LMS-131 to LMS-134). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CertificateBody,
  CertificatePanel,
  CheckResult,
  expiryLine,
  type CertificateRow,
} from '../src/components/CertificatePanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const ar = createTranslator('ar')
const cert: CertificateRow = {
  courseTitle: 'Drawing',
  code: 'LH-ABCDE-FGHJK2',
  state: 'issued',
  issuedAt: '2026-01-10T00:00:00.000Z',
  reissuedAt: null,
  expiresAt: null,
  holderName: null,
  history: [],
  reissueDue: false,
  validityMonths: null,
}

describe('CertificateBody', () => {
  it('says a certificate with no period does not expire', () => {
    const out = html(React.createElement(CertificateBody, { cert, t }))
    expect(out).toContain(t.t('l9.cert.noExpiry'))
    expect(out).toContain('LH-ABCDE-FGHJK2')
    expect(out).toContain('dir="ltr"')
  })

  it('states the expiry as a dated sentence and marks an expired one', () => {
    const expired = { ...cert, state: 'expired' as const, expiresAt: '2026-02-10T00:00:00.000Z' }
    expect(expiryLine(expired, t, 'en')).toContain('Expired on')
    expect(html(React.createElement(CertificateBody, { cert: expired, t }))).toContain(
      t.t('l9.cert.state.expired'),
    )
  })

  it('keeps earlier issues visible and shows the reason only when staff pass it', () => {
    const withHistory = {
      ...cert,
      reissuedAt: '2026-03-01T00:00:00.000Z',
      history: [{ code: cert.code, issuedAt: cert.issuedAt, expiresAt: null, reason: 'reissued' }],
    }
    const out = html(React.createElement(CertificateBody, { cert: withHistory, t }))
    expect(out).toContain('cert-history')
    expect(out).not.toContain('cert-revoked-internal')
    const revoked = {
      ...cert,
      state: 'revoked' as const,
      revoked: { at: 'x', reason: 'integrity_finding', note: 'copied' },
    }
    const staffView = html(React.createElement(CertificateBody, { cert: revoked, t }))
    expect(staffView).toContain('cert-revoked-internal')
    expect(staffView).not.toContain('cert-expiry')
    const learnerView = html(
      React.createElement(CertificateBody, { cert: { ...revoked, revoked: undefined }, t }),
    )
    expect(learnerView).toContain(t.t('l9.cert.state.revoked'))
    expect(learnerView).not.toContain('copied')
  })

  it('shows the empty state and renders in Arabic', () => {
    expect(html(React.createElement(CertificateBody, { cert: null, t }))).toContain(
      t.t('l9.cert.none'),
    )
    expect(html(React.createElement(CertificateBody, { cert, t: ar }))).toContain(
      ar.t('l9.cert.state.issued'),
    )
  })
})

describe('CheckResult', () => {
  it('says not found with no suggestions', () => {
    const out = html(React.createElement(CheckResult, { check: { found: false }, t }))
    expect(out).toContain('check-none')
  })

  it('shows title and date, and the name only when present', () => {
    const base = {
      found: true,
      state: 'issued' as const,
      courseTitle: 'Drawing',
      issuedAt: cert.issuedAt,
    }
    const hidden = html(React.createElement(CheckResult, { check: base, t }))
    expect(hidden).toContain('Drawing')
    expect(hidden).not.toContain('Sam')
    expect(
      html(React.createElement(CheckResult, { check: { ...base, holderName: 'Sam' }, t })),
    ).toContain('Sam')
  })
})

describe('CertificatePanel', () => {
  it('renders the loading state, the check form and the heading on the server', () => {
    const out = html(React.createElement(CertificatePanel, { courseId: 1 }))
    expect(out).toContain(t.t('l9.cert.title'))
    expect(out).toContain(t.t('l9.cert.loading'))
    expect(out).toContain('cert-check')
  })
})
