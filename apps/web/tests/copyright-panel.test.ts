/** Server render and helpers for the copyright panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  CopyrightPanel,
  ReportRow,
  copyrightErrorKey,
  type ReportView,
} from '../src/components/CopyrightPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const report: ReportView = {
  id: 'td_1',
  itemId: 'i1',
  reporter: 'sam',
  originalWork: 'Chapter 4',
  relationship: 'the author',
  body: null,
  state: 'reported',
  authorResponse: null,
  createdAt: Date.UTC(2026, 11, 1, 9, 0),
}

describe('copyrightErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(copyrightErrorKey('rights_required')).toBe('l9.copyright.err.rights')
    expect(copyrightErrorKey('original_work_required')).toBe('l9.copyright.err.original')
    expect(copyrightErrorKey('already_responded')).toBe('l9.copyright.err.responded')
    expect(copyrightErrorKey('publish_paused')).toBe('l9.copyright.err.paused')
    expect(copyrightErrorKey(undefined)).toBe('l9.copyright.err.generic')
  })
})

describe('ReportRow', () => {
  it('names the original work and offers a takedown, or a restore once taken down', () => {
    const out = html(
      React.createElement(ReportRow, { report, t, onTakedown: () => {}, onRestore: () => {} }),
    )
    expect(out).toContain('Chapter 4')
    expect(out).toContain(t.t('l9.copyright.takeDown'))
    const down = html(
      React.createElement(ReportRow, {
        report: { ...report, state: 'taken_down' },
        t,
        onTakedown: () => {},
        onRestore: () => {},
      }),
    )
    expect(down).toContain(t.t('l9.copyright.restore'))
  })
})

describe('CopyrightPanel', () => {
  it('draws nothing without a group', () => {
    const out = html(
      React.createElement(CopyrightPanel, { guildId: null, alias: 'ann', canModerate: false }),
    )
    expect(out).toBe('')
  })

  it('shows a real loading state and never claims an automatic scan', () => {
    const out = html(
      React.createElement(CopyrightPanel, { guildId: 1, alias: 'ann', canModerate: true }),
    )
    expect(out).toContain(t.t('l9.copyright.title'))
    expect(out).toContain(t.t('l9.copyright.loading'))
    expect(out.toLowerCase()).not.toContain('scan')
  })

  it('mirrors for Arabic', () => {
    const out = html(
      React.createElement(CopyrightPanel, {
        guildId: 1,
        alias: 'ann',
        canModerate: true,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
  })
})
