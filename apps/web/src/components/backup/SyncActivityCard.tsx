'use client'

import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { Skeleton } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import {
  describeConflictGroup,
  describeReport,
  groupConflicts,
  sourceLabel,
  type MergeConflictView,
  type MergeReportView,
} from '@/lib/sync-activity'

/**
 * Recent merges into this device and the last-write-wins decisions behind them.
 * Calm by default: the conflict detail sits behind a native disclosure (keyboard and screen
 * reader friendly) and every spacing and alignment class is logical, so it reads right in RTL.
 */
export function SyncActivityCard() {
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
    <section className="panel space-y-3" aria-label="Sync activity" data-testid="sync-activity">
      <SectionHeader title="Sync activity" />
      <p className="text-secondary text-sm">
        What recent merges changed on this device. Counts and field names only, never your content.
      </p>

      {reports.isPending && (
        <div className="space-y-2" aria-busy="true" aria-label="Loading sync activity">
          <Skeleton className="h-5" />
          <Skeleton className="h-5" />
        </div>
      )}

      {reports.isError && (
        <div className="flex flex-wrap items-center gap-3 text-sm" role="alert">
          <span>Could not load the merge log.</span>
          <button className="btn" onClick={() => void reports.refetch()}>
            Try again
          </button>
        </div>
      )}

      {reports.isSuccess && rows.length === 0 && (
        <p className="text-secondary text-sm">
          Nothing merged yet. Cloud pulls and file merges will show up here.
        </p>
      )}

      {rows.length > 0 && (
        <ul className="space-y-1.5 text-sm" aria-live="polite">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <span className="font-medium">{sourceLabel(r.source)}</span>
              <span className={r.ok ? undefined : 'text-danger'}>{describeReport(r)}</span>
              <time
                className="text-secondary text-xs tabular-nums"
                dateTime={new Date(r.at).toISOString()}
              >
                {formatMoment(r.at, currentAppLocale())}
              </time>
            </li>
          ))}
        </ul>
      )}

      {groups.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">
            {total} {total === 1 ? 'conflict' : 'conflicts'} settled by newest edit
          </summary>
          <p className="text-secondary mt-2">
            Both devices changed the same record and the newer edit won. The older version was not
            kept.
          </p>
          <ul className="mt-2 space-y-1">
            {groups.map((g) => (
              <li key={g.table}>
                <span className="font-medium">{g.table}</span>: {describeConflictGroup(g)}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
