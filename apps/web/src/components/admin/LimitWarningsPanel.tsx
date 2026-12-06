'use client'

/**
 * The warning before the refusal, on `/settings/admin` (WS-2, ALW-001 to ALW-003).
 *
 * Each metered limit with both numbers, the one stated threshold, and the honest ways forward. It
 * never blocks anything before the real limit and never uses pressure copy: the numbers are the
 * whole message. A dismissal goes to the server, where it lasts until the state clears.
 */
import { useCallback, useEffect, useState } from 'react'
import type { WayForward } from '@learning-hub/core/admin/limit-warnings'
import { Button, Callout, Panel, Skeleton } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'

type T = (key: string, params?: Record<string, string | number>) => string

interface WarningRow {
  limitKey: string
  limitLabel: string
  state: 'ok' | 'approaching' | 'at-limit'
  used: number
  limit: number | null
  fraction: number | null
  message: string
  waysForward: WayForward[]
  notify: boolean
}

const LIMIT_KEYS: Record<string, string> = {
  ai_requests_monthly: 's6e.limits.ai',
  hosted_storage_bytes: 's6e.limits.storage',
  published_pages: 's6e.limits.pages',
  automation_runs_monthly: 's6e.limits.automation',
  workspace_seats: 's6e.limits.seats',
}

const WAY_KEYS: Record<WayForward, string> = {
  upgrade: 's6e.limits.way.upgrade',
  reduce: 's6e.limits.way.reduce',
  'wait-for-reset': 's6e.limits.way.wait',
}

export function LimitWarningsPanel({ workspaceId, t }: { workspaceId: string; t: T }) {
  const [rows, setRows] = useState<WarningRow[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    try {
      const body = await apiGet<{ warnings: WarningRow[] }>('/api/admin/limit-warnings', {
        workspaceId,
        tz,
      })
      setRows(body.warnings)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const dismiss = useCallback(
    async (limitKey: string) => {
      setBusy(true)
      try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
        await apiSend('/api/admin/limit-warnings', 'POST', { workspaceId, limitKey, tz })
        setRows(
          (current) =>
            current?.map((r) => (r.limitKey === limitKey ? { ...r, notify: false } : r)) ?? null,
        )
      } finally {
        setBusy(false)
      }
    },
    [workspaceId],
  )

  if (failed)
    return (
      <div className="space-y-2">
        {/* A failed read is not a refusal: this says what did not load, not who may see it. */}
        <Callout tone="warning">{t('security.readFailed')}</Callout>
        <Button variant="secondary" onClick={() => void load()}>
          {t('security.readFailed.retry')}
        </Button>
      </div>
    )
  if (!rows) return <Skeleton className="h-24 w-full" />

  const shown = rows.filter((r) => r.state !== 'ok')
  return (
    <Panel
      title={t('s6e.limits.title')}
      description={t('s6e.limits.body')}
      data-testid="limit-warnings"
    >
      {shown.length === 0 ? (
        <p className="text-sm">{t('s6e.limits.none')}</p>
      ) : (
        <ul className="space-y-3">
          {shown.map((row) => (
            <li key={row.limitKey} className="space-y-1">
              <p className="text-sm">
                {t(LIMIT_KEYS[row.limitKey] ?? row.limitKey)}: {row.used} /{' '}
                {row.limit ?? t('s6e.limits.uncapped')}
              </p>
              <p className="text-xs text-tertiary">
                {row.state === 'at-limit' ? t('s6e.limits.at') : t('s6e.limits.approaching')}
              </p>
              <ul className="list-disc ps-5 text-xs">
                {row.waysForward.map((way) => (
                  <li key={way}>{t(WAY_KEYS[way])}</li>
                ))}
              </ul>
              {row.notify ? (
                <Button disabled={busy} onClick={() => void dismiss(row.limitKey)}>
                  {t('s6e.limits.dismiss')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-tertiary">{t('s6e.limits.threshold')}</p>
    </Panel>
  )
}
