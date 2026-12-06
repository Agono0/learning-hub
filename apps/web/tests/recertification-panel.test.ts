/** Server render of the bulk re-certification panel (LMS-137). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createTranslator, ensureCatalog } from '@learning-hub/core/i18n/index'
import { emptyCounts } from '@learning-hub/core/courses'
import {
  PreviewSheet,
  RecertificationPanel,
  RunStatus,
} from '../src/components/RecertificationPanel'

// Exercise the component through a translator carrying Arabic lane catalogs during SSR.
vi.mock('@/lib/use-app-translator', async () => {
  const { createTranslator: make } = await import('@learning-hub/core/i18n/index')
  return { useAppTranslator: () => make('ar') }
})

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

  // The Arabic intro counts certificates with a plural block, which takes a number. The panel once
  // passed the count already formatted as a string, and the Arabic render threw, which took the whole
  // course page down for every Arabic reader (the panel is on every course page).
  it('renders the intro in Arabic with the batch size as a number', async () => {
    expect(await ensureCatalog('ar')).toBe(true)
    const t = createTranslator('ar')
    expect(() => t.t('l9.recert.intro', { count: 500 })).not.toThrow()
    expect(() => t.t('l9.recert.intro', { count: '500' })).toThrow(/finite number/)
    const out = html(React.createElement(RecertificationPanel, { locale: 'ar' }))
    expect(out).toContain('شهادة')
  })
})
