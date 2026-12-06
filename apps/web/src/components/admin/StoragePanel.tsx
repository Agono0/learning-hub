'use client'

/**
 * Storage (SBD-001 to SBD-003), on `/settings/admin`.
 *
 * What this workspace holds, by kind, measured at the moment the screen opened. The rule is core's
 * (`storageBreakdown`, `largestItems`): the parts are checked against the total and the screen says
 * whether they agree instead of printing a number nobody can reconcile.
 *
 * The kinds this read does not meter are named with the reason, because a zero would read as
 * "nothing there" when the honest answer is "not counted here".
 */
import { useCallback, useEffect, useState } from 'react'
import {
  STORAGE_MEMBER_DATA_NOTE,
  type BreakdownRow,
  type LargestItemRow,
} from '@learning-hub/core/admin/storage-breakdown'
import { Button, Callout, Panel, Skeleton } from '@/ui'
import { apiGet } from '@/lib/transport'
import './admin-lane-catalogs'

interface StorageResponse {
  rows: BreakdownRow[]
  sumBytes: number
  matchesMetered: boolean
  remainderBytes: number
  computedNote: string
  largest: {
    rows: LargestItemRow[]
    bound: number
    total: number
    hiddenVaultItems: number
  }
  memberDataNote: string
  notMetered: Array<{ kind: string; reason: string }>
}

/** Bytes, in the unit a person reads: nothing below a kilobyte is worth a decimal. */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export function StoragePanel({
  workspaceId,
  t,
}: {
  workspaceId: string
  t: (key: string, params?: Record<string, string | number>) => string
}) {
  const [data, setData] = useState<StorageResponse | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      setData(await apiGet<StorageResponse>('/api/admin/storage', { workspaceId }))
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      setLoaded(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  if (!loaded) return <Skeleton className="h-32 w-full" />
  if (failed || !data)
    return (
      <div className="space-y-2">
        {/* A failed read is not a refusal: this says what did not load, not who may see it. */}
        <Callout tone="warning">{t('security.readFailed')}</Callout>
        <Button variant="secondary" onClick={() => void load()}>
          {t('security.readFailed.retry')}
        </Button>
      </div>
    )

  return (
    <div className="space-y-4">
      <Panel title={t('c8.st.title')}>
        <p className="text-sm text-tertiary">{t('c8.st.body')}</p>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-start">
              <th className="text-start font-medium">{t('c8.st.title')}</th>
              <th className="text-end font-medium">{formatBytes(data.sumBytes)}</th>
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row) => (
              <tr key={row.kind}>
                <td>
                  {row.label}
                  {row.note ? (
                    <span className="block text-xs text-tertiary">{row.note}</span>
                  ) : null}
                </td>
                <td className="text-end tabular-nums" dir="ltr">
                  {formatBytes(row.bytes)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-xs text-tertiary">
          {data.matchesMetered
            ? t('c8.st.matches')
            : t('c8.st.mismatch', { bytes: formatBytes(Math.abs(data.remainderBytes)) })}
        </p>
        <p className="text-xs text-tertiary">{data.computedNote}</p>
      </Panel>

      <Panel title={t('c8.st.largest')}>
        {data.largest.rows.length === 0 ? (
          <p className="text-sm">—</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {data.largest.rows.map((row) => (
              <li key={`${row.kind}-${row.owningArea}`} className="flex justify-between gap-3">
                <span dir="auto">{row.owningArea}</span>
                <span className="tabular-nums" dir="ltr">
                  {formatBytes(row.bytes)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {data.largest.total > data.largest.rows.length ? (
          <p className="text-xs text-tertiary">{t('c8.st.bound', { count: data.largest.bound })}</p>
        ) : null}
      </Panel>

      <Panel title={t('c8.st.notMetered')}>
        <ul className="space-y-1 text-sm">
          {data.notMetered.map((entry) => (
            <li key={entry.kind}>
              <span className="font-medium">{entry.kind}</span>: {entry.reason}
            </li>
          ))}
        </ul>
        <p className="text-xs text-tertiary">{data.memberDataNote || STORAGE_MEMBER_DATA_NOTE}</p>
      </Panel>
    </div>
  )
}
