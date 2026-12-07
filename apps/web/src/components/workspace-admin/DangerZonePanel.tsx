'use client'

/**
 * Workspaces and the danger zone (ADX-006, WCR-004, PGS-007).
 *
 * Two different things live on this tab and the panel keeps them apart, because confusing them is
 * how a person deletes the wrong one:
 *
 * - page workspaces are the pages tree: create, rename, and a soft delete that keeps the pages for
 *   30 days and can be undone inside that window;
 * - the tenant workspace is the one with members, a plan and an owner: deleting it is a two step
 *   action with a grace period, an owner only, the workspace name typed, and a cancel that works
 *   the whole time. A workspace with nothing in it gets the one step path instead, and the counts
 *   that decision reads are shown rather than summarized.
 */
import { useCallback, useEffect, useState } from 'react'
import { AlertTriangle, Plus, Trash2 } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, Panel, Skeleton, TextField } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { formatMoment } from '@/lib/app-locale'
import { useStoredSetting } from '@/lib/settings-store'
import type { PanelProps } from './WorkspaceAdminConsole'
import { dangerReasonKey } from '@/lib/failure-reason-keys'
import {
  daysLeft,
  deleteScheduleCheck,
  emptyDeleteCheck,
  gracePeriodDays,
} from '@/lib/workspace-admin-controller'
import './workspace-admin-lane-catalogs'

interface PageWorkspace {
  id: string
  name: string
  slug?: string
  createdAt?: number
}

interface DeleteStateResponse {
  workspace?: { id: string; name: string; slug: string; planId: string; state: string } | null
  pending?: { id: string; scheduledAt: string; scheduledFor: string; requestedBy: string } | null
  emptiness?: {
    pages: number
    cards: number
    formResponses: number
    membersBeyondOwner: number
    uploads: number
    exportArchives: number
    everHadContent: boolean
  }
}

function dangerReasonText(reason: string, t: PanelProps['t']): string {
  return t(dangerReasonKey(reason))
}

