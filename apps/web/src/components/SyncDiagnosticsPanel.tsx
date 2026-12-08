'use client'

/**
 * Sync diagnostics (spec 12-history-sync HIS-049). A local report of sync health for a user
 * or a support engineer: counts per table, timings, error codes and revisions, never row
 * content, file names or user text.
 *
 * It lives in developer options behind a native disclosure (keyboard and screen reader
 * friendly), is not linked from normal screens, works offline from device-local tables, and
 * can be copied or saved as JSON for support. Developer text stays English (HIS-049).
 */
import React, { useState, type ReactNode } from 'react'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import { writeClipboardText } from '@/lib/clipboard'
import { useQuery } from '@tanstack/react-query'
import { Copy, Download } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { formatAppDateTime, formatAppTime, formatAppSize } from '@/lib/format'
import { Skeleton } from '@/ui'
import { SectionHeader } from '@/components/ui/section-header'
import '@/ui/lane-catalogs/subsets/src-components--s40-diagnostics-copy'
import { useAppTranslator } from '@/lib/use-app-translator'

interface SyncErrorEntry {
  at: string
  code: string
  message: string
}

interface MergeTableStat {
  table: string
  inserted: number
  updated: number
  tombstoned: number
  conflicts: number
  durationMs: number
}

interface SyncDiagnosticsView {
  generatedAt: string
  provider: string
  encryptionEnabled: boolean
  keyVersion: number | null
  revision: string | null
  lastSyncedAt: string | null
  status: {
    state: 'never' | 'success' | 'error'
    lastAttemptAt: string | null
    lastAttemptAction: string | null
    lastSuccessAt: string | null
    lastError: SyncErrorEntry | null
    keyVersion: number | null
    encryptionEnabled: boolean
    provider: string
    recentErrors: SyncErrorEntry[]
  }
  pendingChanges: number | null
  lastPush: { at: string; payloadBytes: number | null; tables: Record<string, number> } | null
  lastMerge: {
    id: string
    at: number
    source: string
    ok: boolean
    tablesProcessed: number
    inserted: number
    updated: number
    tombstoned: number
    rescheduledCards: number
    error: string | null
    details: MergeTableStat[] | null
  } | null
  mergeTotals: { reports: number; failures: number; conflicts: number }
  /** Newest settled conflicts: table, winner, differing column names and both timestamps. */
  recentConflicts: {
    id: string
    at: number
    table: string
    winner: 'incoming' | 'local'
    columns: string[]
    incomingAt: string
    localAt: string
  }[]
}

function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'unknown size'
  if (bytes < 1024) return `${bytes} B`
  return formatAppSize(bytes)
}

function Time({ iso }: { iso: string | null }) {
  // The learner's numerals and calendar, not the device's (HIS-049, LAN-004): a raw
  // toLocaleString() here printed Western digits and a Gregorian date on a screen that exists
  // to tell an Arabic or Hijri reader what their sync did.
  if (!iso) return <span className="text-tertiary">never</span>
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return <span className="text-tertiary">unknown</span>
  return (
    <time className="tabular-nums" dateTime={d.toISOString()}>
      {`${formatAppDateTime(d)}, ${formatAppTime(d)}`}
    </time>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
      <span className="text-secondary">{label}</span>
      <span className="text-end">{children}</span>
    </div>
  )
}

const STATE_TEXT: Record<SyncDiagnosticsView['status']['state'], string> = {
  never: 'Never synced',
  success: 'Last sync succeeded',
  error: 'Last sync failed',
}

