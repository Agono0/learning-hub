'use client'

/**
 * Data integrity (spec 22.9 REL-1001).
 *
 * One screen for the things that go wrong silently in a learner's own data: attachment bytes nothing
 * names, page embeds that point at a file that is gone, search rows whose trash flag disagrees with
 * the page, vectors for rows that are gone, bullets under a note that is gone, wiki links to a note
 * that is gone, and relation cells pointing at a row that is gone.
 *
 * The screen says which checks it repairs and which it only reports, because a green screen that
 * silently skipped something would be worse than a red one. A repair is bounded and the result names
 * what it left for the next run.
 */
import React, { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw, ShieldCheck, Wrench } from 'lucide-react'
import { formatBytes } from '@learning-hub/core/integrity'
import { apiGet, apiSend } from '@/lib/transport'
import { measuredAtText } from '@/lib/measurement-time'
import { useStoredSetting } from '@/lib/settings-store'
import { Badge, Button, Callout, PageHeader, Skeleton } from '@/ui'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useConfirm } from '@/components/ui/use-confirm'
import '../diagnostics-lane-catalogs'

type CheckId =
  | 'orphan-bytes'
  | 'broken-embed'
  | 'stale-search-rows'
  | 'orphan-embeddings'
  | 'orphan-bullets'
  | 'dangling-note-links'
  | 'broken-relation-cell'

interface PublicCheck {
  id: CheckId
  count: number
  bytes: number
  reasons: Array<{ reason: string; count: number }>
  mode: 'repair' | 'report'
}

interface PublicReport {
  scanIncomplete: boolean
  checks: PublicCheck[]
}

interface IntegritySummary {
  problems: number
  repairable: number
  reported: number
  bytes: number
  failing: number
  scanIncomplete: boolean
}

interface ReportResponse {
  checkedAt: string
  limit: number
  summary: IntegritySummary
  report: PublicReport
}

interface RepairOutcome {
  check: CheckId
  cleared: number
  bytes: number
  deferred: number
  refused: 'scan-incomplete' | 'report-only' | null
}

interface RepairResponse {
  checkedAt: string
  cleared: number
  bytes: number
  outcomes: RepairOutcome[]
  before: IntegritySummary
  after: IntegritySummary
  report: PublicReport
}

/** Key segment per check, so the catalog can name and explain each one. */
const CHECK_KEY: Record<CheckId, string> = {
  'orphan-bytes': 'orphanBytes',
  'broken-embed': 'brokenEmbed',
  'stale-search-rows': 'staleSearchRows',
  'orphan-embeddings': 'orphanEmbeddings',
  'orphan-bullets': 'orphanBullets',
  'dangling-note-links': 'danglingNoteLinks',
  'broken-relation-cell': 'brokenRelationCell',
}

const REASON_KEY: Record<string, string> = {
  'no-live-file-row': 'noLiveFileRow',
  'no-file-row': 'noFileRow',
  'file-deleted': 'fileDeleted',
  'no-page': 'noPage',
  'trash-flag': 'trashFlag',
  'row-gone': 'rowGone',
  'note-gone': 'noteGone',
  'target-gone': 'targetGone',
}

