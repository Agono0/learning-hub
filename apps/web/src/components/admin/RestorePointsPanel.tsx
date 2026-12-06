'use client'

/**
 * Restore points (WRS-001 to WRS-003, spec 15.22), on `/settings/admin`.
 *
 * A point is this workspace's pages and links as they were. Taking one writes it; restoring one
 * puts back the pages it holds and deletes nothing. The rules are core's (`snapshotRow`,
 * `blastRadius`, `restoreWorkspace`); the numbers on this screen come from the point's own manifest
 * and the workspace as it stands, never from a restatement of what a restore "should" do.
 *
 * The typed workspace name is the gate, and it is checked on the server before a single page is
 * written, so a wrong name restores nothing whether the screen asked or not.
 */
import { useCallback, useEffect, useState } from 'react'
import { History, RotateCcw } from 'lucide-react'
import type { BlastRadius } from '@learning-hub/core/admin/restore'
import type { SnapshotRow } from '@learning-hub/core/admin/snapshots'
import { Button, Callout, Panel, Skeleton, TextField } from '@/ui'
import { apiGet, apiSend, HubApiError } from '@/lib/transport'
import './admin-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

interface PointsResponse {
  workspaceId: string
  workspaceName: string
  row: SnapshotRow
  points: Array<{ id: string; takenAt: string; bytes: number }>
  blastRadius: { radius: BlastRadius; pages: number } | null
  keptAfterRestore: { kept: number; note: string } | null
  captures: readonly string[]
  excluded: string
  downloadable: false
}

interface RestoreResponse {
  restoredTo: string
  created: number
  titles: string[]
  memberBanner: string
  keptAfterRestore: { kept: number; note: string }
}

export function RestorePointsPanel({
  workspaceId,
  t,
}: {
  workspaceId: string
  t: (key: string, params?: Record<string, string | number>) => string
}) {
  const [data, setData] = useState<PointsResponse | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [typedName, setTypedName] = useState('')
  const [restored, setRestored] = useState<RestoreResponse | null>(null)

  const load = useCallback(async () => {
    try {
      const body = await apiGet<PointsResponse>('/api/admin/restore-points', { workspaceId })
      setData(body)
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

  const take = async () => {
    setBusy(true)
    setRefusal(null)
    try {
      await apiSend<unknown>('/api/admin/restore-points', 'POST', {
        workspaceId,
        action: 'snapshot',
      })
      setNotice(t('c8.rp.taken'))
      await load()
    } catch (error) {
      setRefusal(writeFailureText(error, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

  const restore = async (pointId: string) => {
    setBusy(true)
    setRefusal(null)
    try {
      const body = await apiSend<RestoreResponse>('/api/admin/restore-points', 'POST', {
        workspaceId,
        action: 'restore',
        pointId,
        typedName,
      })
      setRestored(body)
      setTypedName('')
      await load()
    } catch (error) {
      setRefusal(writeFailureText(error, 'failure.what.change'))
    } finally {
      setBusy(false)
    }
  }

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

  const { row } = data

  return (
    <div className="space-y-4">
      {refusal ? <Callout tone="warning">{refusal}</Callout> : null}
      {notice ? <Callout tone="success">{notice}</Callout> : null}
      {restored ? (
        <Callout tone="success">
          {t('c8.rp.done', { count: restored.created })}
          <span className="block text-xs">
            {t('c8.rp.banner')}: {restored.memberBanner}
          </span>
        </Callout>
      ) : null}

      <Panel
        title={t('c8.rp.title')}
        actions={
          <Button onClick={() => void take()} disabled={busy}>
            <History className="h-4 w-4" aria-hidden />
            {t('c8.rp.take')}
          </Button>
        }
      >
        <p className="text-sm text-tertiary">{t('c8.rp.body')}</p>
        {row.newestAt === null ? (
          <p className="text-sm">{t('c8.rp.none')}</p>
        ) : (
          <div className="space-y-1 text-sm">
            <p className="font-medium">
              {t('c8.rp.newest')}: <span dir="ltr">{row.newestAt}</span>
              {row.newestAgeHours !== null
                ? ` · ${t('c8.rp.age', { hours: row.newestAgeHours })}`
                : ''}
            </p>
            <p>{row.note}</p>
            {row.failed ? (
              <p className="text-[var(--status-warning-text)]">
                {row.failed.at}: {row.failed.reason}
              </p>
            ) : null}
          </div>
        )}
        <p className="text-xs text-tertiary">{row.cadence}</p>
        <p className="text-xs text-tertiary">{t('c8.rp.cadence')}</p>
        <p className="text-xs text-tertiary">{t('c8.rp.keep', { count: row.keepCount })}</p>
        <p className="text-xs text-tertiary">
          {t('c8.rp.captures')}: {data.captures.join(', ')}
        </p>
        <p className="text-xs text-tertiary">{data.excluded}</p>
        {data.downloadable === false ? (
          <p className="text-xs text-tertiary">
            {t('c8.rp.kept')}: {data.keptAfterRestore?.note ?? '—'}
          </p>
        ) : null}
      </Panel>

      {data.blastRadius ? (
        <Panel title={t('c8.rp.radius')}>
          <ul className="space-y-1 text-sm">
            {data.blastRadius.radius.summary.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <TextField
            label={t('c8.rp.typed')}
            value={typedName}
            onChange={(event) => setTypedName(event.target.value)}
            placeholder={data.workspaceName}
          />
          <Button
            variant="danger"
            disabled={busy || typedName !== data.workspaceName}
            onClick={() => void restore(data.points[0].id)}
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            {t('c8.rp.restore')}
          </Button>
          {typedName !== '' && typedName !== data.workspaceName ? (
            <p className="text-xs text-[var(--status-warning-text)]">{t('c8.rp.wrong')}</p>
          ) : null}
        </Panel>
      ) : null}
    </div>
  )
}
