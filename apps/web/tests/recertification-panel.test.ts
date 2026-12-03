/** Server render of the bulk re-certification panel (LMS-137). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { emptyCounts } from '@learning-hub/core/courses'
import {
  PreviewSheet,
  RecertificationPanel,
  RunStatus,
} from '../src/components/RecertificationPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('RecertificationPanel', () => {
  it('shows the three counts and the reasons for failures', () => {
    const out = html(
      React.createElement(PreviewSheet, {
        t: createTranslator('en'),
        p: {
          wouldReissue: 4,
          wouldFail: 2,
          alreadyCurrent: 7,
          skipped: 1,
          total: 14,
          failures: { audit_stale: 2 },
          batches: 1,
        },
      }),
    )
    expect(out).toContain('data-testid="recert-reissue"')
    expect(out).toContain('Would re-issue')
    expect(out).toContain('Audit is out of date: 2')
    expect(out).toContain('1 revoked or expired')
  })

  it('shows progress for a running run, in Arabic too', () => {
    const run = {
      id: 1,
      state: 'running' as const,
      counts: { ...emptyCounts(10), processed: 5, reissued: 5 },
    }
    expect(html(React.createElement(RunStatus, { run, t: createTranslator('en') }))).toContain(
      'Running 50%',
    )
    expect(html(React.createElement(RunStatus, { run, t: createTranslator('ar') }))).toContain(
      '50%',
    )
  })

  it('renders a loading status first', () => {
    expect(html(React.createElement(RecertificationPanel, { locale: 'ar' }))).toContain('dir="rtl"')
  })
})
