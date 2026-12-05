/** Server render of the bulk re-certification panel (LMS-137). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'

/**
 * The panel reads its translator through `useAppTranslator`, which builds one from the lane catalogs
 * registered in this process. A server render registers none of the Arabic lanes, so the panel's own
 * translator has no `l9.recert.intro` and the message is never parsed - which is why an Arabic
 * plural bug was invisible here. Handing the component a translator that already carries the Arabic
 * lane is what puts that message in front of it.
 */
vi.mock('@/lib/use-app-translator', async () => {
  const { createTranslator: make } = await import('@learning-hub/core/i18n/index')
  return { useAppTranslator: () => make('ar') }
})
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

  it('renders the Arabic intro, whose plural needs the number and not a formatted string', () => {
    // `l9.recert.intro` is a plain {count} in English and a plural in Arabic, and the plural engine
    // refuses a pre-formatted string: handing it formatAppNumber's output throws
    // "plural {count} needs a finite number, got the string \"500\"", and the Arabic panel hit the
    // error boundary instead of rendering. Reintroduce that call and this case fails with exactly
    // that message.
    const out = html(React.createElement(RecertificationPanel, { locale: 'ar' }))
    expect(out).toContain('يعدّ أولًا')
    expect(out).toContain('شهادة')
  })

  it('renders a loading status first', () => {
    expect(html(React.createElement(RecertificationPanel, { locale: 'ar' }))).toContain('dir="rtl"')
  })
})