export default function DataIntegrityPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const queryClient = useQueryClient()
  const [done, setDone] = useState<RepairResponse | null>(null)
  const { ask, confirmDialog } = useConfirm()

  const report = useQuery({
    queryKey: ['diagnostics', 'data-integrity'],
    queryFn: () => apiGet<ReportResponse>('/api/diagnostics/data-integrity'),
  })

  const repair = useMutation({
    // A new run starts with no receipt, so the last result is not shown as if it were this one.
    onMutate: () => setDone(null),
    onError: (err) => reportWriteFailure(err, 'failure.what.integrityCheck'),
    mutationFn: (check: CheckId | 'all') =>
      apiSend<RepairResponse>('/api/diagnostics/data-integrity', 'POST', { confirm: true, check }),
    onSuccess: (result) => {
      setDone(result)
      void queryClient.invalidateQueries({ queryKey: ['diagnostics', 'data-integrity'] })
    },
  })

  const summary = report.data?.summary
  const checks = report.data?.report?.checks ?? []
  const repairable = checks.filter((check) => check.mode === 'repair' && check.count > 0)

  // The route takes `confirm: true` so a client cannot rewrite stored rows by accident. Sending it
  // on the first click fills that guard in on the reader's behalf, so both entry points ask first.
  const confirmRepair = (description: string) =>
    ask({
      title: t('diagnostics.integrity.confirm.title'),
      description,
      confirmLabel: t('diagnostics.integrity.confirm.action'),
      cancelLabel: t('destructive.confirm.cancel'),
      destructive: true,
    })

  const onRepairAll = async () => {
    const ok = await confirmRepair(
      t('diagnostics.integrity.confirm.all', { checks: repairable.length }),
    )
    if (ok) repair.mutate('all')
  }

  const onRepairCheck = async (check: ReportResponse['report']['checks'][number]) => {
    const ok = await confirmRepair(
      t('diagnostics.integrity.confirm.one', {
        count: check.count,
        check: t(`diagnostics.integrity.check.${CHECK_KEY[check.id]}.title`),
      }),
    )
    if (ok) repair.mutate(check.id)
  }
  const reasonText = (reason: string) =>
    t(`diagnostics.integrity.reason.${REASON_KEY[reason] ?? 'unknown'}`)

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<ShieldCheck className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.integrity.title')}
        subtitle={t('diagnostics.integrity.subtitle')}
      />

      {report.isLoading && <Skeleton className="h-32 w-full" />}
      {report.isError && <Callout tone="warning">{t('diagnostics.integrity.error')}</Callout>}

      {report.data && summary && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <Badge tone={summary.problems > 0 ? 'warning' : 'success'}>
              {summary.problems > 0
                ? t('diagnostics.integrity.state.dirty')
                : t('diagnostics.integrity.state.clean')}
            </Badge>
            <Badge tone="neutral">
              {t('diagnostics.integrity.checkedAt', {
                when: measuredAtText(locale, report.data.checkedAt),
              })}
            </Badge>
            <span>{t('diagnostics.integrity.limit', { count: report.data.limit })}</span>
          </div>

          {summary.scanIncomplete && (
            <Callout tone="warning">{t('diagnostics.integrity.scanIncomplete')}</Callout>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label={t('diagnostics.integrity.problems')} value={String(summary.problems)} />
            <Stat
              label={t('diagnostics.integrity.repairable')}
              value={String(summary.repairable)}
            />
            <Stat label={t('diagnostics.integrity.reported')} value={String(summary.reported)} />
            <Stat label={t('diagnostics.integrity.bytes')} value={formatBytes(summary.bytes)} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              className="max-w-full whitespace-normal! text-start"
              onClick={() => void onRepairAll()}
              disabled={repair.isPending || repairable.length === 0}
              data-testid="data-integrity-fix-all"
            >
              <Wrench className="me-1 h-4 w-4" aria-hidden />
              {repair.isPending
                ? t('diagnostics.integrity.fixing')
                : t('diagnostics.integrity.fixAll')}
            </Button>
            <Button
              variant="ghost"
              className="max-w-full whitespace-normal! text-start"
              onClick={() => void report.refetch()}
              disabled={report.isFetching}
              data-testid="data-integrity-recheck"
            >
              <RefreshCw className="me-1 h-4 w-4" aria-hidden />
              {t('diagnostics.integrity.recheck')}
            </Button>
          </div>

          {repair.isError && <Callout tone="warning">{t('diagnostics.integrity.failed')}</Callout>}

          <ul className="flex flex-col gap-2">
            {checks.map((check) => (
              <li
                key={check.id}
                className="flex flex-col gap-2 rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)"
                data-testid={`data-integrity-check-${check.id}`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-strong">
                    {t(`diagnostics.integrity.check.${CHECK_KEY[check.id]}.title`)}
                  </span>
                  <Badge tone={check.count > 0 ? 'warning' : 'success'}>
                    {t('diagnostics.integrity.check.count', { count: check.count })}
                  </Badge>
                  {check.mode === 'report' && (
                    <Badge tone="neutral">{t('diagnostics.integrity.reportOnly')}</Badge>
                  )}
                  {check.bytes > 0 && (
                    <span className="text-xs text-tertiary">{formatBytes(check.bytes)}</span>
                  )}
                  {check.mode === 'repair' && check.count > 0 && (
                    <Button
                      className="ms-auto max-w-full whitespace-normal! text-start"
                      variant="ghost"
                      onClick={() => void onRepairCheck(check)}
                      disabled={repair.isPending}
                      data-testid={`data-integrity-fix-${check.id}`}
                    >
                      {t('diagnostics.integrity.fix')}
                    </Button>
                  )}
                </div>
                <p className="text-xs text-secondary">
                  {t(`diagnostics.integrity.check.${CHECK_KEY[check.id]}.body`)}
                </p>
                {check.reasons.filter((reason) => reason.count > 0).length > 0 && (
                  <div className="flex flex-wrap gap-2 text-xs text-tertiary">
                    {check.reasons
                      .filter((reason) => reason.count > 0)
                      .map((reason) => (
                        <span key={reason.reason}>
                          {reasonText(reason.reason)}: {reason.count}
                        </span>
                      ))}
                  </div>
                )}
              </li>
            ))}
          </ul>

          {done && (
            <section className="flex flex-col gap-2">
              <h2 className="text-sm font-semibold text-strong">
                {t('diagnostics.integrity.fixed')}
              </h2>
              <Badge tone="neutral">
                {t('diagnostics.integrity.checkedAt', {
                  when: measuredAtText(locale, done.checkedAt),
                })}
              </Badge>
              <p className="text-xs text-secondary">
                {t('diagnostics.integrity.fixed.body', {
                  rows: done.cleared,
                  bytes: formatBytes(done.bytes),
                  left: done.after.problems,
                })}
              </p>
              <ul className="flex flex-col gap-1 rounded-2xl border border-neutral-200 p-2 text-xs dark:border-(--hub-border)">
                {done.outcomes.map((outcome) => (
                  <li key={outcome.check} className="flex flex-wrap items-baseline gap-2">
                    <span className="text-strong">
                      {t(`diagnostics.integrity.check.${CHECK_KEY[outcome.check]}.title`)}
                    </span>
                    {/* The id stays, as secondary text: a receipt is quoted in support, and the
                        catalog label alone would not say which check ran. */}
                    <span className="font-mono text-10 text-tertiary">{outcome.check}</span>
                    <span className="text-secondary">
                      {outcome.refused === 'report-only'
                        ? t('diagnostics.integrity.outcome.reportOnly')
                        : outcome.refused === 'scan-incomplete'
                          ? t('diagnostics.integrity.outcome.refused')
                          : t('diagnostics.integrity.outcome.cleared', { count: outcome.cleared })}
                    </span>
                    {outcome.deferred > 0 && (
                      <span className="text-status-warning-text">
                        {t('diagnostics.integrity.outcome.deferred', { count: outcome.deferred })}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {confirmDialog}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
      <div className="text-xs text-tertiary">{label}</div>
      <div className="text-2xl font-bold text-strong">{value}</div>
    </div>
  )
}
