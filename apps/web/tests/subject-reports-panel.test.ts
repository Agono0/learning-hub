/** Server render and helpers for the group report sheet. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  ReportReceipt,
  SubjectReportPanel,
  subjectReportErrorKey,
} from '../src/components/SubjectReportPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('subjectReportErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(subjectReportErrorKey('bad_subject')).toBe('l9.reports.err.subject')
    expect(subjectReportErrorKey('too_many_open')).toBe('l9.reports.err.open')
    expect(subjectReportErrorKey('not_moderator')).toBe('l9.reports.err.reader')
    expect(subjectReportErrorKey(undefined)).toBe('l9.reports.err.generic')
  })
})

describe('ReportReceipt', () => {
  it('shows the receipt with its label', () => {
    const out = html(React.createElement(ReportReceipt, { text: 'Report sr_1 filed.', t }))
    expect(out).toContain(t.t('l9.reports.receiptLabel'))
    expect(out).toContain('Report sr_1 filed.')
  })
})

describe('SubjectReportPanel', () => {
  it('renders nothing without a guild and its loading state with one', () => {
    expect(html(React.createElement(SubjectReportPanel, { guildId: null, alias: 'ann' }))).toBe('')
    const loading = html(React.createElement(SubjectReportPanel, { guildId: 1, alias: 'ann' }))
    expect(loading).toContain(t.t('l9.reports.title'))
    expect(loading).toContain(t.t('l9.reports.loading'))
  })

  it('mirrors in Arabic', () => {
    const ar = html(
      React.createElement(SubjectReportPanel, { guildId: 1, alias: 'ann', locale: 'ar' }),
    )
    expect(ar).toContain('dir="rtl"')
  })
})
