/** Server render of the audit result and panel (LMS-130, LMS-136). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { AuditResultView, CompletionAuditPanel } from '../src/components/CompletionAuditPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const done = {
  id: 1,
  ranAt: 0,
  stale: false,
  result: {
    status: 'done' as const,
    complete: false,
    ruleVersion: 2,
    items: [
      {
        key: 'lessons' as const,
        met: false,
        decidedBy: ['lesson:4'],
        detail: '1 of 2 lessons complete',
      },
    ],
  },
}

describe('AuditResultView', () => {
  it('shows an empty state before any run', () => {
    expect(html(React.createElement(AuditResultView, { audit: null, t }))).toContain(
      t.t('l9.audit.none'),
    )
  })

  it('names the deciding record and the rule version', () => {
    const out = html(React.createElement(AuditResultView, { audit: done, t }))
    expect(out).toContain('lesson:4')
    expect(out).toContain(t.t('l9.audit.notMet'))
    expect(out).toContain('rule version 2')
    expect(out).not.toContain('audit-stale')
  })

  it('says a stale result is out of date', () => {
    const out = html(React.createElement(AuditResultView, { audit: { ...done, stale: true }, t }))
    expect(out).toContain('audit-stale')
    expect(out).toContain(t.t('l9.audit.stale'))
  })

  it('shows the no-rule message and never a complete line', () => {
    const out = html(
      React.createElement(AuditResultView, {
        audit: { ...done, result: { status: 'no_rule' } },
        t,
      }),
    )
    expect(out).toContain(t.t('l9.audit.noRule'))
    expect(out).not.toContain(t.t('l9.audit.complete'))
  })
})

describe('CompletionAuditPanel', () => {
  it('renders the title and a run control with a loading state', () => {
    const out = html(React.createElement(CompletionAuditPanel, { courseId: 1 }))
    expect(out).toContain(t.t('l9.audit.title'))
    expect(out).toContain(t.t('l9.audit.run'))
    expect(out).toContain(t.t('l9.audit.loading'))
  })
})