export function DangerZonePanel({ workspaceId, members, selfMemberId, t, reload }: PanelProps) {
  const self = members.find((m) => m.id === selfMemberId) ?? null
  const locale = useStoredSetting<string>('language.locale') ?? 'en'
  const [state, setState] = useState<DeleteStateResponse | null>(null)
  const [pages, setPages] = useState<PageWorkspace[] | null>(null)
  const [typed, setTyped] = useState('')
  // Executing a pending deletion early is as irreversible as scheduling it, and the typed name was
  // only asked for when the deletion was scheduled.
  const [confirmTyped, setConfirmTyped] = useState('')
  const [newName, setNewName] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)

  const load = useCallback(async () => {
    try {
      const [deleteState, pageList] = await Promise.all([
        apiGet<DeleteStateResponse>('/api/admin/workspace/delete', { workspaceId }),
        apiGet<{ workspaces?: PageWorkspace[] }>('/api/workspaces'),
      ])
      setState(deleteState)
      setPages(pageList.workspaces ?? [])
      setLoadFailed(false)
      // The sentence belongs to the read that failed; a read that answered is not that failure.
      setError(null)
    } catch {
      setError(t('l7.admin.common.error'))
      setLoadFailed(true)
      setState({})
      setPages([])
    }
  }, [workspaceId, t])

  useEffect(() => {
    setState(null)
    void load()
  }, [load])

  const run = async (key: string, action: () => Promise<void>) => {
    setBusy(key)
    setError(null)
    setNotice(null)
    try {
      await action()
      await load()
      reload()
    } catch (caught) {
      setError(t('l7.admin.common.error'))
    } finally {
      setBusy(null)
    }
  }

  if (state === null || pages === null) return <Skeleton className="h-64 w-full" />

  // A read that failed is not an empty workspace. The counts, the page list and the two delete
  // controls all read from state that was never loaded, so none of them are drawn: an operator
  // who cannot read the workspace is told so, and nothing offers to delete on that guess.
  if (loadFailed) {
    return (
      <div className="space-y-4">
        <Callout tone="danger">{error ?? t('l7.admin.common.error')}</Callout>
        <Button variant="secondary" onClick={() => void load()}>
          {t('l7.admin.common.retry')}
        </Button>
        <Panel title={t('l7.admin.danger.workspace.title')}>
          <Callout tone="warning">{t('l7.admin.danger.workspace.missing')}</Callout>
        </Panel>
      </div>
    )
  }

  const workspace = state.workspace ?? null
  const pending = state.pending ?? null
  const counts = state.emptiness ?? {
    pages: 0,
    cards: 0,
    formResponses: 0,
    membersBeyondOwner: 0,
    uploads: 0,
    exportArchives: 0,
    everHadContent: false,
  }
  const isOwner = self?.role === 'owner' && self.state === 'active'
  const scheduleCheck = deleteScheduleCheck({
    actorIsOwner: isOwner,
    typedName: typed,
    workspaceName: workspace?.name ?? '',
    now: new Date().toISOString(),
    alreadyScheduled: !!pending,
  })
  const emptyProblem = emptyDeleteCheck({
    actorIsOwner: isOwner,
    typedName: typed,
    workspaceName: workspace?.name ?? '',
    counts,
  })

  return (
    <div className="space-y-4">
      {notice && <Callout tone="success">{notice}</Callout>}
      {error && <Callout tone="danger">{error}</Callout>}

      <Panel
        title={t('l7.admin.danger.workspace.title')}
        actions={
          <Badge tone={workspace?.state === 'active' ? 'neutral' : 'warning'}>
            {workspace?.state ?? 'unknown'}
          </Badge>
        }
      >
        {workspace ? (
          <p className="text-sm text-secondary">
            {t('l7.admin.danger.workspace.line', {
              name: workspace.name,
              slug: workspace.slug,
              plan: workspace.planId,
            })}
          </p>
        ) : (
          <Callout tone="warning">{t('l7.admin.danger.workspace.missing')}</Callout>
        )}
      </Panel>

      <Panel title={t('l7.admin.danger.pages.title')}>
        <div className="space-y-3">
          <ul className="space-y-2">
            {pages.length === 0 ? (
              <EmptyState title={t('l7.admin.danger.pages.empty')} />
            ) : (
              pages.map((page) => (
                <li key={page.id} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{page.name}</span>
                  {page.slug && (
                    <span className="font-mono text-xs text-tertiary">{page.slug}</span>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy !== null}
                    onClick={() =>
                      void run(`rename-${page.id}`, async () => {
                        const name = window.prompt(
                          t('l7.admin.danger.pages.renamePrompt'),
                          page.name,
                        )
                        if (!name || name === page.name) return
                        await apiSend(`/api/workspaces/${page.id}`, 'PATCH', { name })
                        setNotice(t('l7.admin.danger.pages.renamed', { name }))
                      })
                    }
                  >
                    {t('l7.admin.danger.pages.rename')}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={busy !== null}
                    onClick={() =>
                      void run(`delete-${page.id}`, async () => {
                        const confirm = window.prompt(
                          t('l7.admin.danger.pages.deletePrompt', { name: page.name }),
                          '',
                        )
                        if (confirm === null) return
                        const body = await apiSend<{ recoverUntil?: number }>(
                          `/api/workspaces/${page.id}`,
                          'DELETE',
                          { confirm },
                        )
                        setNotice(
                          body?.recoverUntil
                            ? t('l7.admin.danger.pages.deletedUntil', {
                                date: formatMoment(body.recoverUntil, locale, 'date') ?? '',
                              })
                            : t('l7.admin.danger.pages.deleted'),
                        )
                      })
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                    {t('l7.admin.danger.pages.delete')}
                  </Button>
                </li>
              ))
            )}
          </ul>
          <div className="flex flex-wrap items-end gap-2">
            <TextField
              label={t('l7.admin.danger.pages.new')}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <Button
              size="sm"
              disabled={!newName.trim() || busy !== null}
              onClick={() =>
                void run('create', async () => {
                  await apiSend('/api/workspaces', 'POST', {
                    action: 'create',
                    name: newName.trim(),
                  })
                  setNewName('')
                  setNotice(t('l7.admin.danger.pages.created'))
                })
              }
            >
              <Plus className="h-4 w-4" />
              {t('l7.admin.danger.pages.create')}
            </Button>
          </div>
        </div>
      </Panel>

      <Panel title={t('l7.admin.danger.delete.title')}>
        <div className="space-y-3">
          {pending ? (
            <>
              <Callout tone="warning">
                {t('l7.admin.danger.delete.pending', {
                  // The day the deletion falls on in the reader's own zone. Slicing the stored
                  // instant printed the UTC day, a day early for a deletion just after midnight
                  // east of UTC.
                  date: formatMoment(pending.scheduledFor, locale, 'date') ?? pending.scheduledFor,
                  days: daysLeft(pending.scheduledFor, new Date().toISOString()),
                })}
              </Callout>
              <TextField
                label={t('l7.admin.danger.delete.typed')}
                value={confirmTyped}
                onChange={(e) => setConfirmTyped(e.target.value)}
                hint={t('l7.admin.danger.delete.typedHint', { name: workspace?.name ?? '' })}
                data-testid="admin-delete-now-name"
              />
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="secondary"
                  disabled={busy !== null}
                  onClick={() =>
                    void run('cancel', async () => {
                      if (!self) return
                      await apiSend('/api/admin/workspace/delete/cancel', 'POST', {
                        workspaceId,
                        actorId: self.id,
                      })
                      setNotice(t('l7.admin.danger.delete.canceled'))
                    })
                  }
                >
                  {t('l7.admin.danger.delete.cancel')}
                </Button>
                <Button
                  variant="danger"
                  data-testid="admin-delete-now"
                  disabled={busy !== null || confirmTyped.trim() !== (workspace?.name ?? '')}
                  onClick={() =>
                    void run('confirm', async () => {
                      if (!self) return
                      await apiSend('/api/admin/workspace/delete/confirm', 'POST', {
                        workspaceId,
                        actorId: self.id,
                        typedName: confirmTyped.trim(),
                        freshConfirmation: true,
                      })
                      setConfirmTyped('')
                      setNotice(t('l7.admin.danger.delete.confirmed'))
                    })
                  }
                >
                  {t('l7.admin.danger.delete.confirmNow')}
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className="text-sm text-secondary">
                {t('l7.admin.danger.delete.body', { days: gracePeriodDays() })}
              </p>
              <TextField
                label={t('l7.admin.danger.delete.typed')}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                hint={t('l7.admin.danger.delete.typedHint', { name: workspace?.name ?? '' })}
              />
              {typed.length > 0 && scheduleCheck.reason && (
                <Callout tone="warning">{dangerReasonText(scheduleCheck.reason, t)}</Callout>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="danger"
                  disabled={!!scheduleCheck.reason || busy !== null}
                  onClick={() =>
                    void run('schedule', async () => {
                      if (!self) return
                      await apiSend('/api/admin/workspace/delete', 'POST', {
                        workspaceId,
                        actorId: self.id,
                        typedName: typed,
                      })
                      setTyped('')
                      setNotice(t('l7.admin.danger.delete.scheduled'))
                    })
                  }
                >
                  <AlertTriangle className="h-4 w-4" />
                  {t('l7.admin.danger.delete.schedule', { days: gracePeriodDays() })}
                </Button>
                <Button
                  variant="ghost"
                  disabled={!!emptyProblem || busy !== null}
                  onClick={() =>
                    void run('empty', async () => {
                      if (!self) return
                      await apiSend('/api/workspaces/delete-empty', 'POST', {
                        workspaceId,
                        actorId: self.id,
                        typedName: typed,
                      })
                      setNotice(t('l7.admin.danger.delete.emptyDone'))
                    })
                  }
                >
                  {t('l7.admin.danger.delete.empty')}
                </Button>
              </div>
              <p className="text-xs text-tertiary">
                {t('l7.admin.danger.delete.counts', {
                  pages: counts.pages,
                  cards: counts.cards,
                  members: counts.membersBeyondOwner,
                  history: counts.everHadContent ? 1 : 0,
                })}
              </p>
              {typed.length > 0 && emptyProblem && (
                <p className="text-xs text-tertiary">{dangerReasonText(emptyProblem, t)}</p>
              )}
            </>
          )}
        </div>
      </Panel>
    </div>
  )
}
