'use client'

import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { Skeleton } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import { groupConflicts, type MergeConflictView, type MergeReportView } from '@/lib/sync-activity'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'

/**
 * Recent merges into this device and the last-write-wins decisions behind them.
 * Calm by default: the conflict detail sits behind a native disclosure (keyboard and screen
 * reader friendly) and every spacing and alignment class is logical, so it reads right in RTL.
 */
export function SyncActivityCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const sep = t('s4.el.sync.report.sep')
  const describeReport = (r: MergeReportView): string => {
    if (!r.ok) {
      // The stored message is a diagnostic (a SQLite text, a validation sentence), never the
      // sentence: the code chooses the words, and the message sits behind the row's disclosure.
      // Rows written before the code column existed have none, so they say the plain truth.
      if (r.errorCode === 'payload') return t('s4.el.sync.report.refusedPayload')
      if (r.errorCode === 'storage') return t('s4.el.sync.report.refusedStorage')
      return t('s4.el.sync.report.refused', { error: t('s4.el.sync.report.mergeFailed') })
    }
    const parts: string[] = []
    if (r.inserted > 0) parts.push(t('s4.el.sync.report.added', { n: r.inserted }))
    if (r.updated > 0) parts.push(t('s4.el.sync.report.updated', { n: r.updated }))
    if (r.tombstoned > 0) parts.push(t('s4.el.sync.report.removed', { n: r.tombstoned }))
    if (r.rescheduledCards > 0) {
      parts.push(t('s4.el.sync.report.rescheduled', { count: r.rescheduledCards }))
    }
    const tables = t('s4.el.sync.report.tables', { count: r.tablesProcessed })
    return parts.length === 0
      ? t('s4.el.sync.report.inSync', { tables })
      : t('s4.el.sync.report.across', { parts: parts.join(sep), tables })
  }
  const describeGroup = (g: ReturnType<typeof groupConflicts>[number]): string => {
    const won =
      g.incomingWon > 0 && g.localWon > 0
        ? t('s4.el.sync.conflicts.both', { incoming: g.incomingWon ?? 0, local: g.localWon ?? 0 })
        : g.incomingWon > 0
          ? t('s4.el.sync.conflicts.incoming')
          : t('s4.el.sync.conflicts.local')
    return t('s4.el.sync.conflicts.group', {
      n: t('s4.el.sync.conflicts.count', { count: g.total }),
      won,
      fields: g.columns.join(', '),
    })
  }
  const reports = useQuery({
    queryKey: ['sync-merge-reports'],
    queryFn: () =>
      apiGet<{ ok: boolean; reports: MergeReportView[] }>('/api/sync?view=merge-reports&limit=10'),
  })
  const conflicts = useQuery({
    queryKey: ['sync-merge-conflicts'],
    queryFn: () =>
      apiGet<{ ok: boolean; conflicts: MergeConflictView[] }>(
        '/api/sync?view=merge-conflicts&limit=200',
      ),
  })
  const rows = reports.data?.reports ?? []
  const groups = groupConflicts(conflicts.data?.conflicts ?? [])
  const total = groups.reduce((n, g) => n + g.total, 0)
  return (
    <section
      className="panel space-y-3"
      aria-label={t('s4.el.sync.title')}
      data-testid="sync-activity"
    >
      <SectionHeader title={t('s4.el.sync.title')} />
      <p className="text-secondary text-sm">{t('s4.el.sync.intro')}</p>

      {reports.isPending && (
        <div className="space-y-2" aria-busy="true" aria-label={t('s4.el.sync.loading')}>
          <Skeleton className="h-5" />
          <Skeleton className="h-5" />
        </div>
      )}

      {reports.isError && (
        <div className="flex flex-wrap items-center gap-3 text-sm" role="alert">
          <span>{t('s4.el.sync.loadError')}</span>
          <button className="btn" onClick={() => void reports.refetch()}>
            {t('s4.el.shared.loadFailure.tryAgain')}
          </button>
        </div>
      )}

      {reports.isSuccess && rows.length === 0 && (
        <p className="text-secondary text-sm">{t('s4.el.sync.empty')}</p>
      )}

      {rows.length > 0 && (
        <ul className="space-y-1.5 text-sm" aria-live="polite">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-medium">{t(`s4.el.sync.source.${r.source}`)}</span>
              <span className={r.ok ? undefined : 'text-danger'}>{describeReport(r)}</span>
              <time
                className="text-secondary text-xs tabular-nums"
                dateTime={new Date(r.at).toISOString()}
              >
                {formatMoment(r.at, currentAppLocale())}
              </time>
              {!r.ok && r.error && (
                <details className="text-secondary basis-full text-xs">
                  <summary className="cursor-pointer">{t('s4.el.sync.report.technical')}</summary>
                  <code dir="ltr" className="mt-1 block break-words">
                    {r.error}
                  </code>
                </details>
              )}
            </li>
          ))}
        </ul>
      )}

      {groups.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">
            {t('s4.el.sync.conflicts.summary', { count: total })}
          </summary>
          <p className="text-secondary mt-2">{t('s4.el.sync.conflicts.explain')}</p>
          <ul className="mt-2 space-y-1">
            {groups.map((g) => (
              <li key={g.table}>
                <bdi className="font-medium">{g.table}</bdi>: {describeGroup(g)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
