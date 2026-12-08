'use client'

/**
 * Verify changed — the last run of `npm run verify:changed`, on a screen.
 *
 * The command prints a table and writes `.verify-changed/report.json`; this page is that table for
 * anyone who wants to see what a branch was actually checked with, including which runs did not
 * finish. The numbers are not restated here: the page renders the report's own rows, so a run the
 * box killed shows up as one on the screen rather than as a missing row.
 *
 * The markup lives in `VerifyChangedView`, which takes translated labels and a direction, so the
 * Arabic RTL render is the same component as the English one.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { ListChecks } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, PageHeader, Skeleton } from '@/ui'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import {
  VerifyChangedView,
  type VerifyData,
  type VerifyLabels,
} from '@/components/diagnostics/verify-changed-view'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../diagnostics-lane-catalogs'

/** LRI…PDI around a Latin run inside a sentence in a right-to-left locale. */
function isolate(value: string): string {
  return value ? `\u2066${value}\u2069` : value
}

interface VerifyResponse {
  ok: boolean
  report: VerifyData | null
}

export default function VerifyPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['diagnostics', 'verify'],
    queryFn: () => apiGet<VerifyResponse>('/api/diagnostics/verify'),
  })
  const report = data?.report ?? null

  const labels: VerifyLabels = {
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
    summary: report
      ? t('diagnostics.verify.summary', {
          passed: report.summary.passed,
          failed: report.summary.failed,
          unverified: report.summary.unverified,
        })
      : '',
    // The timestamp and the sha are Latin inside an Arabic sentence, so they are isolated: without
    // this the bidi algorithm moves the leading digit of the sha to the other end of the line.
    generated: report ? t('diagnostics.common.measured', { at: isolate(report.generatedAt) }) : '',
    testsTitle: t('diagnostics.verify.tests.title'),
    testsNotRun: (workspace: string, why: string) =>
      t('diagnostics.verify.tests.notRun', { workspace: isolate(workspace), why: isolate(why) }),
    union: report?.union
      ? t('diagnostics.verify.union', {
          covered: report.union.distinct ?? 0,
          project: report.union.project ?? 0,
          missing: report.union.missing,
          peak: report.union.maxPeakMb,
          box: report.union.boxRam,
        })
      : '',
    limitsTitle: t('diagnostics.verify.limits.title'),
    skippedTitle: t('diagnostics.verify.skipped.title'),
    skippedRow: (file: string, why: string) =>
      t('diagnostics.verify.skipped.row', { file: isolate(file), why: isolate(why) }),
    emptyTitle: t('diagnostics.verify.empty.title'),
    emptyBody: t('diagnostics.verify.empty.body'),
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<ListChecks className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.verify.title')}
        subtitle={t('diagnostics.verify.subtitle')}
      />

      {isLoading && <Skeleton className="h-40 w-full" />}

      {/* A read that failed is not a run that measured nothing: the failure names itself and
          offers a retry, and `unmeasured` stays for the report that came back without rows. */}
      {isError && (
        <LocalizedLoadFailure
          error={error}
          what={t('diagnostics.verify.title')}
          onRetry={() => void refetch()}
        />
      )}

      {data && !report ? <Callout tone="info">{t('diagnostics.verify.unmeasured')}</Callout> : null}

      {report ? (
        <VerifyChangedView data={report} labels={labels} dir={dir === 'rtl' ? 'rtl' : 'ltr'} />
      ) : null}
    </div>
  )
}
