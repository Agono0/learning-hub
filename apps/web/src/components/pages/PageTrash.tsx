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
import { formatDate, formatTime } from '@learning-hub/core/i18n/index'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { Badge, Button, Callout, EmptyState, PageHeader, Panel, Skeleton, TextField } from '@/ui'
import { ConfirmDialog } from '@/ui/ConfirmDialog'
import { useAppTranslator } from '@/lib/use-app-translator'
import './pages-lane-catalogs'

type Notice = { tone: 'success' | 'danger'; key: string }

function activeWorkspace(): string {
  if (typeof window === 'undefined') return ''
  return (
    new URLSearchParams(window.location.search).get('workspaceId') ||
    window.localStorage.getItem('pages-active-workspace') ||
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
  // The row waiting on the app's own confirmation surface. `window.confirm` blocks the thread,
  // cannot be styled or translated with the app's copy, and is the one thing the design gate
  // refuses; ConfirmDialog is the surface ui-design-signature §3.4 names for this.
  const [pendingDelete, setPendingDelete] = useState<PageTrashEntry | null>(null)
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
        key: e.restoreTo === 'parent-missing' ? 'ptrash.restore.topLevel' : 'ptrash.restore.done',
      })
      void refresh()
    },
    onError: () => setNotice({ tone: 'danger', key: 'ptrash.restore.failed' }),
  })
  const remove = useMutation({
    mutationFn: (e: PageTrashEntry) =>
      apiSend(`${base}&operationId=${encodeURIComponent(e.operationId)}`, 'DELETE'),
    onSuccess: () => {
      setNotice(null)
      void refresh()
    },
    onError: () => setNotice({ tone: 'danger', key: 'ptrash.delete.failed' }),
  })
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
        key:
          typed.trim() === String(entries.length)
            ? 'ptrash.emptyAll.failed'
            : 'ptrash.emptyAll.mismatch',
      }),
  })

  const confirmDelete = (e: PageTrashEntry) => setPendingDelete(e)

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader title={t('ptrash.title')} subtitle={t('ptrash.subtitle')} />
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
                disabled={entries.length === 0}
                onClick={() => setEmptying(true)}
              >
                <Trash2 className="h-4 w-4" /> {t('ptrash.emptyAll')}
              </Button>
            </form>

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
              <Callout tone={notice.tone} title={t(notice.key)}>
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
                      <Button variant="ghost" onClick={() => confirmDelete(e)}>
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
      <ConfirmDialog
        open={pendingDelete !== null}
        title={t('ptrash.delete.confirm', { title: pendingDelete?.title ?? '' })}
        confirmLabel={t('ptrash.delete')}
        cancelLabel={t('destructive.confirm.cancel')}
        destructive
        pending={remove.isPending}
        onConfirm={() => {
          const row = pendingDelete
          setPendingDelete(null)
          if (row) remove.mutate(row)
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
