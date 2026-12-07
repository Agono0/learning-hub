'use client'

/**
 * The page Trash view (spec 04 PGS-004): one row per deletion with the pages it holds and the days
 * left, a search, restore, delete forever and Empty trash (typed count). The server lists and
 * purges; this component only asks and shows what came back. Restore lands where the server says,
 * so a page whose parent is gone is reported as restored at the top level.
 */
// React in scope for the classic JSX runtime vitest uses.
import React, { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, Search, Trash2 } from 'lucide-react'
import type { PageTrashEntry } from '@learning-hub/core/pages/trash'
import { TRASH_RETENTION_DAYS } from '@learning-hub/core/trash/retention'
import { CONTENT_RESTORE_WINDOW_DAYS } from '@learning-hub/core/deletion/restore-window'
import { formatDate, formatTime } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { readDeviceStorage } from '@/lib/device-storage'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useConfirm } from '@/components/ui/use-confirm'
import './pages-lane-catalogs'

type Notice = {
  tone: 'success' | 'danger'
  kind:
    | 'restoreTopLevel'
    | 'restoreDone'
    | 'restoreFailed'
    | 'deleteFailed'
    | 'emptyAllFailed'
    | 'emptyAllMismatch'
}

/**
 * The notice's line from the catalog, one literal call per kind.
 *
 * The key used to travel in state and reach `t(notice.key)`, which the subset generator cannot see:
 * the line was dropped from the surface it built and the notice painted a dotted key.
 */
function noticeTitle(notice: Notice, t: (key: string) => string): string {
  switch (notice.kind) {
    case 'restoreTopLevel':
      return t('ptrash.restore.topLevel')
    case 'restoreDone':
      return t('ptrash.restore.done')
    case 'restoreFailed':
      return t('ptrash.restore.failed')
    case 'deleteFailed':
      return t('ptrash.delete.failed')
    case 'emptyAllFailed':
      return t('ptrash.emptyAll.failed')
    case 'emptyAllMismatch':
      return t('ptrash.emptyAll.mismatch')
  }
}

function activeWorkspace(): string {
  if (typeof window === 'undefined') return ''
  return (
    new URLSearchParams(window.location.search).get('workspaceId') ||
    readDeviceStorage('pages-active-workspace') ||
    ''
  )
}

