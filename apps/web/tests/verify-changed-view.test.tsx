/**
 * The verification panel, rendered as markup in both languages.
 *
 * The assertions that matter are the ones about honesty: a report with an unfinished run says it is
 * not verified, in a sentence and not only in a colour, and a `did-not-fit` row never wears the word
 * a passing row wears. That is the failure this whole command exists to prevent, so it is the first
 * thing the render test checks.
 */
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { createTranslator } from '@learning-hub/core/i18n'
import {
  VerifyChangedView,
  type VerifyData,
  type VerifyLabels,
} from '@/components/diagnostics/verify-changed-view'

const ARABIC = /[\u0600-\u06FF]/

function labels(locale: string): VerifyLabels {
  const { t } = createTranslator(locale)
  return {
    verified: t('diagnostics.verify.verified'),
    notVerified: t('diagnostics.verify.notVerified'),
    notVerifiedHint: t('diagnostics.verify.notVerifiedHint'),
    verdicts: {
      pass: t('diagnostics.verify.verdict.pass'),
      fail: t('diagnostics.verify.verdict.fail'),
      'did-not-fit': t('diagnostics.verify.verdict.didNotFit'),
      'timed-out': t('diagnostics.verify.verdict.timedOut'),
      'not-run': t('diagnostics.verify.verdict.notRun'),
    },
    columns: {
      file: t('diagnostics.verify.column.file'),
      partition: t('diagnostics.verify.column.partition'),
      exit: t('diagnostics.verify.column.exit'),
      peak: t('diagnostics.verify.column.peak'),
      verdict: t('diagnostics.verify.column.verdict'),
    },
    peak: (megabytes: number) => t('diagnostics.verify.peak', { megabytes }),
    summary: t('diagnostics.verify.summary', { passed: 1, failed: 0, unverified: 1 }),
    generated: t('diagnostics.common.measured', { at: '2026-12-03T00:00:00.000Z' }),
    testsTitle: t('diagnostics.verify.tests.title'),
    testsNotRun: (workspace: string, why: string) =>
      t('diagnostics.verify.tests.notRun', { workspace, why }),
    union: t('diagnostics.verify.union', {
      covered: 2,
      project: 7575,
      missing: 7573,
      peak: 1692,
      box: '1993MB',
    }),
    limitsTitle: t('diagnostics.verify.limits.title'),
    skippedTitle: t('diagnostics.verify.skipped.title'),
    skippedRow: (file: string, why: string) => t('diagnostics.verify.skipped.row', { file, why }),
    emptyTitle: t('diagnostics.verify.empty.title'),
    emptyBody: t('diagnostics.verify.empty.body'),
  }
}

const VERIFIED: VerifyData = {
  generatedAt: '2026-12-03T00:00:00.000Z',
  base: 'origin/main',
  head: 'HEAD',
  changed: 2,
  rows: [
    {
      file: 'packages/core/src/observability/spec-honesty.ts',
      package: '@learning-hub/core',
      partition: 'core:src/observability',
      exit: 0,
      peakRssMb: 1493,
      verdict: 'pass',
    },
  ],
  skipped: [],
  tests: { rows: [], skipped: [], notRun: [] },
  union: {
    partitionsSum: 1,
    distinct: 1,
    project: 7575,
    missing: 7574,
    duplicates: 0,
    maxPeakMb: 1493,
    compiler: 'native(Version 7.0.2)',
    heap: 'inert',
    boxRam: '1993MB',
  },
  summary: { verdict: 'pass', verified: true, passed: 1, failed: 0, unverified: 0, rows: 1 },
  limits: [
    'Partitions are separate programs, so a duplicate identifier across two partitions is invisible here.',
  ],
}

const UNFINISHED: VerifyData = {
  ...VERIFIED,
  rows: [
    ...VERIFIED.rows,
    {
      file: 'apps/web/src/components/diagnostics/verify-changed-view.tsx',
      package: '@learning-hub/web',
      partition: 'web:src/components/diagnostics',
      exit: 137,
      peakRssMb: 1692,
      verdict: 'did-not-fit',
      note: 'kernel kill',
    },
  ],
  summary: {
    verdict: 'did-not-fit',
    verified: false,
    passed: 1,
    failed: 0,
    unverified: 1,
    rows: 2,
  },
}

describe('the verification panel', () => {
  it('says verified when every run finished', () => {
    const html = renderToStaticMarkup(
      <VerifyChangedView data={VERIFIED} labels={labels('en')} dir="ltr" />,
    )
    expect(html).toContain('data-verified="true"')
    expect(html).toContain('Verified')
    expect(html).not.toContain('data-testid="not-verified"')
    expect(html).toContain('data-verdict="pass"')
  })

  it('says not verified, in a sentence, when one run did not finish', () => {
    const html = renderToStaticMarkup(
      <VerifyChangedView data={UNFINISHED} labels={labels('en')} dir="ltr" />,
    )
    expect(html).toContain('data-verified="false"')
    expect(html).toContain('Not verified')
    expect(html).toContain('data-testid="not-verified"')
    expect(html).toContain('did not finish')
  })

  it('gives the unfinished row its own word, never the passing one', () => {
    const html = renderToStaticMarkup(
      <VerifyChangedView data={UNFINISHED} labels={labels('en')} dir="ltr" />,
    )
    expect(html).toContain('data-verdict="did-not-fit"')
    expect(html).toContain('did not fit')
    const passing = html.slice(html.indexOf('data-verdict="pass"'))
    expect(passing.slice(0, passing.indexOf('</tr>'))).toContain('pass')
    const unfinished = html.slice(html.indexOf('data-verdict="did-not-fit"'))
    expect(unfinished.slice(0, unfinished.indexOf('</tr>'))).not.toContain('>pass<')
  })

  it('renders the same markup in Arabic, with paths and numbers still Latin', () => {
    const html = renderToStaticMarkup(
      <VerifyChangedView data={UNFINISHED} labels={labels('ar')} dir="rtl" />,
    )
    expect(html).toContain('dir="rtl"')
    expect(html).toMatch(ARABIC)
    expect(html).toContain('apps/web/src/components/diagnostics/verify-changed-view.tsx')
    expect(html).toContain('1692')
    expect(html).not.toContain('{')
  })

  it('says nothing to verify rather than showing an empty table', () => {
    const empty: VerifyData = { ...VERIFIED, rows: [], summary: { ...VERIFIED.summary, rows: 0 } }
    const html = renderToStaticMarkup(
      <VerifyChangedView data={empty} labels={labels('en')} dir="ltr" />,
    )
    expect(html).toContain('Nothing to verify')
    expect(html).not.toContain('<table')
  })
})