export function SyncDiagnosticsPanel() {
  const { t } = useAppTranslator()
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const query = useQuery({
    queryKey: ['sync-diagnostics'],
    queryFn: () =>
      apiGet<{ ok: boolean; diagnostics: SyncDiagnosticsView }>('/api/sync?view=diagnostics'),
    staleTime: 0,
  })
  const d = query.data?.diagnostics

  const handleCopy = async () => {
    if (!d) return
    const ok = await writeClipboardText(JSON.stringify(d, null, 2))
    setCopied(ok)
    setCopyFailed(!ok)
    setTimeout(() => {
      setCopied(false)
      setCopyFailed(false)
    }, 2000)
  }

  const handleSave = () => {
    if (!d) return
    const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `learning-hub-sync-diagnostics-${d.generatedAt.replace(/[:.]/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section
      className="panel space-y-3"
      aria-label={t('s40.diag.syncPanel')}
      data-testid="sync-diagnostics"
    >
      <SectionHeader title={t('s40.diag.syncPanel')} />
      <p className="text-secondary text-sm">
        A local report of sync health for support. Counts, timings and error codes only, never your
        content.
      </p>

      <details className="text-sm">
        <summary className="cursor-pointer font-medium">Show sync diagnostics</summary>

        <div className="mt-3 space-y-4">
          {query.isPending && (
            <div className="space-y-2" aria-busy="true" aria-label={t('s40.diag.loading')}>
              <Skeleton className="h-5" />
              <Skeleton className="h-5" />
            </div>
          )}

          {query.isError && (
            <div className="flex flex-wrap items-center gap-3" role="alert">
              <span>Could not load the diagnostics report.</span>
              <button className="btn" onClick={() => void query.refetch()}>
                Try again
              </button>
            </div>
          )}

          {d && (
            <>
              <div className="space-y-1.5" aria-label={t('s40.diag.status')}>
                <Row label="State">{STATE_TEXT[d.status.state]}</Row>
                <Row label="Pending changes">
                  {d.pendingChanges === null ? (
                    <span className="text-tertiary">unknown (never synced)</span>
                  ) : (
                    <span className="tabular-nums">{d.pendingChanges}</span>
                  )}
                </Row>
                <Row label="Provider">{d.provider}</Row>
                <Row label="Encryption">{d.encryptionEnabled ? 'on' : 'off'}</Row>
                <Row label="Key version">
                  {d.keyVersion === null ? (
                    <span className="text-tertiary">none</span>
                  ) : (
                    <span className="tabular-nums">{d.keyVersion}</span>
                  )}
                </Row>
                <Row label="Revision">
                  {d.revision ? (
                    <span className="font-mono text-xs break-all">{d.revision}</span>
                  ) : (
                    <span className="text-tertiary">none</span>
                  )}
                </Row>
                <Row label="Last successful sync">
                  <Time iso={d.lastSyncedAt} />
                </Row>
                <Row label="Last attempt">
                  <Time iso={d.status.lastAttemptAt} />
                </Row>
                {d.status.lastError && (
                  <Row label="Last error">
                    <span role="alert" className="text-danger">
                      <span className="font-mono text-xs">{d.status.lastError.code}</span>:{' '}
                      {d.status.lastError.message}
                    </span>
                  </Row>
                )}
              </div>

              {d.lastPush && (
                <div className="space-y-1.5" aria-label={t('s40.diag.lastPush')}>
                  <h3 className="font-medium">{t('s40.diag.lastPush')}</h3>
                  <Row label="When">
                    <Time iso={d.lastPush.at} />
                  </Row>
                  <Row label="Payload">{formatBytes(d.lastPush.payloadBytes)}</Row>
                  <Row label="Tables sent">
                    <span className="tabular-nums">{Object.keys(d.lastPush.tables).length}</span>
                  </Row>
                </div>
              )}

              {d.lastMerge && (
                <div className="space-y-1.5" aria-label={t('s40.diag.lastMerge')}>
                  <h3 className="font-medium">Last merge into this device</h3>
                  <Row label="When">
                    <Time iso={new Date(d.lastMerge.at).toISOString()} />
                  </Row>
                  <Row label="Received">
                    <span className="tabular-nums">
                      {d.lastMerge.inserted + d.lastMerge.updated} rows
                    </span>
                  </Row>
                  <Row label="Tombstones applied">
                    <span className="tabular-nums">{d.lastMerge.tombstoned}</span>
                  </Row>
                  {d.lastMerge.error && (
                    <Row label="Refused">
                      <span role="alert" dir="auto" className="text-danger">
                        {d.lastMerge.error}
                      </span>
                    </Row>
                  )}
                  {d.lastMerge.details && d.lastMerge.details.length > 0 && (
                    <details className="mt-1">
                      <summary className="cursor-pointer">
                        Per-table counts ({d.lastMerge.details.length}{' '}
                        {d.lastMerge.details.length === 1 ? 'table' : 'tables'})
                      </summary>
                      <table className="mt-2 w-full text-start text-xs tabular-nums">
                        <thead>
                          <tr className="text-secondary">
                            <th className="text-start font-medium">Table</th>
                            <th className="text-end font-medium">Received</th>
                            <th className="text-end font-medium">Updated</th>
                            <th className="text-end font-medium">Tombstoned</th>
                            <th className="text-end font-medium">Conflicts</th>
                            <th className="text-end font-medium">Time</th>
                          </tr>
                        </thead>
                        <tbody>
                          {d.lastMerge.details.map((s) => (
                            <tr key={s.table}>
                              <td className="text-start font-mono">{s.table}</td>
                              <td className="text-end">{s.inserted}</td>
                              <td className="text-end">{s.updated}</td>
                              <td className="text-end">{s.tombstoned}</td>
                              <td className="text-end">{s.conflicts}</td>
                              <td className="text-end">{s.durationMs} ms</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </details>
                  )}
                </div>
              )}

              {d.status.recentErrors.length > 0 && (
                <div className="space-y-1.5" aria-label={t('s40.diag.recentErrors')}>
                  <h3 className="font-medium">Recent errors ({d.status.recentErrors.length})</h3>
                  <ul className="space-y-1">
                    {d.status.recentErrors.map((e, i) => (
                      <li key={`${e.at}-${i}`} className="flex flex-wrap gap-x-2">
                        <span className="font-mono text-xs">{e.code}</span>
                        <span className="text-secondary flex-1 break-words">{e.message}</span>
                        <Time iso={e.at} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {d.recentConflicts.length > 0 && (
                <div className="space-y-1.5" aria-label={t('s40.diag.recentConflicts')}>
                  <h3 className="font-medium">
                    Recent conflicts ({d.recentConflicts.length}
                    {d.mergeTotals.conflicts > d.recentConflicts.length
                      ? ` of ${d.mergeTotals.conflicts}`
                      : ''}
                    )
                  </h3>
                  <ul className="space-y-1">
                    {d.recentConflicts.map((c) => (
                      <li key={c.id} className="flex flex-wrap gap-x-2">
                        <span className="font-mono text-xs">{c.table}</span>
                        <span className="text-secondary flex-1 break-words">
                          {c.columns.join(', ')}
                        </span>
                        <span className="text-xs">
                          {c.winner === 'incoming' ? 'this device won' : 'the incoming copy won'}
                        </span>
                        <Time iso={new Date(c.at).toISOString()} />
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex flex-wrap gap-2 border-t border-neutral-200 pt-3 dark:border-(--hub-border)">
                <button className="btn" onClick={() => void handleCopy()}>
                  <Copy className="h-4 w-4" aria-hidden="true" />{' '}
                  {copied ? 'Copied' : copyFailed ? 'Copy failed' : 'Copy as JSON'}
                </button>
                <button className="btn" onClick={handleSave}>
                  <Download className="h-4 w-4" aria-hidden="true" /> Save to file
                </button>
              </div>
            </>
          )}
        </div>
      </details>
    </section>
  )
}