export function PageTrash() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const client = useQueryClient()
  const [workspaceId, setWorkspaceId] = useState('')
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [notice, setNotice] = useState<Notice | null>(null)
  const [emptying, setEmptying] = useState(false)
  /** What the last "restore the last 30 days" call answered, so the reasons can be read (#3811). */
  const [recent, setRecent] = useState<{
    restored: { id: string; title: string }[]
    notRestored: { id: string; title: string; reason: string }[]
    statement: string
    /** The catalog key for `statement`, when the route sends one (#5781). */
    statementKey?: string
  } | null>(null)
  const [typed, setTyped] = useState('')
  useEffect(() => setWorkspaceId(activeWorkspace()), [])

  const base = `/api/pages/trash?workspaceId=${encodeURIComponent(workspaceId)}`
  const list = useQuery<{ entries: PageTrashEntry[] }>({
    queryKey: ['page-trash', workspaceId, search],
    enabled: workspaceId !== '',
    queryFn: () => apiGet(`${base}${search ? `&q=${encodeURIComponent(search)}` : ''}`),
  })
  const refresh = () => client.invalidateQueries({ queryKey: ['page-trash', workspaceId] })

  const restore = useMutation({
    mutationFn: (e: PageTrashEntry) =>
      apiSend(
        `/api/pages/${encodeURIComponent(e.rootId)}/restore?workspaceId=${encodeURIComponent(workspaceId)}`,
        'POST',
      ),
    onSuccess: (_r, e) => {
      setNotice({
        tone: 'success',
        kind: e.restoreTo === 'parent-missing' ? 'restoreTopLevel' : 'restoreDone',
      })
      void refresh()
    },
    onError: () => setNotice({ tone: 'danger', kind: 'restoreFailed' }),
  })
  const remove = useMutation({
    mutationFn: (e: PageTrashEntry) =>
      apiSend(`${base}&operationId=${encodeURIComponent(e.operationId)}`, 'DELETE'),
    onSuccess: () => {
      setNotice(null)
      void refresh()
    },
    onError: () => setNotice({ tone: 'danger', kind: 'deleteFailed' }),
  })
  // The policy restore (#3811): every page this workspace deleted in the last 30 days, which is a
  // different question from the per-row restore above. The server decides what is eligible; this
  // only asks and shows the answer, including the pages it could not bring back and why.
  const restoreRecent = useMutation({
    mutationFn: () =>
      apiSend<{
        restored: { id: string; title: string }[]
        notRestored: { id: string; title: string; reason: string }[]
        statement: string
        statementKey?: string
      }>('/api/deletion-restore', 'POST', { workspaceId }),
    onSuccess: (result) => {
      setRecent(result)
      // Nothing came back: no green banner. The panel below says "0 pages restored" and names why
      // each page stayed gone; a success notice on top of that congratulates someone for a restore
      // that did not happen, and they read the banner and stop before the reasons (#3811).
      setNotice(result.restored.length > 0 ? { tone: 'success', kind: 'restoreDone' } : null)
      void refresh()
    },
    onError: () => setNotice({ tone: 'danger', kind: 'restoreFailed' }),
  })
  /**
   * The reason a page stayed gone, in the reader's language (#3811). A reason the catalogs do not
   * know is shown as the server sent it rather than as a missing key.
   */
  const restoreSkipReason = (reason: string): string => {
    const known = ['older-than-window', 'not-found', 'anonymised', 'restore-failed']
    return known.includes(reason)
      ? t(`ptrash.restore.reason.${reason}`, { days: CONTENT_RESTORE_WINDOW_DAYS })
      : reason
  }
  const entries = list.data?.entries ?? []
  const emptyAll = useMutation({
    mutationFn: () => apiSend(base, 'POST', { confirm: typed.trim() }),
    onSuccess: () => {
      setEmptying(false)
      setTyped('')
      setNotice(null)
      void refresh()
    },
    onError: () =>
      setNotice({
        tone: 'danger',
        kind:
          typed.trim() === String(entries.length) ? 'emptyAllFailed' : 'emptyAllMismatch',
      }),
  })

  // The app's own confirmation surface instead of window.confirm (design law §2 law 4: calm
  // surfaces only). `ask` resolves true on the action button and false on cancel or Escape.
  const { ask, confirmDialog } = useConfirm()
  const confirmDelete = async (e: PageTrashEntry) => {
    const ok = await ask({
      title: t('ptrash.delete.confirm', { title: e.title }),
      confirmLabel: t('ptrash.delete'),
      cancelLabel: t('ptrash.cancel'),
      destructive: true,
    })
    if (ok) remove.mutate(e)
  }

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title={t('ptrash.title')}
        subtitle={t('ptrash.subtitle', { days: TRASH_RETENTION_DAYS })}
      />
      <Panel className="space-y-4">
        {workspaceId === '' ? (
          <Callout tone="info" title={t('ptrash.title')}>
            {t('ptrash.noWorkspace')}
          </Callout>
        ) : (
          <>
            <form
              className="flex flex-col gap-2 sm:flex-row sm:items-end"
              onSubmit={(e) => {
                e.preventDefault()
                setSearch(query.trim())
              }}
            >
              <div className="min-w-0 flex-1">
                <TextField
                  label={t('ptrash.search.label')}
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('ptrash.search.placeholder')}
                />
              </div>
              <Button variant="ghost" type="submit" aria-label={t('ptrash.search.label')}>
                <Search className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                disabled={workspaceId === '' || restoreRecent.isPending}
                onClick={() => restoreRecent.mutate()}
              >
                <RotateCcw className="h-4 w-4" /> {t('ptrash.restore')}
              </Button>
              <Button
                variant="ghost"
                disabled={entries.length === 0}
                onClick={() => setEmptying(true)}
              >
                <Trash2 className="h-4 w-4" /> {t('ptrash.emptyAll')}
              </Button>
            </form>

            {recent ? (
              <Callout tone="info" title={t('ptrash.restore.result')}>
                {/*
                  The statement is the server's sentence, in its own language: `dir="auto"` lets it
                  run the way its first strong character says, so an English sentence keeps its full
                  stop at the end instead of the bidi algorithm moving it to the front in an RTL page.
                  It is English in every locale until the sentence moves into the catalog (#5781).
                */}
                <p dir={recent.statementKey ? undefined : 'auto'}>
                  {recent.statementKey
                    ? t(recent.statementKey, { days: CONTENT_RESTORE_WINDOW_DAYS })
                    : recent.statement}
                </p>
                <p>
                  {t('ptrash.restore.summary', {
                    restored: recent.restored.length,
                    left: recent.notRestored.length,
                  })}
                </p>
                {recent.notRestored.length > 0 ? (
                  <ul className="mt-1 list-disc ps-5">
                    {recent.notRestored.map((row) => (
                      <li key={row.id}>
                        {row.title || row.id} ({restoreSkipReason(row.reason)})
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Callout>
            ) : null}

            {emptying ? (
              <Callout tone="danger" title={t('ptrash.emptyAll')}>
                <form
                  className="flex flex-col gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    emptyAll.mutate()
                  }}
                >
                  <p>{t('ptrash.emptyAll.prompt', { count: entries.length })}</p>
                  <TextField
                    label={t('ptrash.emptyAll.input')}
                    inputMode="numeric"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button type="submit" disabled={typed.trim() === '' || emptyAll.isPending}>
                      {t('ptrash.emptyAll.confirm')}
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setEmptying(false)
                        setTyped('')
                      }}
                    >
                      {t('ptrash.emptyAll.cancel')}
                    </Button>
                  </div>
                </form>
              </Callout>
            ) : null}

            {notice ? (
              <Callout tone={notice.tone} title={noticeTitle(notice, t)}>
                {null}
              </Callout>
            ) : null}

            {list.isPending ? (
              <div className="space-y-2" aria-busy="true">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            ) : list.isError ? (
              <Callout tone="danger" title={t('ptrash.error.title')}>
                {t('ptrash.error.body')}
              </Callout>
            ) : entries.length === 0 ? (
              <EmptyState icon={<Trash2 className="h-8 w-8" />} title={t('ptrash.empty.title')}>
                {search ? t('ptrash.empty.search') : t('ptrash.empty.body')}
              </EmptyState>
            ) : (
              <ul className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
                {entries.map((e) => (
                  <li
                    key={e.operationId}
                    className="flex items-center justify-between gap-4 py-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div dir="auto" className="truncate font-semibold text-strong">
                        {e.title}
                      </div>
                      <div className="mt-0.5 text-tertiary">
                        {formatDate(new Date(e.deletedAt), locale, { dateStyle: 'medium' })}{' '}
                        {formatTime(new Date(e.deletedAt), locale)}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone="neutral">{t('ptrash.pageCount', { count: e.pageCount })}</Badge>
                      <Badge tone={e.expired ? 'warning' : 'neutral'}>
                        {e.expired
                          ? t('ptrash.expiring')
                          : t('ptrash.daysLeft', { count: e.daysLeft })}
                      </Badge>
                      <Button
                        variant="ghost"
                        onClick={() => restore.mutate(e)}
                        disabled={e.expired}
                      >
                        <RotateCcw className="h-4 w-4" /> {t('ptrash.restore')}
                      </Button>
                      <Button variant="ghost" onClick={() => void confirmDelete(e)}>
                        <Trash2 className="h-4 w-4" /> {t('ptrash.delete')}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </Panel>
      {confirmDialog}
    </div>
  )
}
