/** Server render and helpers for the reports panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  GuildReportsPanel,
  QueueRow,
  reportErrorKey,
  type QueueReportView,
} from '../src/components/GuildReportsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const report: QueueReportView = {
  id: 'gr_1',
  itemKey: 'msg-9',
  reason: 'minor_safety',
  snapshot: 'meet me alone after class',
  createdAt: Date.UTC(2026, 11, 1, 9, 0),
}

describe('reportErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(reportErrorKey('already_reported')).toBe('l9.reports.already')
    expect(reportErrorKey('reason_required')).toBe('l9.reports.reasonRequired')
    expect(reportErrorKey('forbidden')).toBe('l9.reports.notStaff')
    expect(reportErrorKey(undefined)).toBe('l9.reports.err.generic')
  })
})

describe('QueueRow', () => {
  it('words the reason, keeps the item key and offers the three decisions', () => {
    const out = html(
      React.createElement(QueueRow, {
        report,
        t,
        note: '',
        busy: false,
        onNote: () => {},
        onResolve: () => {},
      }),
    )
    expect(out).toContain(t.t('l9.reports.reason.minor_safety'))
    expect(out).toContain('msg-9')
    expect(out).toContain(t.t('l9.reports.actioned'))
    expect(out).toContain(t.t('l9.reports.noAction'))
    expect(out).toContain(t.t('l9.reports.duplicate'))
  })
})

describe('GuildReportsPanel', () => {
  it('draws nothing without a group', () => {
    const out = html(
      React.createElement(GuildReportsPanel, { guildId: null, alias: 'ann', canModerate: false }),
    )
    expect(out).toBe('')
  })

  it('shows a real loading state while the queue is read', () => {
    const out = html(
      React.createElement(GuildReportsPanel, { guildId: 1, alias: 'ann', canModerate: true }),
    )
    expect(out).toContain(t.t('l9.reports.title'))
    expect(out).toContain(t.t('l9.reports.loading'))
  })

  it('mirrors for Arabic', () => {
    const out = html(
      React.createElement(GuildReportsPanel, {
        guildId: 1,
        alias: 'ann',
        canModerate: true,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
  })
})
