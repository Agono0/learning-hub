'use client'

/**
 * Duplicate rows (spec 22.9 REL-1003).
 *
 * The app relies on a few uniqueness rules: one certificate per course, one enrolment per learner
 * per course, one leader per guild. This screen asks two questions of the live database and shows
 * both answers: are there rows that break a rule, and is the index that should have prevented it
 * still there. A duplicate next to a present index is a data problem; a duplicate next to a missing
 * index is a schema problem, and they need different fixes.
 *
 * What the screen could not check is shown, with the reason, rather than left out: a health screen
 * that silently drops a set reads as an all-clear.
 *
 * Nothing here writes. Which certificate is the real one is a person's decision, not a repair.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { Copy, RefreshCw } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { uncheckedReasonKey } from '@/lib/failure-reason-keys'
import { measuredAtText } from '@/lib/measurement-time'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../diagnostics-lane-catalogs'

interface DuplicateGroup {
  key: string
  groupValue: string
  count: number
  earliestAt: string
  latestAt: string
}

interface DuplicateFinding extends DuplicateGroup {
  severity: 'S2' | 'ticket'
  constraintPresent: boolean
}

interface DuplicateReport {
  checkedAt: string
  limit: number
  findings: DuplicateFinding[]
  unchecked: { key: string; reason: string }[]
  uncheckedIndexes: string[]
  liveConstraints: { key: string; index: string }[]
  reachedLimit: boolean
}

/** The spec's set key to the copy that explains it, in the reader's language. */
const SET_COPY: Record<string, { title: string; body: string }> = {
  'certificate-per-learner-course': {
    title: 'diagnostics.duplicates.set.certificate.title',
    body: 'diagnostics.duplicates.set.certificate.body',
  },
  'active-enrolment-per-learner-course': {
    title: 'diagnostics.duplicates.set.enrolment.title',
    body: 'diagnostics.duplicates.set.enrolment.body',
  },
  'owner-per-guild': {
    title: 'diagnostics.duplicates.set.guild.title',
    body: 'diagnostics.duplicates.set.guild.body',
  },
}

/**
 * Why a set could not be checked, by the key the server names it with. The server sends its reason
 * as an English sentence, so without this a page whose frame is Arabic prints English inside it;
 * a key this map does not know still shows the server's own words rather than nothing.
 */
const UNCHECKED_COPY: Record<string, string> = {
  'accepted-answer-per-question': 'diagnostics.duplicates.unchecked.reason.acceptedAnswer',
}

