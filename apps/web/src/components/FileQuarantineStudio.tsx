'use client'

/**
 * Upload quarantine screen (PRM-590 to PRM-593). Every uploaded file is held until a scan says
 * clean; this screen shows what is being held, why, and what never reported, and lets a scan
 * result be applied. Nothing here can serve a held file: the serve rule reads the same state.
 *
 * As built: there is no upload pipeline or scanner yet, so a file is put on hold by id and a
 * result is applied by hand. The state machine and the transitions are real.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FileScan } from '@learning-hub/core/security/index'
import { FileWarning, ShieldAlert } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton, TextField } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiGet, apiSend } from '@/lib/transport'
import {
  canApplyResult,
  heldRows,
  stateKey,
  summaryCounts,
  type ScanAction,
} from '@/lib/file-quarantine-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useConfirm } from '@/components/ui/use-confirm'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

interface WorkspaceRow {
  id: string
  name: string
  slug: string
}

export function FileQuarantineStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const { ask, confirmDialog } = useConfirm()
  const fmt = useAppFormatters()

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [scans, setScans] = useState<FileScan[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  // A refused action (queue or verdict) is not a failed page load: it is reported above a list that stays.
  const [actionError, setActionError] = useState<string | null>(null)
  const [fileId, setFileId] = useState('')
  const [queued, setQueued] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      .then((body) => {
        if (!alive) return
        const rows = body.workspaces ?? []
        setWorkspaces(rows)
        setWorkspaceId((cur) => cur || (rows[0]?.id ?? ''))
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  const load = useCallback(async () => {
    if (!workspaceId) return
    setLoading(true)
    setFailed(false)
    try {
      const body = await apiGet<{ scans?: FileScan[] }>('/api/security/quarantine', {
        workspaceId,
      })
      setScans(body.scans ?? [])
    } catch {
      setFailed(true)
      setScans(null)
    } finally {
      setLoading(false)
    }
  }, [workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const rows = useMemo(() => scans ?? [], [scans])
  const now = Date.now()
  const counts = summaryCounts(rows, now)
  const held = heldRows(rows, now)

  const queue = async () => {
    const id = fileId.trim()
    if (!id || !workspaceId) return
    setBusy('queue')
    setActionError(null)
    try {
      await apiSend('/api/security/quarantine/queue', 'POST', { fileId: id, workspaceId })
      setQueued(id)
      setFileId('')
      await load()
    } catch {
      // A refused queue is not a failed page: keep the held files on screen and say what did not happen.
      setActionError('quarantine.error.action')
    } finally {
      setBusy(null)
    }
  }

  const applyResult = async (scan: FileScan, state: ScanAction) => {
    // Applying a verdict is the one act here that changes what a file is allowed to be, and the
    // screen has no undo, so it asks first and names both the file and the verdict.
    const ok = await ask({
      title: t('quarantine.verdict.confirmTitle', { id: scan.fileId }),
      description: t('quarantine.verdict.confirmBody', { state: t(`quarantine.action.${state}`) }),
      confirmLabel: t('quarantine.verdict.confirmAction'),
      destructive: true,
    })
    if (!ok) return
    setBusy(scan.fileId)
    setActionError(null)
    try {
      await apiSend('/api/security/quarantine', 'POST', { fileId: scan.fileId, state })
      await load()
    } catch {
      // One refused verdict must not replace the list the reader is working through.
      setActionError('quarantine.error.action')
    } finally {
      setBusy(null)
    }
  }

  if (workspaces === null) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('quarantine.title')} subtitle={t('quarantine.subtitle')} />
        {failed ? (
          <Callout tone="danger">{t('quarantine.error.load')}</Callout>
        ) : (
          <Skeleton className="h-40 w-full" />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader title={t('quarantine.title')} subtitle={t('quarantine.subtitle')} />

      {actionError ? (
        <Callout tone="danger" title={t('quarantine.error.action')}>
          {t('quarantine.error.body')}
        </Callout>
      ) : null}

      <GlassPanel
        as="section"
        radius={24}
        className="p-4 sm:p-5"
        aria-label={t('quarantine.pick.workspace')}
      >
        <label className="max-w-sm space-y-1">
          <span className="label block">{t('quarantine.pick.workspace')}</span>
          <select
            className="input w-full"
            value={workspaceId}
            onChange={(e) => setWorkspaceId(e.target.value)}
          >
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-4 grid items-end gap-3 sm:grid-cols-[1fr_auto]">
          <TextField
            label={t('quarantine.queue.field.fileId')}
            hint={t('quarantine.queue.field.fileIdHint')}
            value={fileId}
            onChange={(e) => setFileId(e.target.value)}
          />
          <Button onClick={() => void queue()} disabled={!fileId.trim() || busy !== null}>
            {t('quarantine.queue.action')}
          </Button>
        </div>
        {queued && (
          <p className="mt-2 text-xs text-faint">{t('quarantine.queue.done', { id: queued })}</p>
        )}
      </GlassPanel>

      {counts.stuck > 0 && (
        <Callout tone="warning" title={t('quarantine.stuck.title')}>
          {t('quarantine.stuck', { n: counts.stuck })}
        </Callout>
      )}

      <p className="text-xs text-faint">
        {t('quarantine.summary', {
          pending: counts.pending,
          clean: counts.clean,
          blocked: counts.blocked,
          unscannable: counts.unscannable,
        })}
      </p>

      <section aria-busy={loading} className="space-y-3">
        {loading && rows.length === 0 ? (
          <Skeleton className="h-24 w-full" />
        ) : failed ? (
          <Callout tone="danger" title={t('quarantine.error.title')}>
            <p>{t('quarantine.error.body')}</p>
            <Button variant="ghost" className="mt-2" onClick={() => void load()}>
              {t('quarantine.error.retry')}
            </Button>
          </Callout>
        ) : held.length === 0 ? (
          <EmptyState
            icon={<FileWarning aria-hidden className="size-6" />}
            title={t('quarantine.empty.title')}
          >
            {t('quarantine.empty.body')}
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {held.map((scan) => (
              <GlassPanel as="li" key={scan.fileId} radius={16} className="p-3 sm:p-4">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="truncate font-mono text-sm">{scan.fileId}</span>
                  <Badge tone={scan.state === 'pending' ? 'neutral' : 'warning'}>
                    {t(stateKey(scan.state))}
                  </Badge>
                  <span className="text-xs text-faint">
                    {t('quarantine.row.queued', {
                      time: fmt.date(new Date(scan.queuedAt), {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      }),
                    })}
                  </span>
                  <span className="text-xs text-faint">
                    {t('quarantine.row.transitions', { n: scan.transitions.length })}
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1 text-xs text-faint">
                  <ShieldAlert aria-hidden className="size-3.5" />
                  {t(`quarantine.denied.${scan.state}`)}
                </p>
                {canApplyResult(scan) && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      variant="ghost"
                      disabled={busy !== null}
                      onClick={() => void applyResult(scan, 'clean')}
                    >
                      {t('quarantine.action.clean')}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy !== null}
                      onClick={() => void applyResult(scan, 'blocked')}
                    >
                      {t('quarantine.action.blocked')}
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy !== null}
                      onClick={() => void applyResult(scan, 'unscannable')}
                    >
                      {t('quarantine.action.unscannable')}
                    </Button>
                  </div>
                )}
              </GlassPanel>
            ))}
          </ul>
        )}
      </section>

      <p className="text-xs text-faint">{t('quarantine.scope.note')}</p>
      {confirmDialog}
    </div>
  )
}
