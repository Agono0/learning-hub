'use client'

/**
 * Capacity — what the app knows about its own size, and what it refuses because of it (22.10).
 *
 * Everything here comes from a written measurement, never from a query run in this request: the
 * measuring job is not reachable from a route. The source badge says whether the numbers came from
 * the database's own statistics or from a fixture, because a console showing fixture numbers without
 * saying so is worse than no console.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { AlertTriangle, Database, Gauge, HardDrive } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { Badge, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'

interface Capacity {
  measuredAt: string
  commit: string
  source: 'database-statistics' | 'fixture'
  measurements: Array<{ table: string; rowEstimate: number; sizeBytes: number }>
  missing: string[]
  flags: Array<{ table: string; share: number; detail: string }>
  budgets: { courseBytes: number; accountBytes: number }
  jobLimits: Array<{ kind: string; concurrency: number; batchSize: number; timeoutMs: number }>
  retentionDays: number
  backlogAlertDepth: number
}

function bytes(value: number): string {
  if (value >= 1024 * 1024 * 1024) return `${(value / (1024 * 1024 * 1024)).toFixed(1)} GB`
  if (value >= 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(0)} MB`
  if (value >= 1024) return `${(value / 1024).toFixed(0)} KB`
  return `${value} bytes`
}

export default function CapacityPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['diagnostics', 'capacity'],
    queryFn: () => apiGet<Capacity>('/api/diagnostics/capacity'),
  })

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<Gauge className="h-6 w-6 text-ac-text" aria-hidden />}
        title="Capacity"
        subtitle="How big the database is, what grows too fast, and the limits the worker runs under."
      />

      {isLoading && <Skeleton className="h-40 w-full" />}
      {isError && (
        <Callout tone="warning" icon={<AlertTriangle className="h-4 w-4" />}>
          No measurement has been written yet. Run the capacity check to write one.
        </Callout>
      )}

      {data && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-tertiary">
            <Badge tone={data.source === 'fixture' ? 'warning' : 'success'}>
              {data.source === 'fixture' ? 'fixture numbers' : 'database statistics'}
            </Badge>
            <Badge tone="neutral">
              measured {new Date(data.measuredAt).toISOString().slice(0, 16).replace('T', ' ')} UTC
            </Badge>
            <Badge tone="neutral">at {data.commit.slice(0, 7)}</Badge>
            <span>history kept {data.retentionDays} days</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">Tables measured</div>
              <div className="text-2xl font-bold text-strong">{data.measurements.length}</div>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">Growing past 20 percent</div>
              <div className="text-2xl font-bold text-strong">{data.flags.length}</div>
            </div>
            <div className="rounded-2xl border border-neutral-200 p-4 dark:border-(--hub-border)">
              <div className="text-xs text-tertiary">Not reported by statistics</div>
              <div className="text-2xl font-bold text-strong">{data.missing.length}</div>
            </div>
          </div>

          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
              <Database className="h-4 w-4 text-tertiary" aria-hidden />
              Growth flags
            </h2>
            {data.flags.length === 0 ? (
              <EmptyState
                icon={<Database className="h-5 w-5" />}
                title="Nothing grew past the share"
              >
                Every table stayed inside 20 percent week over week.
              </EmptyState>
            ) : (
              <ul className="flex flex-col gap-1 rounded-2xl border border-neutral-200 p-2 text-sm dark:border-(--hub-border)">
                {data.flags.map((flag) => (
                  <li key={flag.table} className="px-1 py-1 text-secondary">
                    {flag.detail}
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
              <HardDrive className="h-4 w-4 text-tertiary" aria-hidden />
              Tables
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-(--hub-border)">
              <table className="w-full min-w-[28rem] text-left text-sm">
                <thead className="bg-neutral-50 text-xs text-tertiary dark:bg-(--hub-panel-2)">
                  <tr>
                    <th className="px-3 py-2 font-medium">Table</th>
                    <th className="px-3 py-2 font-medium">Rows (estimate)</th>
                    <th className="px-3 py-2 font-medium">Size</th>
                  </tr>
                </thead>
                <tbody>
                  {data.measurements.map((row) => (
                    <tr
                      key={row.table}
                      className="border-t border-neutral-100 dark:border-(--hub-border)"
                    >
                      <td className="px-3 py-2 font-mono text-xs text-strong">{row.table}</td>
                      <td className="px-3 py-2 text-secondary">
                        {row.rowEstimate.toLocaleString()}
                      </td>
                      <td className="px-3 py-2 text-secondary">{bytes(row.sizeBytes)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.missing.length > 0 && (
              <p className="text-xs text-tertiary">
                Not reported: {data.missing.join(', ')}. A table that is missing is missing, not
                flat.
              </p>
            )}
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-strong">Limits and budgets</h2>
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="rounded-2xl border border-neutral-200 p-3 text-xs text-secondary dark:border-(--hub-border)">
                <div className="font-medium text-strong">Storage budgets</div>
                <div className="mt-1">{bytes(data.budgets.courseBytes)} per course</div>
                <div>{bytes(data.budgets.accountBytes)} per account</div>
              </div>
              <div className="rounded-2xl border border-neutral-200 p-3 text-xs text-secondary dark:border-(--hub-border)">
                <div className="font-medium text-strong">Backlog alert</div>
                <div className="mt-1">over {data.backlogAlertDepth} for two runs</div>
              </div>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-neutral-200 dark:border-(--hub-border)">
              <table className="w-full min-w-[28rem] text-left text-sm">
                <thead className="bg-neutral-50 text-xs text-tertiary dark:bg-(--hub-panel-2)">
                  <tr>
                    <th className="px-3 py-2 font-medium">Job</th>
                    <th className="px-3 py-2 font-medium">Concurrency</th>
                    <th className="px-3 py-2 font-medium">Batch</th>
                    <th className="px-3 py-2 font-medium">Timeout</th>
                  </tr>
                </thead>
                <tbody>
                  {data.jobLimits.map((job) => (
                    <tr
                      key={job.kind}
                      className="border-t border-neutral-100 dark:border-(--hub-border)"
                    >
                      <td className="px-3 py-2 font-mono text-xs text-strong">{job.kind}</td>
                      <td className="px-3 py-2 text-secondary">{job.concurrency}</td>
                      <td className="px-3 py-2 text-secondary">{job.batchSize}</td>
                      <td className="px-3 py-2 text-secondary">
                        {Math.round(job.timeoutMs / 1000)}s
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}