export default function DuplicatesPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)

  const report = useQuery({
    queryKey: ['diagnostics', 'duplicates'],
    queryFn: () => apiGet<DuplicateReport>('/api/diagnostics/duplicates'),
  })

  // A 200 is not a payload: the page prints `findings`, `unchecked`, `uncheckedIndexes` and
  // `liveConstraints` off this read, so a body without them (a proxy, a partial deploy, a handler
  // answering `{}`) is the failure state below - the one that already has a retry - and not a throw
  // on `findings.length`.
  const shapeOk =
    report.data === undefined ||
    (Array.isArray(report.data?.findings) &&
      Array.isArray(report.data?.unchecked) &&
      Array.isArray(report.data?.uncheckedIndexes) &&
      Array.isArray(report.data?.liveConstraints))

  const dirty = (report.data?.findings?.length ?? 0) > 0

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<Copy className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.duplicates.title')}
        subtitle={t('diagnostics.duplicates.subtitle')}
      />

      {report.isLoading && <Skeleton className="h-32 w-full" />}
      {(report.isError || !shapeOk) && (
        <div className="flex flex-wrap items-center gap-2" data-testid="duplicates-failed">
          <Callout tone="warning">{t('diagnostics.duplicates.error')}</Callout>
          <Button
            variant="secondary"
            disabled={report.isFetching}
            onClick={() => void report.refetch()}
          >
            {t('diagnostics.duplicates.retry')}
          </Button>
        </div>
      )}

      {shapeOk && report.data && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <Badge tone={dirty ? 'warning' : 'success'}>
              {dirty
                ? t('diagnostics.duplicates.state.dirty')
                : t('diagnostics.duplicates.state.clean')}
            </Badge>
            <Badge tone="neutral">
              {t('diagnostics.duplicates.checkedAt', {
                when: measuredAtText(locale, report.data.checkedAt),
              })}
            </Badge>
            <Button
              variant="ghost"
              onClick={() => void report.refetch()}
              disabled={report.isFetching}
              data-testid="duplicates-recheck"
            >
              <RefreshCw className="me-1 h-4 w-4" aria-hidden />
              {t('diagnostics.duplicates.recheck')}
            </Button>
          </div>

          {report.data.reachedLimit && (
            <Callout tone="warning">{t('diagnostics.duplicates.reachedLimit')}</Callout>
          )}

          {!dirty ? (
            <EmptyState
              icon={<Copy className="h-5 w-5" />}
              title={t('diagnostics.duplicates.clean.title')}
            >
              {t('diagnostics.duplicates.clean.body')}
            </EmptyState>
          ) : (
            <ul className="flex flex-col gap-3">
              {report.data.findings.map((finding) => {
                const copy = SET_COPY[finding.key]
                const live = report.data!.liveConstraints.find((entry) => entry.key === finding.key)
                return (
                  <li
                    key={`${finding.key}:${finding.groupValue}`}
                    className="rounded-2xl border border-neutral-200 dark:border-(--hub-border) p-4"
                    data-testid={`duplicate-${finding.key}`}
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={finding.severity === 'S2' ? 'warning' : 'neutral'}>
                        {finding.severity === 'S2'
                          ? t('diagnostics.duplicates.severity.s2')
                          : t('diagnostics.duplicates.severity.ticket')}
                      </Badge>
                      <span className="text-sm font-semibold text-strong">
                        {copy ? t(copy.title) : finding.key.replace(/[-_]+/g, ' ')}
                      </span>
                      <Badge tone={finding.constraintPresent ? 'success' : 'warning'}>
                        {finding.constraintPresent
                          ? t('diagnostics.duplicates.constraint.present')
                          : t('diagnostics.duplicates.constraint.absent')}
                      </Badge>
                    </div>
                    {copy && <p className="mt-1 text-xs text-secondary">{t(copy.body)}</p>}
                    <p className="mt-2 font-mono text-xs text-tertiary">{finding.groupValue}</p>
                    <p className="mt-1 text-xs text-secondary">
                      {t('diagnostics.duplicates.group', { count: finding.count })} ·{' '}
                      {t('diagnostics.duplicates.age', {
                        earliest: measuredAtText(locale, finding.earliestAt),
                        latest: measuredAtText(locale, finding.latestAt),
                      })}
                    </p>
                    {live && (
                      <p className="mt-1 text-xs text-tertiary">
                        {t('diagnostics.duplicates.liveIndex', { index: live.index })}
                      </p>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <p className="text-xs text-tertiary">{t('diagnostics.duplicates.why')}</p>

          {(report.data.unchecked.length > 0 || report.data.uncheckedIndexes.length > 0) && (
            <section className="flex flex-col gap-2" data-testid="duplicates-unchecked">
              <h2 className="text-sm font-semibold text-strong">
                {t('diagnostics.duplicates.unchecked.title')}
              </h2>
              <p className="text-xs text-secondary">{t('diagnostics.duplicates.unchecked.body')}</p>
              <ul className="flex flex-col gap-1 text-xs text-secondary">
                {report.data.unchecked.map((entry) => (
                  <li key={entry.key}>
                    <span className="font-mono text-tertiary">{entry.key}</span> —{' '}
                    {t(uncheckedReasonKey(entry.key))}
                  </li>
                ))}
                {report.data.uncheckedIndexes.map((index) => (
                  <li key={index}>{t('diagnostics.duplicates.unchecked.index', { index })}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
